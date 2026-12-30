import { Conditions, countQuestions, idOf, maybe, VISITOR } from "./conditions.js";
import { endingIn, keyOf, outside, partMatches, toCompare } from "./hidden.js";
import { readerFor } from "./values.js";
import { KEPT, toKeep, toRead, Work } from "./work.js";
/** States that last only while the visitor does something, with what that is. Browsers let :visited change colours only. */
const PASSING = /^(?:hover|active|focus|focus-visible|focus-within|visited)$/;
const DOES = { hover: ["hover", "press"], active: ["press"], focus: ["press", "keys"], "focus-within": ["press", "keys"], "focus-visible": ["keys"] };
/** Whether the visitor was at the page of a link before. */
export const VISITED = "was there before";
const FOCUSABLE = /^(?:a|button|input|select|textarea|summary)$/;
const CONTROL = /^(?:button|input|select|textarea|fieldset|option|optgroup)$/;
/** Attributes that say how something is now, and not what it is, such as the mark on a protected part. */
const CHANGING = /^(?:disabled|open|hidden|checked|aria-.+|data-(?!ap-part$).+)$/;
/** How an attribute that is not there is written as an answer. */
const ABSENT = "(none)";
/** A condition of more questions than this becomes a single one of its own. */
const MOST = 8;
/** So many elements are looked at that the site can have before something. */
const PLACES = 24;
/** So many together, or so many for each of the things that the site draws. */
const eachOf = (n) => [`${n}`, `${n} each`];
const FIRST_PLACES = Array.from({ length: PLACES }, (_, i) => eachOf(i)).flat();
/** Whether the place comes to the one that is looked for with so many things before it. */
const fits = (n, wanted, step) => (step === 0 ? n === wanted : (n - wanted) % step === 0 && (n - wanted) / step >= 0);
/** How many of `after` things there are before an element, for a selector that wants `wanted` of them, or `step` more. */
class PlaceQuestion {
    about;
    wanted;
    step;
    after;
    answersTo;
    constructor(about, wanted, step, after, answersTo) {
        this.about = about;
        this.wanted = wanted;
        this.step = step;
        this.after = after;
        this.answersTo = answersTo;
    }
    get answers() {
        return this.answersTo(this.wanted, this.step);
    }
    yes(n) {
        return fits(Number.parseInt(String(n), 10) * (String(n).endsWith("each") ? this.after : 1), this.wanted, this.step);
    }
}
/** Of a longer :has(…) only this much is in its questions, with a number: there can be one for each element. */
const LONG_NAME = 40;
/** The words of memory that a question takes, with its answers, and what finds the elements of a selector: once for itself and once more for each of its parts. */
const [QUESTION_KEPT, MATCHER_KEPT] = [90, 30];
/** How a question about what the site has around the page starts. */
export const SITE = "around the page:";
function reads({ attribute, matcher, value }, written, read) {
    if (written === undefined)
        return false;
    const [has, wanted] = /^(?:lang|dir|type)$/.test(attribute) ? [written.toLowerCase(), value.toLowerCase()] : [written, value];
    switch (matcher) {
        case undefined: return true;
        case "~=": return wanted !== "" && read.text("in words", has, (t) => new Set(t.split(/\s+/))).has(wanted);
        case "|=": return has === wanted || has.startsWith(`${wanted}-`);
        case "^=": return wanted !== "" && has.startsWith(wanted);
        case "$=": return wanted !== "" && has.endsWith(wanted);
        case "*=": return wanted !== "" && has.includes(wanted);
        default: return has === wanted;
    }
}
/**
 * For a page's elements (its root first): when a selector matches one of them. `prefix` is that of the site's
 * behaviours, `around` are the elements around the parts to look at. With `visited` it is a question whether a link was
 * followed before. What the page's own selectors ask counts in `work`.
 */
export function selectorStates(elements, prefix, around, isolation, work = new Work(), visited = false) {
    const shadow = isolation === "shadow-dom";
    const scripted = elements.some((el) => el.behaviour);
    /** A script of the page can change its attributes. */
    const live = [];
    elements.forEach((el, e) => { live[e] = el.behaviour || (el.parent >= 0 && live[el.parent]) || (scripted && el.id !== undefined); });
    const conditions = new Conditions(work);
    /** Elements that are alike are asked about together, under a short name: there can be many questions about each. */
    const labels = [];
    const names = new Map();
    const label = (e) => {
        if (labels[e] !== undefined)
            return labels[e];
        const { tag, id, classes } = elements[e];
        const whole = `${tag}${id ? `#${id}` : ""}${classes.map((c) => `.${c}`).join("")}`;
        return (labels[e] = names.get(whole) ?? names.set(whole, `${tag} ${names.size}`).get(whole));
    };
    /** The same question about elements that are alike is one object, so conditions can be compared. */
    const questions = new Map();
    const question = (key, make, keeps = QUESTION_KEPT) => {
        if (!questions.has(key)) {
            work.keep(toKeep(key) + KEPT.inMap + keeps);
            questions.set(key, make());
        }
        return questions.get(key);
    };
    /**
     * Per element its place among the ones next to it, from 1. After `after` things that the site draws, or has around the
     * page, it is the first place it can have: another time the site draws more there, or nothing.
     */
    const seats = new Map();
    const seatsOf = (fromEnd, ofType) => {
        const key = `${fromEnd}${ofType}`;
        let out = seats.get(key);
        if (out)
            return out;
        seats.set(key, (out = []));
        const counts = new Map();
        const drawn = new Map([[-1, 1]]);
        for (let i = 0; i < elements.length; i++) {
            const e = fromEnd ? elements.length - 1 - i : i;
            const { parent, tag, slot, byHost, absent } = elements[e];
            const kind = `${parent}${ofType ? tag : ""}`;
            const before = counts.get(kind) ?? 0;
            const after = drawn.get(parent) ?? 0;
            out[e] = { first: before + 1, after };
            if (slot === undefined && !byHost && !absent)
                counts.set(kind, before + 1);
            else
                drawn.set(parent, after + 1);
        }
        return out;
    };
    /** Per kind of place the elements by the one they have, and those that can have another: what the site draws comes before them. */
    const seated = new Map();
    const seatedBy = (fromEnd, ofType) => {
        const key = `${fromEnd}${ofType}`;
        let out = seated.get(key);
        if (out)
            return out;
        seated.set(key, (out = { at: new Map(), loose: [], last: 0 }));
        for (const [e, { first, after }] of seatsOf(fromEnd, ofType).entries()) {
            if (after > 0)
                out.loose.push(e);
            else
                (out.at.get(first) ?? out.at.set(first, []).get(first)).push(e);
            out.last = Math.max(out.last, first);
        }
        return out;
    };
    const ending = endingIn(elements);
    const near = (part) => {
        let least = ending(part);
        for (const ask of part.asks ?? []) {
            if (!("step" in ask))
                continue;
            const { at, loose, last } = seatedBy(ask.fromEnd, ask.ofType);
            const { step, offset } = ask;
            if (loose.length >= least.length)
                continue;
            work.spend(loose.length / 10);
            const found = [...loose];
            // The first of these places, counting up or down.
            let place = step > 0 && offset < 1 ? offset + Math.ceil((1 - offset) / step) * step : offset;
            if (step < 0 && place > last)
                place += Math.ceil((place - last) / -step) * step;
            for (; place >= 1 && place <= last && found.length < least.length; place += step) {
                work.spend(0.1);
                for (const e of at.get(place) ?? [])
                    found.push(e);
                if (step === 0)
                    break;
            }
            if (found.length < least.length)
                least = found.sort((a, b) => a - b);
        }
        return least;
    };
    const read = readerFor(work);
    /** The class attribute of an element, for a selector that asks for it as text. */
    const classLists = [];
    const asked = new WeakMap();
    /** What an attribute is asked, as a short text. */
    const askOf = (a) => {
        let out = asked.get(a);
        if (out === undefined)
            asked.set(a, (out = read.mark(JSON.stringify(a))));
        return out;
    };
    const attribute = (a, e) => {
        const el = elements[e];
        const name = a.attribute;
        if (name === "disabled")
            return state(name, e);
        const written = name === "class" ? (classLists[e] ??= el.classes.join(" ")) : name === "id" ? el.id : name === "hidden" && el.hidden ? "" : el.attributes?.get(name);
        // This one is set as soon as the element comes into view.
        if (name === "data-revealed" && el.attributes?.has(`data-${prefix}-reveal`))
            return reads(a, "true", read);
        const theme = e === 0 && name === "data-theme";
        work.spend((written?.length ?? 0) / 500);
        // Who closes a <details> around a part does so to put it away.
        const own = e === 0 ? theme || name === "lang" || name === "dir" : CHANGING.test(name) && !name.startsWith(`data-${prefix}-`) && (live[e] || el.byHost || (el.tag === "details" && !around.has(e)));
        if (!own)
            return reads(a, written, read);
        const about = theme ? "theme" : `${label(e)}[${name}]`;
        work.spend(0.5);
        return question(`${about} ${read.mark(written)} ${askOf(a)}`, () => ({ about, answers: [...new Set([ABSENT, ...(theme ? ["light", "dark"] : [written ?? "true"]), a.value || "true"])], yes: (v) => reads(a, v === ABSENT ? undefined : String(v), read), ...(e === 0 ? {} : { now: written ?? ABSENT }) }));
    };
    const so = (about, now) => question(`${about} ${now}`, () => maybe(about, now));
    const state = (name, e) => {
        const { tag, attributes } = elements[e];
        // Inside an :is(), `:scope` is not the page but the document around it.
        if (name === "visited" && visited && tag === "a")
            return so(VISITED, "no");
        if (PASSING.test(name) && DOES[name] && around.has(e) && (!/^focus(?:-visible)?$/.test(name) || (elements[e].byHost && (FOCUSABLE.test(tag) || attributes?.has("tabindex"))))) {
            const does = DOES[name];
            return question(`${VISITOR} ${name}`, () => ({ about: VISITOR, answers: ["no", "hover", "press", "keys"], yes: (a) => does.includes(String(a)), now: "no" }));
        }
        if (PASSING.test(name) || name === "scope")
            return false;
        if (name === "enabled")
            return CONTROL.test(tag) && conditions.not(state("disabled", e));
        if (name === "open")
            return attribute({ attribute: name, value: "" }, e);
        if (!(name === "disabled" ? CONTROL : name === "checked" ? /^(?:input|option)$/ : /^/).test(tag))
            return false;
        // A longer one, such as :has(…), is about what is on the page.
        return so(`${label(e)}:${name.length > LONG_NAME ? `${name.slice(0, LONG_NAME)} ${read.mark(name)}` : name}`, /[^\w-]/.test(name) ? undefined : attributes?.has(name) ? "yes" : "no");
    };
    const abouts = new Map();
    /** Per place that is looked for the numbers that make a difference: many elements ask for the same ones. */
    const tried = new Map();
    const placesTo = (wanted, step) => {
        // So many together, or so many for each of those things: a number of its own for each would be too many to try.
        const more = [wanted - 1, wanted, wanted + 1, wanted + step].filter((n) => n >= PLACES);
        const key = more.join();
        work.spend(0.5);
        let out = tried.get(key);
        if (!out) {
            out = [...FIRST_PLACES, ...more.flatMap(eachOf)];
            work.keep(toKeep(key) + KEPT.map + out.length * KEPT.item + more.length * KEPT.object);
            tried.set(key, out);
        }
        return out;
    };
    const place = (a, e) => {
        const { step, offset, fromEnd, ofType } = a;
        const { first, after } = seatsOf(fromEnd, ofType)[e];
        // How many the site has to put before it for the first place that fits.
        let wanted = offset - first;
        if (step > 0 && wanted < 0)
            wanted = ((wanted % step) + step) % step;
        if (after === 0)
            return fits(0, wanted, step);
        // Counting down or to one place, `offset` is the last that fits. Counting up there is always a later one.
        if (step <= 0 && wanted < 0)
            return false;
        if (step === 1 && wanted === 0)
            return true;
        const { parent, tag } = elements[e];
        const about = `${parent < 0 ? SITE : `in ${label(parent)}`} how many${ofType ? ` ${tag}` : ""} ${fromEnd ? "after" : "before"} it`;
        // A page can have very many of these, about the same places.
        return question(`${about} ${after} ${step} ${wanted}`, () => {
            work.spend(5);
            return new PlaceQuestion(abouts.get(about) ?? abouts.set(about, about).get(about), wanted, step, after, placesTo);
        }, KEPT.object);
    };
    // Most answers are plain yes or no, and a page has many elements to ask: those go first.
    const both = (a, b) => {
        if (a === true || b === false)
            return b;
        if (b === true || a === false)
            return a;
        return conditions.all(a, b);
    };
    const either = (a, b) => {
        if (a === false || b === true)
            return b;
        if (b === false || a === true)
            return a;
        const c = conditions.any(a, b);
        return countQuestions(c) > MOST ? so(`one of ${idOf(c)}`) : c;
    };
    /** Whether the host matches this `:host`. */
    const onHost = ({ asks = [] }) => conditions.all(...asks.map((a) => ("attribute" in a ? attribute(a, 0) : so(`${SITE} ${JSON.stringify(a)}`))));
    const known = new WeakMap();
    /** What was found for the first parts of a selector, for all that start with those and go on in the same way. */
    const starts = new Map();
    const numbers = new Map();
    const matcher = (parts, bySite) => {
        const before = known.get(parts);
        if (before)
            return before;
        const there = outside(parts, elements[0], shadow);
        /** Whether something around the page matches the first `i + 1` parts. */
        const beyond = (i, way) => {
            const p = parts[i];
            const next = way === "+" || way === "~";
            if (!(next ? there.before : there.above)[i])
                return false;
            if (shadow && !next && p.host)
                return onHost(p);
            // The site knows what it has there, and does not write its own rules to hide a part.
            if (bySite)
                return false;
            // Pages can have many of these (`h2 + *`), so for all of them together it is one question.
            if (way === "+" && i === 0 && !(p.ids.length || p.classes.length || p.tests || p.asks)) {
                return question(`${SITE} ${p.tag}`, () => ({ about: `${SITE} the element right before it`, answers: [p.tag ?? "another", "another", ABSENT], yes: (a) => a !== ABSENT && (p.tag === undefined || a === p.tag) }));
            }
            return so(`${SITE} ${way} ${JSON.stringify(parts.slice(0, i + 1))}`);
        };
        const asks = parts.map((p) => [...(p.tests ?? []), ...(p.asks ?? [])]);
        let start = -1;
        work.keep((1 + parts.length) * MATCHER_KEPT);
        const memo = parts.map((part, i) => {
            const key = `${i ? start : bySite} ${keyOf(part)}`;
            if (!bySite)
                work.spend(toRead(key));
            if (!numbers.has(key)) {
                work.keep(toKeep(key) + KEPT.inMap);
                numbers.set(key, numbers.size);
            }
            start = numbers.get(key);
            // What comes next says which way these are looked for: around an element, or before it.
            const looked = `${start} ${parts[i + 1]?.combinator === "~"}`;
            const before = starts.get(looked);
            if (before)
                return before;
            work.keep(KEPT.map + KEPT.inMap);
            const found = new Map();
            starts.set(looked, found);
            return found;
        });
        /** Whether this element, or one before it on the way up or back, matches the first `i + 1` parts. */
        const along = (i, from, way) => {
            const done = memo[i];
            const todo = [];
            let e = from;
            for (; e >= 0 && !done.has(e); e = elements[e][way])
                todo.push(e);
            let c = e >= 0 ? done.get(e) : way === "parent" && beyond(i, " ");
            work.keep(todo.length * KEPT.inMap);
            while (todo.length) {
                const at = todo.pop();
                done.set(at, (c = c === true ? c : either(one(i, at), c)));
            }
            return c;
        };
        const one = (i, e) => {
            const { parent, previous } = elements[e];
            if (!bySite)
                work.spend(0.2 + toCompare(parts[i]));
            if (!partMatches(parts[i], elements[e]))
                return false;
            let own = true;
            for (const a of asks[i]) {
                if ("any" in a) {
                    if (!bySite)
                        work.spend(a.any.length / 4);
                    const c = conditions.any(...a.any.map((inner) => matcher(inner, bySite)(e)));
                    own = both(own, a.not ? conditions.not(c) : c);
                }
                else
                    own = both(own, "attribute" in a ? attribute(a, e) : "state" in a ? state(a.state, e) : place(a, e));
                if (!bySite)
                    work.spend(typeof own === "boolean" ? 0.25 : 1);
                if (own === false)
                    return false;
            }
            if (i === 0)
                return own;
            const way = parts[i].combinator;
            if (parent < 0)
                return both(own, beyond(i - 1, way));
            switch (way) {
                case " ": return both(own, along(i - 1, parent, "parent"));
                case "~": return both(own, along(i - 1, previous, "previous"));
                case ">": return both(own, one(i - 1, parent));
                case "+": return previous < 0 ? false : both(own, one(i - 1, previous));
            }
        };
        const match = (e) => one(parts.length - 1, e);
        known.set(parts, match);
        return match;
    };
    const when = ({ parts, host, origin }) => {
        const [first] = parts;
        return host && first.host ? (e) => e === 0 && onHost(first) : matcher(parts, origin === "host");
    };
    return { when, near, conditions };
}
//# sourceMappingURL=states.js.map