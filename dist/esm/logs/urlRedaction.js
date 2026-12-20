const REDACTED = '[REDACTED]';
/** Credential and auth headers whose value is always masked (the header itself is kept). */
export const ALWAYS_MASKED_HEADERS = new Set([
    'authorization',
    'proxy-authorization',
    'cookie',
    'set-cookie',
    'x-api-key',
    'api-key',
    'x-auth-token',
    'x-access-token',
    'x-csrf-token',
    'x-xsrf-token',
    'x-session-token',
    'x-amz-security-token',
    'api-token',
    'gleap-hash',
    'gleap-grant',
    'x-file-session',
]);
/** Query and fragment parameter names whose values are always masked when not already removed by rules. */
export const DEFAULT_SENSITIVE_URL_PARAMS = new Set([
    'token',
    'access_token',
    'accesstoken',
    'id_token',
    'idtoken',
    'refresh_token',
    'refreshtoken',
    'auth_token',
    'authtoken',
    'auth',
    'authorization',
    'api_key',
    'apikey',
    'x-api-key',
    'api-key',
    'api_token',
    'apitoken',
    'client_secret',
    'clientsecret',
    'secret',
    'password',
    'passwd',
    'pwd',
    'pass',
    'session',
    'session_id',
    'sessionid',
    'sid',
    'jwt',
    'bearer',
    'signature',
    'sig',
    'x-amz-signature',
    'x-amz-security-token',
    'x-amz-credential',
    'x-goog-signature',
    'x-goog-credential',
    'gleap_hash',
    'gleaphash',
    'gleap_grant',
    'gleapgrant',
    'gleapfile',
    'user_hash',
    'userhash',
    'private_key',
    'access_key',
    'secret_key',
    'csrf_token',
    'xsrf_token',
]);
const SCHEME_AUTHORITY_PREFIX = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;
/** Decodes an urlencoded parameter name, falling back to the raw name on malformed percent-encoding. */
export function decodeParamName(rawName) {
    try {
        return decodeURIComponent(rawName.replace(/\+/g, ' '));
    }
    catch (e) {
        // Malformed percent-encoding: keep raw parameter name for matching.
        return rawName;
    }
}
/** Strips userinfo (user:pass@) from the authority section of a URL without touching @ in path/query/fragment. */
export function stripUrlUserinfo(url) {
    const match = SCHEME_AUTHORITY_PREFIX.exec(url);
    if (!match) {
        return url;
    }
    const authorityStart = match[0].length;
    const delimMatch = /[/?#]/.exec(url.slice(authorityStart));
    const authorityEnd = delimMatch ? authorityStart + delimMatch.index : url.length;
    const authority = url.slice(authorityStart, authorityEnd);
    const atIndex = authority.lastIndexOf('@');
    if (atIndex < 0) {
        return url;
    }
    return url.slice(0, authorityStart) + authority.slice(atIndex + 1) + url.slice(authorityEnd);
}
function isDefaultSensitiveParam(name) {
    const lower = name.toLowerCase();
    if (DEFAULT_SENSITIVE_URL_PARAMS.has(lower)) {
        return true;
    }
    if (lower.indexOf('[') < 0) {
        return false;
    }
    const segments = lower
        .replace(/\]/g, '')
        .split('[')
        .filter((segment) => segment.length > 0);
    for (const segment of segments) {
        if (DEFAULT_SENSITIVE_URL_PARAMS.has(segment)) {
            return true;
        }
    }
    return false;
}
function redactParamList(params, matchesProp) {
    const parts = params.split('&');
    const kept = [];
    let changed = false;
    for (const part of parts) {
        const equalsIndex = part.indexOf('=');
        const rawName = equalsIndex > -1 ? part.slice(0, equalsIndex) : part;
        if (!rawName) {
            kept.push(part);
            continue;
        }
        const decoded = decodeParamName(rawName);
        if (matchesProp(decoded)) {
            changed = true;
            continue;
        }
        if (equalsIndex > -1 && isDefaultSensitiveParam(decoded)) {
            kept.push(`${rawName}=${REDACTED}`);
            changed = true;
            continue;
        }
        kept.push(part);
    }
    return changed ? kept.join('&') : null;
}
function redactFragment(hash, matchesProp) {
    if (!hash || hash.length <= 1) {
        return null;
    }
    const body = hash.slice(1);
    const queryIndex = body.indexOf('?');
    if (queryIndex > -1) {
        const filtered = redactParamList(body.slice(queryIndex + 1), matchesProp);
        if (filtered === null) {
            return null;
        }
        return '#' + body.slice(0, queryIndex) + (filtered ? `?${filtered}` : '');
    }
    if (body.indexOf('=') < 0) {
        return null;
    }
    const filtered = redactParamList(body, matchesProp);
    if (filtered === null) {
        return null;
    }
    return filtered ? `#${filtered}` : '';
}
/**
 * Strips URL userinfo, removes query/fragment parameters matching configured props, and masks
 * default sensitive query/fragment parameters. Returns the URL untouched when nothing matched.
 */
export function redactUrlWithRules(url, matchesProp) {
    const sanitized = stripUrlUserinfo(url);
    const hashIndex = sanitized.indexOf('#');
    const main = hashIndex > -1 ? sanitized.slice(0, hashIndex) : sanitized;
    const hash = hashIndex > -1 ? sanitized.slice(hashIndex) : '';
    let nextMain = main;
    let changed = sanitized !== url;
    const queryIndex = main.indexOf('?');
    if (queryIndex > -1) {
        const filteredQuery = redactParamList(main.slice(queryIndex + 1), matchesProp);
        if (filteredQuery !== null) {
            nextMain = main.slice(0, queryIndex) + (filteredQuery ? `?${filteredQuery}` : '');
            changed = true;
        }
    }
    let nextHash = hash;
    const filteredHash = redactFragment(hash, matchesProp);
    if (filteredHash !== null) {
        nextHash = filteredHash;
        changed = true;
    }
    return changed ? nextMain + nextHash : url;
}
//# sourceMappingURL=urlRedaction.js.map