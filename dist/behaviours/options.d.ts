import { type BehaviourContract, type BehaviourName } from "./manifest.js";
export interface BehaviourOptions extends Pick<BehaviourContract, "options" | "holds"> {
    /** What a value without a name (`""` in `options`) looks like, when only that works. */
    readonly plain?: RegExp;
    /** The runtime takes the whole value as one option, as it is written. */
    readonly whole?: true;
}
export declare const BUILT_IN_OPTIONS: Readonly<Record<BehaviourName, Omit<BehaviourOptions, "holds">>>;
/** The parts of a behaviour's value that it does nothing with, by name (`"speed:"`, `"slide-up"`). `value` is as the page wrote it. */
export declare function unknownOptions({ options, holds, plain, whole }: BehaviourOptions, value: string): string[];
/** The option an unknown one was meant to be: one of its own words (`slide-up`), or the closest name. */
export declare function suggestOption(unknown: string, options: Iterable<string>): string | null;
//# sourceMappingURL=options.d.ts.map