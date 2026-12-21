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

  it("knows only the names in the catalogue", () => {
    expect(resolveBehaviourName("Carousel")).toBe("carousel");
    for (const name of ["strip", "toggle", "does-not-exist", "constructor"]) expect(resolveBehaviourName(name), name).toBeNull();
  });

  it("detects required lazy bundles and suggests typo fixes", () => {
    const used = new Set(["tabs", "carousel", "tour"]);
    expect([...detectUsedBundles(used)].sort()).toEqual(["core", "media", "showcase"]);
    expect(suggestBehaviour("carosel", BEHAVIOUR_NAMES)).toBe("carousel");
    expect(suggestBehaviour("zzzzzzzzz", BEHAVIOUR_NAMES)).toBeNull();
  });
});

describe("definePageSpec", () => {
  it("normalizes slots, protected selectors, and dynamic cardinality", () => {
    const spec = definePageSpec<{ kind: "home" | "detail" }>({
      name: "shop",
      isolation: "shadow-dom",
      rootClass: "shop-page",
      enabledBundles: ["core", "media", "motion"],
      customBehaviours: [{ name: "auction", childAttrs: ["auction-price"], description: "Live auction" }],
      slotTag: "SHOP-slot",
      slots: {
        buy: {
          attrs: z.object({ compact: z.string().optional() }),
          cardinality: (ctx) => (ctx.kind === "detail" ? { min: 1, max: 1 } : { max: 0 }),
          protected: true,
          protectedClasses: [".shop-buy", "shop-buy__button"],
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

    expect([spec.behaviourPrefix, spec.slotTag, spec.iconTag]).toEqual(["b", "shop-slot", "ap-icon"]);
    expect(spec.enabledBehaviours.has("auction")).toBe(true);
    expect(spec.allowedChildAttrs.has("auction-price")).toBe(true);
    expect(spec.protectedSlotNames.has("buy")).toBe(true);
    expect(spec.protectedSlotClasses.has("shop-buy")).toBe(true);
    expect(spec.protectedSlotClasses.has("shop-buy__button")).toBe(true);
    expect(resolveSlotCardinality(spec.slots.buy!, { kind: "detail" })).toEqual({ min: 1, max: 1 });
    expect(resolveSlotCardinality(spec.slots.buy!, { kind: "home" })).toEqual({ max: 0 });
    expect(isFontAllowed(spec, "inter")).toBe(true);
    expect(isFontAllowed(spec, '"DM Sans"')).toBe(true);
    expect(isFontAllowed(spec, "Comic Sans MS")).toBe(false);
  });
});
