/** Credential and auth headers whose value is always masked (the header itself is kept). */
export declare const ALWAYS_MASKED_HEADERS: ReadonlySet<string>;
/** Query and fragment parameter names whose values are always masked when not already removed by rules. */
export declare const DEFAULT_SENSITIVE_URL_PARAMS: ReadonlySet<string>;
/** Decodes an urlencoded parameter name, falling back to the raw name on malformed percent-encoding. */
export declare function decodeParamName(rawName: string): string;
/** Strips userinfo (user:pass@) from the authority section of a URL without touching @ in path/query/fragment. */
export declare function stripUrlUserinfo(url: string): string;
/**
 * Strips URL userinfo, removes query/fragment parameters matching configured props, and masks
 * default sensitive query/fragment parameters. Returns the URL untouched when nothing matched.
 */
export declare function redactUrlWithRules(url: string, matchesProp: (name: string) => boolean): string;
