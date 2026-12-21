import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  BEHAVIOUR_BUNDLES,
  BEHAVIOUR_NAMES,
  behavioursInBundles,
  detectUsedBundles,
  resolveBehaviourName,
  suggestBehaviour,
} from "../src/behaviours/manifest.js";
import { definePageSpec, isFontAllowed, resolveSlotCardinality } from "../src/spec/index.js";

describe("definePageSpec runtime checks", () => {
  it("rejects a spec without media.images.validateSrc or links, even when types are bypassed", () => {
    const links = { policy: "https-and-anchors" };
    expect(() => definePageSpec({ name: "x", links } as never)).toThrow(/media\.images\.validateSrc/);
    expect(() => definePageSpec({ name: "x", media: { images: {} }, links } as never)).toThrow(/media\.images\.validateSrc/);
    expect(() =>
      definePageSpec({ name: "x", media: { images: { validateSrc: () => ({ ok: false }) } } } as never),
    ).toThrow(/links is required/);
  });
});

describe("behaviours manifest", () => {
  it("contains 35 canonical behaviours across 4 bundles", () => {
    expect(BEHAVIOUR_BUNDLES).toEqual(["core", "media", "motion", "showcase"]);
    expect(BEHAVIOUR_NAMES.length).toBe(35);
    expect(behavioursInBundles(["core"]).size).toBe(11);
    expect(behavioursInBundles(["media"]).size).toBe(8);
    expect(behavioursInBundles(["motion"]).size).toBe(9);
    expect(behavioursInBundles(["showcase"]).size).toBe(7);
  });

  it("maps legacy behaviour names to canonical names", () => {
    expect(resolveBehaviourName("strip")).toBe("carousel");
    expect(resolveBehaviourName("gallery")).toBe("carousel");
    expect(resolveBehaviourName("compare")).toBe("before-after");
    expect(resolveBehaviourName("clip")).toBe("hover-swap");
    expect(resolveBehaviourName("trailer")).toBe("video-facade");
    expect(resolveBehaviourName("spots")).toBe("hotspots");
    expect(resolveBehaviourName("sound")).toBe("audio");
    expect(resolveBehaviourName("run")).toBe("marquee");
    expect(resolveBehaviourName("depth")).toBe("parallax");
    expect(resolveBehaviourName("typing")).toBe("typewriter");
    expect(resolveBehaviourName("pointer")).toBe("spotlight");
    expect(resolveBehaviourName("toggle")).toBe("switch");
    expect(resolveBehaviourName("fold")).toBe("accordion");
    expect(resolveBehaviourName("turn")).toBe("sprite");
    expect(resolveBehaviourName("talk")).toBe("dialogue");
    expect(resolveBehaviourName("does-not-exist")).toBeNull();
  });

  it("detects required lazy bundles and suggests typo fixes", () => {
    const used = new Set(["tabs", "carousel", "tour"]);
    expect([...detectUsedBundles(used)].sort()).toEqual(["core", "media", "showcase"]);
    expect(suggestBehaviour("carosel", BEHAVIOUR_NAMES)).toBe("carousel");
    expect(suggestBehaviour("zzzzzzzzz", BEHAVIOUR_NAMES)).toBeNull();
  });
});

describe("definePageSpec", () => {
  it("normalizes slots, protected selectors, legacy aliases, and dynamic cardinality", () => {
    const spec = definePageSpec<{ kind: "home" | "detail" }>({
      name: "mijn-popup-like",
      isolation: "shadow-dom",
      rootClass: "mp-page",
      enabledBundles: ["core", "media", "motion"],
      customBehaviours: [{ name: "auction", childAttrs: ["auction-price"], description: "Live auction" }],
      legacyAliases: {
        behaviourPrefixes: ["mp", "m"],
        slotTags: ["mp-slot"],
        iconTags: ["mp-icon"],
      },
      slots: {
        buy: {
          attrs: z.object({ compact: z.string().optional() }),
          cardinality: (ctx) => (ctx.kind === "detail" ? { min: 1, max: 1 } : { max: 0 }),
          protected: true,
          protectedClasses: [".mp-buy", "mp-buy__button"],
          interactive: "htmx",
        },
        seller: {
          fallback: "below",
        },
      },
      links: { policy: "https-and-anchors" },
      media: { images: { validateSrc: (src) => (src.startsWith("/img/") ? { ok: true, resolvedSrc: src } : { ok: false }) } },
      fonts: { allowedFamilies: new Set(["Inter", "DM Sans"]) },
    });

    expect(spec.allBehaviourPrefixes).toEqual(["b", "mp", "m"]);
    expect(spec.allSlotTags.has("ap-slot")).toBe(true);
    expect(spec.allSlotTags.has("mp-slot")).toBe(true);
    expect(spec.allIconTags.has("mp-icon")).toBe(true);
    expect(spec.enabledBehaviours.has("auction")).toBe(true);
    expect(spec.allowedChildAttrs.has("auction-price")).toBe(true);
    expect(spec.protectedSlotNames.has("buy")).toBe(true);
    expect(spec.protectedSlotClasses.has("mp-buy")).toBe(true);
    expect(spec.protectedSlotClasses.has("mp-buy__button")).toBe(true);
    expect(resolveSlotCardinality(spec.slots.buy!, { kind: "detail" })).toEqual({ min: 1, max: 1 });
    expect(resolveSlotCardinality(spec.slots.buy!, { kind: "home" })).toEqual({ max: 0 });
    expect(isFontAllowed(spec, "inter")).toBe(true);
    expect(isFontAllowed(spec, '"DM Sans"')).toBe(true);
    expect(isFontAllowed(spec, "Comic Sans MS")).toBe(false);
  });
});
