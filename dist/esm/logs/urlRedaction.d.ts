/** Credential and auth headers whose value is always masked (the header itself is kept). */
export declare const ALWAYS_MASKED_HEADERS: ReadonlySet<string>;
declare const PARAM_ACTION: {
    readonly keep: "keep";
    readonly drop: "drop";
    readonly mask: "mask";
};
export declare type ParamAction = (typeof PARAM_ACTION)[keyof typeof PARAM_ACTION];
/** Decodes an urlencoded parameter name, falling back to the raw name on malformed percent-encoding. */
export declare function decodeParamName(rawName: string): string;
/** Replaces the userinfo (user:pass@) of a URL with "***@"; an @ in path, query or fragment stays. */
export declare function maskUrlUserinfo(url: string): string;
/**
 * Applies an action to each parameter of an urlencoded list (query, fragment or form body). Kept and masked
 * parameters keep their encoding, and an empty value stays empty. Returns null when nothing changed.
 */
export declare function filterParamList(params: string, actionFor: (name: string) => ParamAction): string | null;
/**
 * Masks the userinfo, removes the query and fragment parameters that matchesProp names and masks the secret
 * ones. Returns the URL untouched when nothing matched.
 */
export declare function redactUrlParams(url: string, matchesProp: (name: string) => boolean): string;
export {};
