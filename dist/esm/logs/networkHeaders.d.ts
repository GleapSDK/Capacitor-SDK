export declare type HeaderMap = {
    [name: string]: string;
};
/** Own-property check safe on arbitrary objects. */
export declare function hasOwn(object: object, key: string): boolean;
/** Appends a lowercased header entry, joining repeated names with ", ". */
export declare function addHeader(headers: HeaderMap, entry: {
    name: string;
    value: string;
}): void;
/** Headers | [name, value][] | record -> { lowercased name: value }, repeated names joined with ", ". */
export declare function normalizeHeaders(headers: unknown): HeaderMap;
/** Parses an XHR getAllResponseHeaders() block into a lowercased HeaderMap. */
export declare function parseRawHeaders(raw: string): HeaderMap;
/** content-length when it describes the decoded body (no content-encoding), else null. */
export declare function identityContentLength(headers: HeaderMap): number | null;
