const FORBIDDEN_HEADER_KEYS = new Set(['__proto__']);
const IDENTITY_ENCODING = 'identity';
/** Own-property check safe on arbitrary objects. */
export function hasOwn(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
}
/** Appends a lowercased header entry, joining repeated names with ", ". */
export function addHeader(headers, entry) {
    const key = entry.name.trim().toLowerCase();
    if (!key || FORBIDDEN_HEADER_KEYS.has(key)) {
        return;
    }
    headers[key] = hasOwn(headers, key) ? `${headers[key]}, ${entry.value}` : entry.value;
}
/** Headers | [name, value][] | record -> { lowercased name: value }, repeated names joined with ", ". */
export function normalizeHeaders(headers) {
    const result = {};
    if (!headers) {
        return result;
    }
    try {
        if (typeof Headers !== 'undefined' && headers instanceof Headers) {
            headers.forEach((value, name) => addHeader(result, { name, value }));
            return result;
        }
        if (Array.isArray(headers)) {
            for (const pair of headers) {
                if (pair && pair.length >= 2) {
                    addHeader(result, { name: String(pair[0]), value: String(pair[1]) });
                }
            }
            return result;
        }
        if (typeof headers === 'object') {
            const record = headers;
            for (const name of Object.keys(record)) {
                const value = record[name];
                if (value !== undefined && value !== null) {
                    addHeader(result, { name, value: String(value) });
                }
            }
        }
    }
    catch (e) {
        // Ignore malformed header iterables.
    }
    return result;
}
/** Parses an XHR getAllResponseHeaders() block into a lowercased HeaderMap. */
export function parseRawHeaders(raw) {
    const result = {};
    if (typeof raw !== 'string') {
        return result;
    }
    for (const line of raw.split(/\r?\n/)) {
        const index = line.indexOf(':');
        if (index > 0) {
            addHeader(result, { name: line.slice(0, index), value: line.slice(index + 1).trim() });
        }
    }
    return result;
}
/** content-length when it describes the decoded body (no content-encoding), else null. */
export function identityContentLength(headers) {
    const encoding = (headers['content-encoding'] || '').trim().toLowerCase();
    if (encoding && encoding !== IDENTITY_ENCODING) {
        return null;
    }
    const length = parseInt(headers['content-length'] || '', 10);
    return isFinite(length) && length >= 0 ? length : null;
}
//# sourceMappingURL=networkHeaders.js.map