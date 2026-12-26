import { z } from "zod";
import { type Action } from "./action.js";
/** Whose page it is: nobody's yet, an account's, or the site's own. */
export type PageState = "unclaimed" | "claimed" | "house";
/** `waiting` until its day or a look, `off` by its owner, `taken_down` by the site. */
export type PageOnline = "waiting" | "live" | "off" | "taken_down";
/** `design` is the page an agent made. `whole` is that, and the listing, game or shop it is about. */
export type PagePart = "design" | "whole";
export interface SitePage {
    readonly id: string;
    /** What people call it: the end of its address. */
    readonly address: string;
    readonly url: string;
    readonly title: string;
    readonly state: PageState;
    readonly online: PageOnline;
    /** Whether a page made by an agent is live on it now. A page can be live without one: on the site's default page, when a person chose that. */
    readonly design: boolean;
    /** Changes whenever the page does, so a yes doesn't outlive it. */
    readonly version: string | number;
    /** The public name of its owner. Never an email address. */
    readonly owner?: string | undefined;
}
export interface SiteReport {
    readonly id: string;
    readonly page: string;
    readonly open: boolean;
    /** What visitors said, and what else helps to decide. No name or address of who reported. */
    readonly [more: string]: unknown;
}
export interface SitePerson {
    /** For `about`, and to block or hand over to. */
    readonly id: string;
    /** What the admin may see: a public name, or what they typed themselves. */
    readonly name: string;
    readonly blocked: boolean;
}
/** What a site has to be able to do. It refuses with a `Refusal`, and tells the owner itself, by its own mail. */
export interface PageSite<New, Facts extends object> {
    /** What a page is about, in one word: "game", "listing", "shop". */
    readonly thing: string;
    /** The published rules a page can be taken down or refused for: a short id, and the words its owner reads. */
    readonly rules: Readonly<Record<string, string>>;
    /** Why, for the audit log. Ids only, never what people wrote. */
    readonly log: (did: string, reason: string, ids: Record<string, unknown>, pageId: string | null) => Promise<void>;
    readonly readLog: (page: SitePage | null) => Promise<unknown[]>;
    readonly find: (search: {
        words?: string | undefined;
        state?: PageState | undefined;
        online?: PageOnline | undefined;
        owner?: string | undefined;
        limit: number;
    }) => Promise<SitePage[]>;
    /** By its id, its address, or the id of what it is about. */
    readonly get: (key: string) => Promise<SitePage | null>;
    /** All its text, links, pictures, versions, reports and history. */
    readonly read: (page: SitePage) => Promise<Record<string, unknown>>;
    readonly newPage: z.ZodType<New>;
    /** Refuses what is there already, was removed by its owner, or breaks a rule. Gives it back as it will be added, and what the person reads before they say yes. */
    readonly checkNew: (page: New, house: boolean) => Promise<{
        page: New;
        same: string;
        shown: string;
    }>;
    /** Without a design it stays offline: `online` is `waiting`, and visitors get nothing at its address. */
    readonly add: (page: New, house: boolean) => Promise<SitePage>;
    readonly facts: z.ZodType<Facts>;
    /** The question when this edit needs a yes, such as another address its link leads to. */
    readonly askEdit: (page: SitePage, facts: Facts) => string | null;
    readonly edit: (page: SitePage, facts: Facts) => Promise<void>;
    /** The private link and the message that goes with it. `replace` makes the old one stop working. */
    readonly claimLink: (page: SitePage, replace: boolean) => Promise<{
        link: string;
        message: string;
        sendTo?: string | undefined;
    }>;
    readonly makeHouse: (page: SitePage) => Promise<void>;
    /** A claimed page: asks its owner, on the site. Nothing changes until they say yes. */
    readonly askOwnerForHouse: (page: SitePage, reason: string) => Promise<void>;
    readonly endHouse: (page: SitePage) => Promise<void>;
    readonly takeDown: (page: SitePage, part: PagePart, rule: string, note: string | undefined) => Promise<void>;
    /** Exactly what was there. Refused while its owner is blocked. */
    readonly putBack: (page: SitePage) => Promise<PagePart>;
    readonly remove: (page: SitePage, part: PagePart) => Promise<void>;
    readonly merge: (from: SitePage, into: SitePage) => Promise<void>;
    /** Refuses what can't be merged, before anybody is asked. */
    readonly checkMerge: (from: SitePage, into: SitePage) => Promise<void>;
    /** By a public name, or the whole email address. An address without an account can be blocked too. */
    readonly person: (who: string) => Promise<SitePerson | null>;
    readonly transfer: (page: SitePage, to: SitePerson) => Promise<void>;
    readonly block: (who: SitePerson, rule: string) => Promise<void>;
    readonly unblock: (who: SitePerson) => Promise<void>;
    readonly reports: (search: {
        open: boolean;
        page: SitePage | null;
        limit: number;
    }) => Promise<SiteReport[]>;
    readonly report: (id: string) => Promise<SiteReport | null>;
    /** `ask_fix` tells the owner what to change; the page stays as it is. */
    readonly closeReport: (report: SiteReport, decision: "can_stay" | "ask_fix", note: string | undefined) => Promise<void>;
    readonly reopenReport: (report: SiteReport) => Promise<void>;
    /** Only for a site that holds pages back for a look. */
    readonly look?: {
        readonly waiting: () => Promise<Record<string, unknown>[]>;
        /** What waits on this page, as the person has to see it. Null when nothing does. */
        readonly of: (page: SitePage) => Promise<{
            shown: string;
            version: string | number;
        } | null>;
        readonly approve: (page: SitePage) => Promise<void>;
        readonly refuse: (page: SitePage, rule: string, note: string | undefined) => Promise<void>;
    };
}
/** The least each action may ask (R32). */
export declare const PAGE_ACTIONS: {
    readonly find_pages: "read";
    readonly read_page: "read";
    readonly read_reports: "read";
    readonly close_report: "change";
    readonly reopen_report: "change";
    readonly add_page: "risky";
    readonly get_claim_link: "change";
    readonly add_house_page: "risky";
    readonly make_house_page: "risky";
    readonly end_house_page: "risky";
    readonly edit_page: "change";
    readonly transfer_page: "risky";
    readonly merge_pages: "risky";
    readonly take_down_page: "change";
    readonly put_back_page: "change";
    readonly delete_page: "risky";
    readonly block_owner: "risky";
    readonly unblock_owner: "risky";
    readonly read_log: "read";
};
declare const STRENGTH: {
    readonly read: 0;
    readonly change: 1;
    readonly risky: 2;
};
/** What an app's list of actions misses of R32. For the app's own tests: it should be empty. */
export declare function missingPageActions(actions: readonly {
    readonly name: string;
    readonly kind: keyof typeof STRENGTH;
}[], holdsPages: boolean): string[];
export declare function pageActions<New, Facts extends object>(site: PageSite<New, Facts>): Action[];
export {};
//# sourceMappingURL=pages.d.ts.map