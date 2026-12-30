import { type BehaviourBundle } from "../behaviours/manifest.js";
import { type PageSpec } from "../spec/index.js";
import { type DesignToolNames } from "./names.js";
export interface DesignGuideIconSet {
    prefix: string;
    name?: string;
    license?: string;
    style?: string;
}
export interface DesignGuideOptions<TContext = Record<string, unknown>> {
    /** Page context used to resolve dynamic slot cardinality; without it dynamic slots say "depends on the page". */
    context?: TContext;
    /** Guide title (defaults to `<spec.name> design guide`). */
    title?: string;
    /** One-paragraph introduction: what the page is and where it appears. */
    intro?: string;
    /** Tool names quoted in the workflow (must match `createDesignMcpTools`). */
    toolNames?: Partial<DesignToolNames>;
    /** Tool name prefix, as passed to `createDesignMcpTools`. */
    toolPrefix?: string;
    /** Name of the target argument (default `target`). */
    targetField?: string;
    /** Host content rules (e.g. "At most 3 offers", "No contact details"). */
    rules?: readonly string[];
    /** Host notes describing what surrounds the page (outer chrome). */
    chrome?: string;
    /** How media ids/URLs work on this host (images are validated by the host's `validateSrc`). */
    mediaNotes?: {
        images?: string;
        audio?: string;
        video?: string;
        sceneFiles?: string;
    };
    /** Font catalogue to list when the spec uses a resolver instead of a fixed family set. */
    fontFamilies?: readonly string[];
    /** Icon sets to list (prefix, name, license). Defaults to `spec.icons.allowedSets`. */
    iconSets?: readonly DesignGuideIconSet[];
    /** Documented host CSS variables (e.g. `--shop-accent`). */
    cssVariables?: Readonly<Record<string, string>>;
    /** Documented host style hooks for behaviour controls (e.g. `.ap-b-prev`). */
    behaviourStyleHooks?: readonly string[];
    /** A short, valid example page. */
    example?: {
        html: string;
        css?: string;
        fonts?: readonly string[];
    };
    /** Replace the generated workflow (for hosts whose tools differ from `createDesignMcpTools`). */
    workflow?: readonly string[];
    /** What the host's tools can do besides (filled in by `createDesignMcpTools`). */
    can?: {
        listPages?: boolean;
        listImages?: boolean;
        goBack?: boolean;
    };
    /** Document the surgical edits workflow (default true; set false when the host's tools take no edits). */
    includeEdits?: boolean;
    /** Set false when the host saves pages without `checkPage()`, so with `sanitizeHtml()` and `sanitizeCss()` alone. What only that check finds is advice then, and not a promise. */
    checkPage?: boolean;
    /** Extra host-specific sections merged into the JSON guide. */
    extra?: Readonly<Record<string, unknown>>;
}
export interface GuideSlot {
    name: string;
    syntax: string;
    required: boolean;
    cardinality: {
        min: number;
        max: number | null;
    } | "depends on the page";
    protected: boolean;
    fallback?: "above" | "below";
    interactive?: "form" | "htmx";
    description?: string;
    styleHooks?: readonly string[];
    attributes?: Record<string, unknown>;
    notes: string[];
}
export interface GuideBehaviour {
    attribute: string;
    name: string;
    description: string;
    childAttributes: string[];
    /** What its value may say: a word, a setting that takes a value (`"ms:"`), or under `""` a value without a name. Empty: no options. */
    options?: Readonly<Record<string, string>>;
    /** How many characters a label among those may have, by attribute. */
    labels?: Record<string, number>;
    /** Attributes the behaviour writes itself while it runs: for CSS selectors, not for the HTML. */
    stateAttributes?: string[];
}
export interface GuideScenes {
    syntax: string;
    three: string;
    max: number;
    maxCodeChars: number;
    maxFiles: number;
    attributes: Record<string, string>;
    code: string[];
    page: Record<string, string>;
    fromThePage: string[];
    limits: string[];
    files?: string;
    /** Addon modules by folder: import them as three/addons/<folder>/<name>.js. */
    addons: Record<string, string>;
    example: string;
}
export interface DesignGuide {
    version: 1;
    title: string;
    name: string;
    isolation: PageSpec["isolation"];
    intro?: string;
    chrome?: string;
    workflow: string[];
    rules: readonly string[];
    html: {
        maxBytes: number;
        maxElements: number;
        maxDepth: number;
        maxTextChars: number;
        maxAttributeLength: number;
        maxPathLength: number;
        elements: readonly string[];
        svgElements: readonly string[];
        /** Attributes on every element, on some elements, and on SVG; also aria-* and the behaviours' own. */
        attributes: {
            global: readonly string[];
            byElement: Readonly<Record<string, readonly string[]>>;
            svg: readonly string[];
        };
        notes: string[];
    };
    /** Who wrote the text (AI Content Disclosure for HTML). */
    disclosure: {
        attribute: "ai-disclosure";
        values: readonly string[];
        notes: string[];
    };
    css: {
        maxBytes: number;
        maxRules: number;
        maxDeclarations: number;
        zIndexLimit: number;
        containerQueries: boolean;
        inlineStyles: boolean;
        scope: string;
        allowed: string[];
        refused: string[];
        /** Every property a rule may set; `margin-*` stands for all that start with it. Custom properties (--name) too. */
        properties: readonly string[];
        functions: readonly string[];
        limits: string[];
        variables?: Readonly<Record<string, string>>;
    };
    slots: GuideSlot[];
    links: {
        policy: PageSpec["links"]["policy"];
        description: string;
        maxExternal?: number;
        relativePaths: boolean;
        allowedDomains?: readonly string[];
        requiredAnchors: {
            href: string;
            min: number;
        }[];
    };
    behaviours: {
        prefix: string;
        syntax: string;
        note: string;
        bundles: Partial<Record<BehaviourBundle, GuideBehaviour[]>>;
        custom: GuideBehaviour[];
        styleHooks?: readonly string[];
    };
    media: {
        images: {
            max?: number;
            notes?: string;
        };
        audio: {
            allowed: boolean;
            max?: number;
            notes?: string;
        };
        video: {
            uploaded: boolean;
            maxUploaded?: number;
            youtube: boolean;
            vimeo: boolean;
            maxEmbeds?: number; /** How a `<video>` plays. */
            playback?: string;
            notes?: string;
        };
    };
    fonts: {
        max: number;
        families?: string[];
        notes: string;
    };
    icons: {
        syntax: string;
        max: number;
        sets?: readonly DesignGuideIconSet[];
        notes: string;
    };
    /** 3D scenes with three.js, when the page may have them. */
    scenes?: GuideScenes;
    edits?: {
        description: string;
        maxEditsPerField: number;
        example: Record<string, unknown>;
    };
    example?: {
        html: string;
        css?: string;
        fonts?: readonly string[];
    };
    [extra: string]: unknown;
}
/** Build the authoritative design guide for a spec. Pure and deterministic for a given spec + options. */
export declare function buildDesignGuide<TContext = Record<string, unknown>>(spec: PageSpec<TContext>, options?: DesignGuideOptions<TContext>): DesignGuide;
/** Render a design guide as compact Markdown (for MCP resources, llms.txt or text-only clients). */
export declare function designGuideToMarkdown(guide: DesignGuide): string;
//# sourceMappingURL=guide.d.ts.map