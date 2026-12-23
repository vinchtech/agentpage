import { type AdminApp } from "./contract.js";
export interface CheckOptions {
    /**
     * A working input per risky action, against test data. Each has to come back as a question. An
     * action without one is reported, so nobody forgets to ask.
     */
    readonly risky: Readonly<Record<string, Record<string, unknown>>>;
}
export declare function checkAdmin(app: AdminApp, options: CheckOptions): Promise<string[]>;
//# sourceMappingURL=check.d.ts.map