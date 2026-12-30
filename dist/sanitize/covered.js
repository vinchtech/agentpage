// Finds what lies over a protected part for certain, so visitors cannot see or click it.
//
// The order in which a browser paints a page follows from its CSS, and every protected part is lifted above what is around it
// (`liftCss`). So this is about a layer that is lifted higher, and a page that takes the lift away. Nothing is drawn here: a
// layer counts when it is as large as the box it is placed in or the grid cell it stands in, with the part in there as well,
// and so does the section around a part that has a negative z-index. Where anything else ends up depends on sizes that only a
// browser knows: `lookAtParts` asks one.
import { slotClasses } from "../spec/index.js";
import { lightDark, parseColour } from "./colours.js";
import { answersTo, countAnswered, eachSituation, holds, idOf, ofScreen, questionsIn, RECENT, sizeOf, toAnswer } from "./conditions.js";
import { filtersAway, inlineLayers, isImportant, keyOf, PART, toCompare } from "./hidden.js";
import { longhands, setsOf, SHOWING_PROPERTIES, variables, variablesFor } from "./shown.js";
import { selectorStates } from "./states.js";
import { filledIn, inBrackets, listed, LONGEST, pieces, readerFor, movesNothing } from "./values.js";
import { KEPT, toKeep, toRead, Work } from "./work.js";
/** What this check reads, on top of the properties that hide. */
export const COVERING_PROPERTIES = [
    "z-index", "background", "background-color", "background-image", "isolation", "backdrop-filter", "-webkit-backdrop-filter", "mix-blend-mode", "will-change",
    "order", "place-self", "align-self", "justify-self", "place-items", "align-items", "justify-items",
];
const NO_VARIABLES = new Map();
const VAR = /var\(/i;
/** As longhands(), but the place in a grid stays as it was written. */
const split = (prop, text) => (/^grid-(?:area|row|column)/.test(prop) ? [[prop, text]] : longhands(prop, text, false));
const splitNames = (prop) => (/^grid-(?:area|row|column)/.test(prop) ? [prop] : setsOf(prop, false));
/** What says how something is painted, how much of a box it takes and whether it takes clicks. Nothing else makes a difference here. */
const SAYS = new Set([
    "display", "visibility", "opacity", "position", "top", "right", "bottom", "left", "pointer-events", "transform", "translate", "rotate", "scale", "transform-style", "perspective",
    ...["", "min-", "max-"].flatMap((m) => [`${m}width`, `${m}height`]), "aspect-ratio", "grid-area", "grid-row", "grid-column", "filter", "clip-path", "mask", "animation", "animation-name", ...COVERING_PROPERTIES,
]);
const READS = new Set([...SHOWING_PROPERTIES, ...COVERING_PROPERTIES].filter((prop) => splitNames(prop).some((name) => SAYS.has(name))));
/** Only something with one of these can lie over what it is not in: it is taken out of the page, or has a place in a grid. */
const PLACES = new Set(["position", "grid-area", "grid-row", "grid-column"]);
const STAYS = /^\s*(?:static|relative|sticky)\s*$/i;
const isAnimation = ({ prop }) => prop === "animation" || prop === "animation-name";
const MEDIA = new Set(["img", "picture", "video", "iframe"]);
/** A layer fills a box when it takes this much of it, in a small box and in one that is much higher than the screen. */
const NEARLY = 0.9;
const BOXES = [{ width: 320, height: 200 }, { width: 1920, height: 5_000 }];
/** What draws an element as one piece, in the order of its own place. */
const LIFTS = ["transform", "translate", "scale", "rotate", "perspective", "filter", "backdrop-filter", "clip-path", "opacity"];
/** What an element is moved, turned, sized or filtered by. */
const MOVES = ["transform", "translate", "scale", "rotate", "filter", "backdrop-filter", "perspective"];
/** What gives an element another shape or puts it somewhere else than its sides say. */
const SHAPES = ["transform", "translate", "scale", "rotate", "clip-path", "mask"];
/** Every place in a grid gets the next number. */
let places = 0;
/** The words of memory that a look takes, on top of what it says. */
const LOOK_KEPT = 4 * KEPT.map;
/** The steps it takes to compare one layer with one part. */
const LAYER = 0.5;
/** How much this check may do for one page, in how many situations, and with how many rules that each hold at another time. */
const [MOST_WORK, MOST_SITUATIONS, MOST_RULES] = [1_000_000, 500_000, 10_000];
/** Colours whose own value is not known here and that let nothing through: the colour of the text, those of the browser, and ones made of another colour. */
const FULL = /^(?:currentcolor|canvas(?:text)?|linktext|visitedtext|activetext|button(?:face|text|border)|field(?:text)?|highlight(?:text)?|selecteditem(?:text)?|mark(?:text)?|graytext|accentcolor(?:text)?|(?:rgb|hsl|hwb|lab|lch|oklab|oklch|color)\(\s*from\s(?:[^/]|\/\s*(?:1|100%|alpha)\s*\))*|color-mix\((?!.*(?:transparent|\/|rgba|hsla|\d%|#[0-9a-f]{4}\b|#[0-9a-f]{8}\b)).*)$/i;
/** How much of what is under it a background or a shadow in these colours lets through, from 0 to 1. */
function through(layers) {
    return layers.reduce((left, layer) => {
        const parts = pieces(layer).flatMap((t) => (/gradient\($/i.test(t.slice(0, t.indexOf("(") + 1)) ? listed(inBrackets(t)).flatMap(pieces) : [t]));
        const colours = parts.map((t) => { const one = lightDark(t, false); return parseColour(one)?.a ?? (FULL.test(one) ? 1 : null); }).filter((a) => a !== null);
        return left * (1 - (colours.length ? Math.min(...colours) : 0));
    }, 1);
}
/** Whether this background lets nothing through. */
const isSolid = (text) => through(listed(text)) < 0.05;
/** Whether this backdrop-filter leaves nothing to read of what is under it. How see-through it is itself comes after. */
function smears(text, budget) {
    const shares = [...text.matchAll(/opacity\(\s*([\d.]+)(%?)/gi)].map((m) => Number(m[1]) / (m[2] ? 100 : 1));
    return shares.every((n) => n >= 0.5) && filtersAway(text.replace(/opacity\([^)]*\)/gi, ""), budget);
}
/** `outline` has the protected parts as the host draws them, or their placeholders; `css` has all rules, the host's with `liftCss` first. */
export function findCovered(outline, css, spec, scopeClass, inline, budget = new Work()) {
    const parts = outline.flatMap((el, i) => (el.attributes?.has(PART) ? [i + 1] : []));
    if (parts.length === 0)
        return [];
    const root = { tag: "div", classes: [scopeClass], parent: -1, previous: -1, text: false, hidden: false, behaviour: false, line: 0, column: 0 };
    const boxes = [root, ...outline].map((el, i) => {
        const def = el.slot === undefined ? undefined : spec.slots[el.slot];
        // Authors may lift a slot with the classes the host draws in it.
        const drawn = def ? slotClasses(def) : [];
        return i === 0 ? { ...el, order: 0 } : { ...el, classes: [...el.classes, ...drawn], parent: el.parent + 1, previous: el.previous < 0 ? -1 : el.previous + 1, order: i };
    });
    const count = boxes.length;
    const around = new Set();
    for (const part of parts)
        for (let e = part; e >= 0 && !around.has(e); e = boxes[e].parent)
            around.add(e);
    const lastInside = boxes.map((_, i) => i);
    for (let i = count - 1; i > 0; i--)
        lastInside[boxes[i].parent] = Math.max(lastInside[boxes[i].parent], lastInside[i]);
    /** Whether a box is this one or in it. What is in a box comes right after it, and a ::before or an ::after is only around itself. */
    const inside = (e, around) => e === around || (e < outline.length + 1 ? around <= e && e <= (lastInside[around] ?? -1) : inside(boxes[e].parent, around));
    /** A box and what is around it, from the outside in. */
    const pathTo = (e) => {
        const path = [];
        for (let i = e; i >= 0; i = boxes[i].parent)
            path.push(i);
        return path.reverse();
    };
    /** Per part what visitors have to see of it, with the element that a click there has to land in. All of the part when the host draws nothing here. */
    const drawnIn = new Map(parts.map((part) => [part, []]));
    /** What the host draws around something else in a part. */
    const wraps = new Set();
    boxes.forEach(({ part, parent }, e) => {
        if (!part)
            return;
        for (let i = e; i >= 0; i = boxes[i].parent)
            drawnIn.get(i)?.push(e);
        for (let i = parent; i >= 0 && !wraps.has(i); i = boxes[i].parent)
            wraps.add(i);
    });
    const seen = parts.map((part) => {
        const inPart = drawnIn.get(part);
        const words = inPart.filter((e) => boxes[e].part.text || !wraps.has(e));
        const pressed = (word) => {
            const around = pathTo(word).filter((i) => inside(i, part)).reverse();
            return around.find((i) => boxes[i].tag === "label") ?? around.find((i) => boxes[i].part?.control) ?? part;
        };
        return { part, words: (words.length ? words : [part]).map((word) => ({ word, target: pressed(word) })) };
    });
    // Which boxes a rule is for, while nobody does anything to the page but go to a part: a menu that opens later may lie over it.
    const { when: states, near: ending, conditions } = selectorStates(boxes.slice(), spec.behaviourPrefix, around, spec.isolation, budget);
    const asked = new Map();
    const boxesFor = (rule) => {
        if (rule.host)
            return [{ match: true, at: [0] }];
        const key = `${rule.origin === "host"} ${rule.parts.map(keyOf).join(" ")}`;
        if (!asked.has(key)) {
            const last = rule.parts.at(-1);
            const near = ending(last);
            budget.spend(1 + toCompare(last) + near.length / 5);
            const matches = near.length ? states(rule) : () => false;
            const found = new Map();
            for (const e of near) {
                const match = conditions.atRest(matches(e));
                if (match === false)
                    continue;
                const id = idOf(match);
                budget.spend(id.length / 50);
                if (!found.has(id))
                    budget.keep(KEPT.inMap + 2 * KEPT.object);
                (found.get(id) ?? found.set(id, { match, at: [] }).get(id)).at.push(e);
            }
            // A page can have thousands of selectors that find all of the same elements: those keep one list of them.
            const lists = [...found.values()].map(({ match, at }) => ({ match, at: at.length === near.length ? near : at }));
            budget.keep(toKeep(key) + KEPT.inMap + lists.reduce((sum, { at }) => sum + (at === near ? 0 : at.length * KEPT.item), 0));
            asked.set(key, lists);
        }
        return asked.get(key);
    };
    const written = css.rules.filter((rule) => !(rule.print || rule.starting || rule.when === false || rule.pseudo?.startsWith("first")));
    const reading = written.filter((rule) => [...rule.declarations.keys()].some((prop) => READS.has(prop)));
    budget.spend(css.rules.length / 5);
    const styles = boxes.map(({ style }) => (style ? inlineLayers(style, inline) : []));
    // Only what may lie over a part counts, with the part itself and what is around them.
    const places = ({ declarations }) => [...PLACES].some((prop) => { const text = declarations.get(prop)?.text; return text !== undefined && !(prop === "position" && STAYS.test(text)); });
    const counts = new Uint8Array(count);
    const include = (e) => { for (let i = e; i >= 0 && !counts[i]; i = boxes[i].parent)
        counts[i] = 1; };
    for (const { words } of seen)
        for (const { word } of words)
            include(word);
    const placed = new Set();
    const place = (box) => {
        if (!placed.has(box))
            budget.keep(toKeep(box) + KEPT.inSet);
        placed.add(box);
    };
    for (const rule of reading)
        if (places(rule))
            for (const { at } of boxesFor(rule)) {
                budget.spend(at.length / 5);
                for (const e of at) {
                    place(`${e}${rule.pseudo ?? ""}`);
                    include(e);
                }
            }
    styles.forEach((layers, e) => { if (layers.some(([declarations]) => places({ declarations }))) {
        place(`${e}`);
        include(e);
    } });
    const pseudos = new Map();
    const boxOf = (e, pseudo) => {
        const key = `${e}${pseudo}`;
        if (pseudo && !pseudos.has(key)) {
            budget.keep(toKeep(key) + KEPT.inMap + 3 * KEPT.object);
            pseudos.set(key, boxes.push({ ...boxes[e], parent: e, previous: -1, slot: undefined, style: undefined, part: undefined, pseudo, order: pseudo === "before" ? e + 0.25 : lastInside[e] + 0.75 }) - 1);
        }
        return pseudo ? pseudos.get(key) : e;
    };
    const mattering = new Map();
    /** The boxes that count among those, or whose ::before or ::after does. Rules that find the same boxes share them. */
    const isFor = (rule) => {
        const { pseudo = "" } = rule;
        const known = mattering.get(pseudo) ?? mattering.set(pseudo, new WeakMap()).get(pseudo);
        const all = boxesFor(rule);
        let out = known.get(all);
        budget.spend(1);
        if (!out) {
            const matters = (e) => counts[e] && (!pseudo || placed.has(`${e}${pseudo}`));
            known.set(all, (out = all.flatMap(({ match, at }) => {
                budget.spend(0.5 + at.length / 10);
                const left = at.filter(matters);
                budget.keep(KEPT.object + (left.length === at.length ? 0 : left.length * KEPT.item));
                return left.length ? [{ match, at: left.length === at.length ? at : left }] : [];
            })));
        }
        return out;
    };
    const used = variablesFor(READS, [...reading.filter((rule) => isFor(rule).length > 0).map((r) => r.declarations), ...styles.flatMap((layers, e) => (counts[e] ? layers.map(([declarations]) => declarations) : []))], budget);
    const read = readerFor(budget);
    /** As split(), once per text. */
    const splitOnce = (prop, text) => read.text(`split ${prop}`, text, (t) => split(prop, t), 8);
    const hasVariables = (text) => read.text("var", text, (t) => VAR.test(t), 0.3);
    const known = new Map();
    /** The selectors of a rule share its declarations. */
    const declared = (declarations) => {
        let out = known.get(declarations);
        if (!out) {
            budget.spend(declarations.size / 5);
            out = [...declarations].flatMap(([prop, { text }]) => (text === undefined || text === "calc()" || !(READS.has(prop) || used.has(prop)) ? [] : [{ prop, text, sets: prop.startsWith("--") || hasVariables(text) ? null : splitOnce(prop, text) }]));
            budget.keep(KEPT.inMap + KEPT.object + out.length * KEPT.object);
            known.set(declarations, out);
        }
        return out;
    };
    const { line, column } = outline[parts[0] - 1];
    const tooMany = { code: "protected-slot-conditions", layer: "", line, column };
    let rules = [];
    for (const rule of written) {
        const list = declared(rule.declarations);
        if (list.length === 0)
            continue;
        const own = isFor(rule);
        if (rule.origin !== "host")
            budget.spend(1 + own.reduce((sum, { at }) => sum + at.length, 0) / 2 + list.length / 2);
        // Every container is taken to be as wide as the others with that name.
        const asked = (rule.boxes ?? []).map(({ name, when }) => conditions.askedOf(name ?? "a box", when));
        for (const { at, match } of own) {
            budget.keep(2 * KEPT.object + (rule.pseudo ? at.length * KEPT.item : 0));
            rules.push({ specificity: rule.specificity, hits: rule.pseudo ? at.map((e) => boxOf(e, rule.pseudo)) : at, list, when: conditions.all(rule.when, match, rule.recent ? RECENT : true, ...asked), own: rule.origin === "host" });
        }
        if (rules.length > MOST_RULES)
            return [tooMany];
    }
    const moving = (props) => new Set([...css.frames].filter(([, frames]) => frames.some(({ declarations, unsure = declarations }) => props.some((p) => unsure.has(p)))).map(([name]) => name));
    // A layer that an animation gives its colour.
    const painting = new Set([...css.frames].filter(([, frames]) => frames.some(({ declarations, unsure = declarations }) => ["background", "background-color", "background-image"].some((p) => { const text = unsure.get(p)?.text; return !!text && (hasVariables(text) || read.text("solid", text, isSolid, 40)); }))).map(([name]) => name));
    const animated = { lifting: moving(LIFTS), stacking: moving(["z-index"]), painting };
    const styled = boxes.map(({ pseudo }, e) => (!pseudo && counts[e] ? (styles[e] ?? []).map(([declarations, specificity]) => ({ list: declared(declarations), specificity })).filter(({ list }) => list.length > 0) : []));
    // `* { animation: none }` says nothing about a box without an animation that matters here.
    const plays = new Set();
    const moves = (d) => isAnimation(d) && (hasVariables(d.text) || [animated.lifting, animated.stacking, animated.painting].some((names) => names.size > 0 && read.text(names, d.text, (t) => pieces(t).some((name) => names.has(name)), 8)));
    for (const { list, hits } of rules)
        if (list.some(moves))
            for (const e of hits)
                plays.add(e);
    styled.forEach((layers, e) => { if (layers.some(({ list }) => list.some(moves)))
        plays.add(e); });
    // What has `!important` an animation does not change. Browsers do not agree on whether the element is still drawn as one
    // piece then, so a page has to be right both ways.
    const overruled = new Set();
    if (animated.lifting.size > 0) {
        const fixes = ({ list, specificity }) => isImportant(specificity) && list.some(({ prop }) => LIFTS.includes(prop));
        for (const rule of rules)
            if (!rule.own && fixes(rule))
                for (const e of rule.hits)
                    if (plays.has(e))
                        overruled.add(e);
        styled.forEach((layers, e) => { if (plays.has(e) && layers.some(fixes))
            overruled.add(e); });
    }
    rules = rules.flatMap((rule) => {
        if (!rule.list.some(isAnimation))
            return [rule];
        const [still, moved] = [rule.list.filter((d) => !isAnimation(d)), rule.hits.filter((e) => plays.has(e))];
        if (moved.length === rule.hits.length)
            return [rule];
        return [...(still.length ? [{ ...rule, list: still }] : []), ...(moved.length ? [{ ...rule, list: rule.list.filter(isAnimation), hits: moved }] : [])];
    });
    // Rules that are for the same boxes go together: a page can have thousands of those.
    const sharing = new Map();
    rules.forEach(({ hits, own }, n) => {
        if (!own)
            budget.spend(hits.length / 5);
        (sharing.get(hits) ?? sharing.set(hits, []).get(hits)).push(n);
    });
    const shares = [...sharing.values()];
    const sharesOf = boxes.map(() => []);
    [...sharing.keys()].forEach((hits, i) => {
        budget.keep(hits.length * KEPT.item);
        for (const e of hits)
            sharesOf[e].push(i);
    });
    const kinds = new Map();
    const kindOf = boxes.map((_, e) => {
        const key = `${sharesOf[e].join()} ${styled[e].length ? boxes[e].style : ""}`;
        let kind = kinds.get(key);
        if (!kind) {
            const numbers = sharesOf[e].flatMap((i) => shares[i]).sort((a, b) => a - b);
            budget.keep(toKeep(key) + KEPT.inMap + 2 * KEPT.object + numbers.length * KEPT.item);
            kinds.set(key, (kind = { id: kinds.size, rules: numbers, style: styled[e] }));
        }
        return kind;
    });
    // Boxes of one kind in boxes of one kind look the same in every situation.
    const alike = [];
    const members = [];
    const groups = new Map();
    boxes.forEach(({ parent }, e) => {
        const key = `${kindOf[e].id} ${alike[parent]}`;
        if (!groups.has(key))
            groups.set(key, members.push([]) - 1);
        alike[e] = groups.get(key);
        members[alike[e]].push(e);
    });
    /** Per group the rules for its boxes and for what is around them, and as text what those depend on. */
    const along = [];
    const names = new Map();
    const aboutsIn = new Map();
    /** What a condition asks about, each once and as a number. */
    const aboutsOf = (when) => {
        let out = aboutsIn.get(when);
        if (!out) {
            budget.spend(sizeOf(when) / 5);
            out = [...new Set(questionsIn(when).map(({ about }) => about))].map((about) => names.get(about) ?? names.set(about, names.size).get(about));
            budget.keep(KEPT.inMap + KEPT.object + out.length * KEPT.item);
            aboutsIn.set(when, out);
        }
        return out;
    };
    const abouts = rules.map(({ when }) => aboutsOf(when));
    const asksIn = (list) => {
        const all = new Set();
        for (const n of list) {
            budget.spend(abouts[n].length / 10);
            for (const about of abouts[n])
                all.add(about);
        }
        return [...all].sort((a, b) => a - b).join();
    };
    members.forEach(([first]) => {
        const parent = boxes[first].parent;
        const own = kindOf[first].rules;
        const around = parent < 0 ? undefined : along[alike[parent]];
        budget.spend(0.5 + own.length / 5 + (own.length && around ? around.rules.length / 5 : 0));
        const all = own.length || !around ? [...new Set([...(around?.rules ?? []), ...own])] : around.rules;
        if (all === around?.rules)
            along.push(around);
        else {
            const asks = asksIn(all);
            budget.keep(KEPT.object + toKeep(asks) + all.length * KEPT.item);
            along.push({ rules: all, asks });
        }
    });
    const layers = boxes.flatMap(({ pseudo, slot }, e) => (e > 0 && slot === undefined && (pseudo ? true : placed.has(`${e}`)) ? [e] : []));
    // What lies over a part depends on what the rules for the two ask, and not on all that the page asks. So layers and parts
    // that ask the same are looked at together, each in the situations that make a difference to them.
    const [partsBy, layersBy] = [new Map(), new Map()];
    for (const one of seen) {
        const own = new Set(one.words.map(({ word }) => along[alike[word]]));
        const key = [...new Set([...own].map(({ asks }) => asks))].sort().join("|");
        const same = partsBy.get(key) ?? partsBy.set(key, { rules: new Set(), seen: [] }).get(key);
        same.seen.push(one);
        const before = same.rules.size;
        for (const { rules } of own)
            for (const n of rules)
                same.rules.add(n);
        budget.keep((same.rules.size - before) * KEPT.inSet);
    }
    const added = new Set();
    for (const e of layers) {
        const own = along[alike[e]];
        const same = layersBy.get(own.asks) ?? layersBy.set(own.asks, { rules: new Set(), layers: [] }).get(own.asks);
        same.layers.push(e);
        const before = same.rules.size;
        if (!added.has(`${alike[e]}`))
            for (const n of own.rules)
                same.rules.add(n);
        budget.keep((same.rules.size - before) * KEPT.inSet);
        added.add(`${alike[e]}`);
    }
    const looks = new Map();
    const first = new Map();
    const work = { left: MOST_WORK };
    const overs = layersBy.size ? [...layersBy.values()] : [{ rules: new Set(), layers: [] }];
    const rulesIn = (list) => [...list].reduce((sum, { rules }) => sum + rules.size, 0);
    budget.spend(partsBy.size * overs.length + (overs.length * rulesIn(partsBy.values()) + partsBy.size * rulesIn(overs)) / 10);
    /** The parts of a group that something lies over, in how many of the ways that it can look; null when those are too many. */
    const look = (group, all) => {
        let kept = 0;
        /** Counts what is kept for this group only. */
        const hold = (words) => { budget.keep(words); kept += words; };
        const out = lookIn(group, all, hold);
        budget.drop(kept);
        return out;
    };
    const lookIn = (group, all, hold) => {
        const mine = [...new Set(group.rules.flatMap((some) => [...some]))].sort((a, b) => a - b).map((n) => rules[n]);
        hold(mine.length * (KEPT.item + KEPT.inMap));
        const place = new Map(mine.map((rule, i) => [rule, i]));
        budget.spend(toAnswer(mine.map((r) => r.when)));
        // Only which rules hold counts here, so one size stands for all with the same rules: of the screen the widest, as a box
        // on it can then be wide or narrow.
        const asked = [...answersTo(mine.map((r) => r.when), (about) => (about === "width" ? "largest" : "smallest"))];
        const count = asked[0][1].answers.reduce((n, width) => n + countAnswered(new Map([["width", width]]), asked.slice(1)), 0);
        if (count * mine.length > MOST_SITUATIONS)
            return null;
        /** Per question the rules that depend on it and on none after it. */
        const decides = asked.map(() => []);
        const turn = new Map(asked.map(([about], i) => [about, i]));
        const on = mine.map(({ when }, n) => {
            if (typeof when === "boolean")
                return when;
            decides[Math.max(...questionsIn(when).map((q) => turn.get(q.about)))].push(n);
            return false;
        });
        const costs = decides.map((list) => 1 + list.reduce((sum, n) => sum + sizeOf(mine[n].when), 0) / 10);
        // Situations with the same rules are one, and so are those that differ only in rules that others then replace.
        const different = new Set();
        eachSituation(asked, (s, i) => {
            budget.spend(costs[i]);
            for (const n of decides[i])
                on[n] = holds(mine[n].when, s);
        }, () => {
            budget.spend(1 + mine.length / 20);
            const key = on.map(Number).join("");
            if (!different.has(key))
                hold(toKeep(key) + KEPT.inSet);
            different.add(key);
        });
        const replaced = withoutReplaced(mine, budget, hold);
        const ways = new Set();
        for (const all of different) {
            const key = replaced([...all].map((yes) => yes === "1")).map(Number).join("");
            if (!ways.has(key))
                hold(toKeep(key) + KEPT.inSet);
            ways.add(key);
        }
        const found = new Map();
        for (const way of ways) {
            const on = [...way].map((yes) => yes === "1");
            let kept = 0;
            /** Counts what is kept for this situation only. */
            const holdNow = (words) => { budget.keep(words); kept += words; };
            const covers = (still, own) => covering(boxes, { inside, pathTo }, around, kindOf, alike, group.layers, (n) => { const at = place.get(rules[n]); return at !== undefined && on[at] && (!own || rules[n].own) ? rules[n] : null; }, { ...animated, still }, work, budget, holdNow, first, looks);
            const now = new Set();
            for (const still of overruled.size ? [NONE_OF, overruled] : [NONE_OF]) {
                const over = covers(still, false);
                let own;
                for (const { part, words } of group.seen) {
                    if (now.has(part) || (!all && found.has(part)))
                        continue;
                    for (const { word, target } of words) {
                        // What the host itself stacks in a part is its own business.
                        const layer = over(word, target).find((e) => !inside(e, part) || !(own ??= covers(still, true))(word, target).includes(e));
                        if (layer === undefined)
                            continue;
                        now.add(part);
                        found.set(part, { layer: found.get(part)?.layer ?? boxes[layer], times: (found.get(part)?.times ?? 0) + 1 });
                        break;
                    }
                }
            }
            budget.drop(kept);
            if (work.left < 0)
                return null;
        }
        return { found, ways: ways.size, ofScreens: asked.every(([about]) => ofScreen(about)) };
    };
    const under = [];
    for (const { rules, seen } of partsBy.values()) {
        for (const over of overs) {
            const group = { rules: [rules, over.rules], seen, layers: over.layers };
            const result = look(group, false);
            if (!result)
                return [tooMany];
            if (result.found.size === 0)
                continue;
            const covered = seen.filter(({ part }) => result.found.has(part));
            budget.keep(2 * KEPT.object + covered.length * KEPT.item);
            under.push({ ...group, seen: covered });
        }
    }
    if (under.length === 0)
        return [];
    // Something does. How often, and what is first, is about all of those together.
    const whole = look({ rules: [...new Set(under.flatMap(({ rules }) => rules))], seen: seen.filter((s) => under.some((group) => group.seen.includes(s))), layers: [...new Set(under.flatMap(({ layers }) => layers))].sort((a, b) => a - b) }, true);
    if (!whole)
        return [tooMany];
    return [...whole.found.values()].map(({ layer: { tag, id, classes, pseudo, line, column }, times }) => {
        const when = times < whole.ways ? { when: whole.ofScreens ? "on some screens" : "in some situations" } : {};
        const name = `<${tag}${id ? ` id="${id}"` : ""}${classes.length ? ` class="${classes.join(" ")}"` : ""}>`;
        return { layer: pseudo ? `::${pseudo} of ${name}` : name, ...when, line, column };
    });
}
const NONE_OF = new Set();
/**
 * Leaves out the rules that hold but have no say, because stronger ones for the same elements set all of it again. The
 * host's rules are also looked at without the page's, so only its own can replace them.
 */
function withoutReplaced(rules, budget, hold) {
    const together = new Map();
    const lists = new Map();
    rules.forEach(({ hits, own }, n) => {
        budget.spend(hits.length / 20);
        let list = lists.get(hits);
        if (list === undefined) {
            list = hits.join();
            hold(toKeep(list) + KEPT.inMap);
            lists.set(hits, list);
        }
        const key = `${own} ${list}`;
        if (!together.has(key))
            hold(toKeep(key) + KEPT.inMap + KEPT.object);
        (together.get(key) ?? together.set(key, []).get(key)).push(n);
    });
    // The strongest first. Where nothing depends on the situation there is nothing to win.
    const groups = [...together.values()].filter((group) => group.length > 1 && group.some((n) => rules[n].when !== true)).map((group) => group.sort((a, b) => rules[b].specificity - rules[a].specificity || b - a));
    const names = new Map(groups.flat().map((n) => [n, [...new Set(rules[n].list.flatMap(({ prop }) => splitNames(prop).filter((name) => prop.startsWith("--") || SAYS.has(name))))]]));
    const size = groups.flat().reduce((sum, n) => sum + names.get(n).length, 0);
    hold(names.size * (KEPT.inMap + KEPT.object) + size * KEPT.item);
    return (on) => {
        budget.spend(1 + size / 5);
        const left = on.slice();
        for (const group of groups) {
            const set = new Set();
            for (const n of group) {
                if (!on[n])
                    continue;
                const own = names.get(n);
                if (own.every((name) => set.has(name)))
                    left[n] = false;
                else
                    for (const name of own)
                        set.add(name);
            }
        }
        return left;
    };
}
/** Finds with these rules what lies over the words in an element of a protected part, or takes the clicks that have to land in `target`. */
function covering(boxes, { inside, pathTo }, 
/** The protected parts and everything around them. */
around, kindOf, 
/** Per box which group it is in, with others that look the same. */
alike, 
/** The boxes that may lie over something they are not in, in this order. */
layers, 
/** A rule by its number; null for one that does not hold. */
ruleOf, 
/** Names of the @keyframes that draw an element as one piece while they run, and of those that change its z-index. The boxes in `still` are not lifted by them. */
animated, work, budget, 
/** Counts what is kept for as long as the answer is used. */
hold, 
/** The first word of each text that was read before, for these rules or for others. */
first, 
/** What was worked out for other situations. */
known) {
    const read = readerFor(budget);
    /** Reads a text, which costs as much as it is long. */
    const reading = (text) => { work.left -= toRead(text); budget.spend(2 * toRead(text)); return text; };
    const lookOf = (sheets, above) => {
        const set = new Map();
        const each = (wanted, take) => {
            for (const { list, specificity } of sheets) {
                budget.spend(list.length / 10);
                for (const d of list)
                    if (wanted(d.prop))
                        for (const [prop, text] of take(d))
                            if (specificity >= (set.get(prop)?.specificity ?? 0)) {
                                work.left -= toRead(text);
                                budget.spend(0.4);
                                set.set(prop, { text, specificity });
                            }
            }
        };
        each((prop) => prop.startsWith("--"), ({ prop, text }) => [[prop, text]]);
        const vars = variables(above, new Map([...set].map(([prop, { text }]) => [prop, text])), budget);
        // A colour that only the site knows is taken to be solid, and so is a background that is long once it is filled in.
        const textOf = ({ prop, text }) => {
            const whole = filledIn(prop, text, (name) => vars.get(name) ?? null, budget);
            return prop.startsWith("background") && (whole === null || whole.length > LONGEST) ? "#000" : (whole ?? "unset");
        };
        each((prop) => !prop.startsWith("--"), (d) => {
            if (d.sets)
                return d.sets;
            return read.text(`split ${d.prop}`, textOf(d), (t) => split(d.prop, t), 8);
        });
        const said = [...set].flatMap(([prop, { text }]) => (/^(?:initial|unset|revert|revert-layer)$/i.test(text) ? [] : [[prop, text]]));
        return { id: known.size, set: new Map(said), vars, words: new Map(), numbers: new Map() };
    };
    /** Per group. */
    const looks = [];
    const lookAt = (e) => (looks[alike[e]] ??= lookIn(e));
    const lookIn = (e) => {
        const [{ id, rules, style }, { parent }] = [kindOf[e], boxes[e]];
        const around = parent < 0 ? undefined : lookAt(parent);
        const on = rules.filter((n) => ruleOf(n));
        work.left -= 2;
        budget.spend(1 + rules.length / 10);
        const key = `${id} ${on.join()} ${around?.id}`;
        let look = known.get(key);
        if (!look) {
            look = lookOf([...on.map((n) => ruleOf(n)), ...style], around?.vars ?? NO_VARIABLES);
            budget.keep(toKeep(key) + LOOK_KEPT + look.set.size * KEPT.inMap);
            known.set(key, look);
        }
        return look;
    };
    /** Works it out once per element. */
    const once = (of) => { const known = []; return (e) => (e in known ? known[e] : (known[e] = of(e))); };
    /** The same once for boxes that look the same, as what is around them does then. Only being around a part can still differ. */
    const onceAlike = (of) => { const known = new Map(); return (e) => { const key = 2 * alike[e] + (around.has(e) ? 1 : 0); if (!known.has(key))
        known.set(key, of(e)); return known.get(key); }; };
    const get = (e, prop) => lookAt(e).set.get(prop);
    const word = (e, prop) => {
        const { set, words } = lookAt(e);
        if (!words.has(prop)) {
            const text = set.get(prop) ?? "";
            if (first.has(text)) {
                work.left -= toRead(text);
                budget.spend(0.4);
            }
            else {
                budget.keep(toKeep(text) + KEPT.inMap);
                first.set(text, read.pieces(reading(text))[0]?.toLowerCase());
            }
            budget.keep(KEPT.inMap);
            words.set(prop, first.get(text));
        }
        return words.get(prop);
    };
    const isSet = (e, prop) => !/^(?:|none|normal|auto)$/i.test(get(e, prop) ?? "");
    const number = (e, prop) => {
        const text = get(e, prop);
        if (text === undefined)
            return null;
        const { numbers } = lookAt(e);
        if (numbers.has(prop))
            work.left -= toRead(text);
        else
            budget.keep(KEPT.inMap), numbers.set(prop, read.measure(reading(text), { font: 16, width: 0, height: 0, whole: 1 }));
        return numbers.get(prop);
    };
    const depths = [];
    /** How many boxes it is in, itself included. */
    const depth = (e) => (depths[e] ??= boxes[e].parent < 0 ? 1 : depth(boxes[e].parent) + 1);
    /** With `display: contents` only what is in it is drawn. */
    const boxless = (e) => word(e, "display") === "contents";
    const boxAround = once((e) => { const { parent } = boxes[e]; return parent > 0 && boxless(parent) ? boxAround(parent) : parent; });
    const laidOut = (e, how) => e > 0 && how.test(word(boxAround(e), "display") ?? "");
    const position = (e) => (boxless(e) ? "" : (word(e, "position") ?? ""));
    const positioned = (e) => /^(?:absolute|relative|sticky|fixed)$/.test(position(e));
    const out = (e) => /^(?:absolute|fixed)$/.test(position(e));
    const moved = (e) => (lookAt(e).moved ??= MOVES.some((p) => isSet(e, p)));
    const shaped = (e) => (lookAt(e).shaped ??= SHAPES.some((p) => isSet(e, p) && !movesNothing(p, get(e, p))));
    /** The nearest one, itself first, that has another shape or place than its sides say; -1 for none. */
    const shapedAt = once((e) => (shaped(e) ? e : boxes[e].parent < 0 ? -1 : shapedAt(boxes[e].parent)));
    const opacity = (e) => number(e, "opacity") ?? 1;
    /** Whether it has one of these animations. */
    const plays = (e, names) => names.size > 0 && ["animation", "animation-name"].some((p) => { const text = get(e, p); return text !== undefined && read.text(names, reading(text), (t) => pieces(t).some((name) => names.has(name)), 8); });
    /** z-index, where it counts: on positioned elements and on children of a grid or flex box. One that changes gets the worst. */
    const zIndex = (e) => !(positioned(e) || laidOut(e, /(?:flex|grid)$/)) ? undefined : plays(e, animated.stacking) ? (around.has(e) ? -Infinity : Infinity) : (number(e, "z-index") ?? undefined);
    /** Whether it is painted as one piece with everything in it. */
    const ownLayer = onceAlike((e) => !boxless(e) && (zIndex(e) !== undefined || moved(e) || opacity(e) !== 1 || word(e, "isolation") === "isolate" || /^(?:sticky|fixed)$/.test(position(e)) || word(e, "transform-style") === "preserve-3d" ||
        ["mix-blend-mode", "will-change", "clip-path", "mask"].some((p) => isSet(e, p)) || (!animated.still.has(e) && plays(e, animated.lifting))));
    /** The layers around it, itself last, and the last one in those that is only positioned. */
    const lifted = once((e) => {
        const { parent } = boxes[e];
        const out = parent < 0 ? { place: [], last: [] } : lifted(parent);
        budget.spend(0.2);
        if (!ownLayer(e))
            return positioned(e) ? { place: out.place, last: [[0, e]] } : out;
        budget.spend(out.place.length / 10);
        hold(KEPT.object + (out.place.length + 1) * KEPT.item + KEPT.object);
        return { place: [...out.place, [zIndex(e) ?? 0, e]], last: [] };
    });
    /** Where the browser paints it: compare from left to right. In-flow content comes after negative z-index and before 0. */
    const paint = once((e) => {
        const { place, last } = lifted(e);
        budget.spend(0.5 + place.length / 10);
        hold(2 * KEPT.object + (place.length + 1) * KEPT.item);
        return ownLayer(e) || positioned(e) ? [...place, ...last] : [...place, ...last, [-0.5, e]];
    });
    /** Whether it comes after the other one in the document, or in the order that a grid or flex box gives them. */
    const later = (a, b) => {
        budget.spend((depth(a) + depth(b)) / 10);
        const [x, y] = [pathTo(a), pathTo(b)];
        const at = x.findIndex((e, i) => e !== y[i]);
        const turn = (e) => (e !== undefined && !out(e) && laidOut(e, /(?:flex|grid)$/) ? (number(e, "order") ?? 0) : 0);
        return (y[at] === undefined ? 0 : turn(x[at]) - turn(y[at])) > 0 || (turn(x[at]) === turn(y[at]) && boxes[a].order > boxes[b].order);
    };
    /** Where the words in it are painted. */
    const words = once((e) => {
        const place = paint(e);
        hold(2 * KEPT.object + (place.length + 1) * KEPT.item);
        return [...place, [-0.5, e]];
    });
    /** Whether it is painted over the words in the other one. */
    const above = (e, under) => {
        const [x, y] = [paint(e), words(under)];
        budget.spend((x.length + y.length) / 20);
        let at = 0;
        while (at < x.length && at < y.length && x[at][0] === y[at][0] && x[at][1] === y[at][1])
            at++;
        if (at === x.length || at === y.length)
            return false;
        return x[at][0] === y[at][0] ? later(x[at][1], y[at][1]) : x[at][0] > y[at][0];
    };
    const shown = once((e) => {
        budget.spend(depth(e) / 5);
        let seen;
        for (let i = e; i >= 0; i = boxes[i].parent) {
            if (boxes[i].hidden || word(i, "display") === "none")
                return false;
            seen ??= word(i, "visibility");
        }
        return seen === undefined || seen === "visible";
    });
    const solid = (e) => 
    // One that takes over the background of what it is in.
    (boxes[e].parent > 0 && /^inherit$/i.test(get(e, "background-color") ?? get(e, "background") ?? "") && solid(boxes[e].parent)) || MEDIA.has(boxes[e].tag) || (lookAt(e).solid ??= ["background", "background-color", "background-image"].some((p) => { const text = get(e, p); return !!text && read.text("solid", reading(text), isSolid, 40); }) || plays(e, animated.painting));
    /** Whether the words under it cannot be read any more, by its colour or its backdrop-filter. */
    const hides = (e, under) => {
        if (solid(e))
            return true;
        if (!["backdrop-filter", "-webkit-backdrop-filter"].some((p) => { const text = get(e, p); return !!text && read.text("smears", text, (t) => smears(t, budget), 8); }))
            return false;
        budget.spend(depth(e));
        // An element around both that is drawn on its own first keeps the filter inside. Without a background there, what the
        // filter shows is see-through and the text stays sharp.
        for (let i = boxes[e].parent; i > 0; i = boxes[i].parent) {
            if (inside(under, i) && ["background", "background-color", "background-image"].some((p) => isSet(i, p) && word(i, p) !== "transparent"))
                return true;
            if (["filter", "backdrop-filter", "clip-path", "mask", "mix-blend-mode"].some((p) => isSet(i, p)) || opacity(i) !== 1)
                return false;
        }
        return true;
    };
    const faint = once((e) => { budget.spend(depth(e) / 5); for (let i = e; i >= 0; i = boxes[i].parent)
        if (opacity(i) < 0.5)
            return true; return false; });
    const takesClicks = once((e) => {
        budget.spend(depth(e) / 5);
        for (let i = e; i >= 0; i = boxes[i].parent) {
            const events = word(i, "pointer-events");
            if (events)
                return events !== "none";
        }
        return true;
    });
    /** The box that an absolutely positioned one takes its place from. */
    const holder = once((e) => {
        budget.spend(depth(e) / 5);
        let i = boxes[e].parent;
        while (i > 0 && !holds(i) && (position(e) === "fixed" || !positioned(i)))
            i = boxes[i].parent;
        return i;
    });
    const holds = (e) => (lookAt(e).holds ??= moved(e) || read.text("will move", get(e, "will-change") ?? "", (t) => /transform|translate|scale|rotate|filter|perspective/.test(t)));
    /** Whether it takes all of that box, whatever the size of it. */
    const fills = once((e) => {
        if (!out(e))
            return false;
        const look = lookAt(e);
        return (look.fills ??= takesAll(e));
    });
    const takesAll = (e) => 
    // What the site draws is no higher or wider than it has to be, so there a large size is all of it.
    (boxes[holder(e)].part ? BOXES.slice(0, 1) : BOXES).every((box) => [["width", "left", "right"], ["height", "top", "bottom"]].every(([size, start, end]) => {
        const whole = box[size];
        const px = (prop) => { const text = get(e, prop); return text === undefined ? null : read.measure(reading(text), { font: 16, width: box.width, height: 800, whole }); };
        const [from, to] = [px(start), px(end)];
        if (from === null && to === null)
            return false;
        const own = px(size) ?? (from !== null && to !== null ? whole - from - to : 0);
        const long = Math.max(px(`min-${size}`) ?? 0, Math.min(own, px(`max-${size}`) ?? Number.POSITIVE_INFINITY));
        const at = from ?? whole - to - long;
        return Math.min(whole, at + long) - Math.max(0, at) >= NEARLY * whole;
    }));
    const stretched = (e, props) => props.every((p) => !isSet(e, p) || /^(?:100%|stretch)$/.test(get(e, p)));
    const placeOf = (e) => {
        const [area = "", row = "", column = ""] = ["grid-area", "grid-row", "grid-column"].map((p) => read.text("without spaces", get(e, p) ?? "", (t) => t.replace(/\s/g, "")));
        return read.text("place", `${area} ${row} ${column}`, () => (/auto|span/.test(area + row + column) || !(/^[a-z]|\//i.test(area) || (row && column)) ? null : ++places));
    };
    /** The place in a grid that it was given by row and column, and whether it takes all of it. */
    const cell = once((e) => {
        if (!laidOut(e, /grid$/))
            return null;
        const look = lookAt(e);
        if (look.cell === undefined)
            look.cell = placeOf(e);
        if (look.cell === null || (out(e) && holder(e) !== boxAround(e)))
            return null;
        const free = stretched(e, ["place-self", "align-self", "justify-self", "width", "height", "max-width", "max-height"]) && !isSet(e, "aspect-ratio") && stretched(boxAround(e), ["place-items", "align-items", "justify-items"]);
        // A picture is stretched only by its own size.
        return { at: look.cell, whole: out(e) ? fills(e) : free && (!MEDIA.has(boxes[e].tag) || (isSet(e, "width") && isSet(e, "height"))) };
    });
    /** Whether one takes all of the place that this one is in. What is around that place is looked up once for all layers. */
    const spreadsIn = (over) => {
        budget.spend(depth(over) / 2);
        /** Per box around it, what stands directly in that box. */
        const beside = new Map();
        for (const i of pathTo(over))
            if (i > 0 && !boxless(i) && !beside.has(boxAround(i)))
                beside.set(boxAround(i), i);
        const spreads = once((e) => {
            if (e <= 0)
                return false;
            budget.spend(1);
            const own = cell(e);
            if (!own)
                return fills(e) && (inside(over, holder(e)) || spreads(holder(e)));
            const other = beside.get(boxAround(e));
            return own.whole && other !== undefined && cell(other)?.at === own.at;
        });
        return spreads;
    };
    // Only what is taken out of the page or has a place in a grid can fill the place of something else.
    const filling = layers.filter((e) => (fills(e) || cell(e)?.whole));
    budget.spend(layers.length);
    return (under, target) => {
        let spreads;
        return [...pathTo(under).reverse(), ...filling].filter((e) => {
            budget.spend(LAYER);
            if ((work.left -= 0.1) < 0 || e === under || boxless(e) || !above(e, under) || !shown(e))
                return false;
            // With another shape, or somewhere else, it can miss the part.
            if (!inside(under, e) && (!(spreads ??= spreadsIn(under))(e) || !(shapedAt(e) < 0 || inside(under, shapedAt(e)))))
                return false;
            return (takesClicks(e) && !inside(e, target)) || (hides(e, under) && !faint(e));
        });
    };
}
//# sourceMappingURL=covered.js.map