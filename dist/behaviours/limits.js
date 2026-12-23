// Shared DoS limits for pagebyagent behaviours (zero imports so lazy bundles stay tiny).
export const LIMITS = Object.freeze({
    carouselMaxSlides: 40,
    tabsMaxPanels: 24,
    marqueeMaxNodes: 100,
    marqueeMinMs: 2000,
    typewriterMinMs: 20,
    typewriterMaxChars: 240,
    estimateMaxOptions: 20,
    estimateMaxPrice: 1_000_000,
    expandMaxLines: 20,
    expandMaxItems: 20,
    hotspotsMaxPins: 12,
    filterMaxTags: 20,
    filterMaxItems: 60,
    weatherMaxParticles: 36,
    tourMaxScenes: 24,
});
//# sourceMappingURL=limits.js.map