const REDACTED = '[REDACTED]';
// 3-part JWT (header.payload.signature, where header and payload are base64url-encoded JSON starting with "eyJ").
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]{4,}\.eyJ[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]*/g;
// Bearer tokens (OAuth / API tokens).
const BEARER_PATTERN = /\b(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi;
// Quoted JSON / JS object entries for Authorization / Cookie headers.
const DOUBLE_QUOTED_HEADER_PATTERN = /"((?:proxy-)?authorization|(?:set-)?cookie)"(\s*:\s*)"(?:[^"\\\r\n]|\\.)*"/gi;
const SINGLE_QUOTED_HEADER_PATTERN = /'((?:proxy-)?authorization|(?:set-)?cookie)'(\s*:\s*)'(?:[^'\\\r\n]|\\.)*'/gi;
// Unquoted header lines or inline key: value pairs for Authorization / Cookie.
const UNQUOTED_HEADER_PATTERN = /\b((?:proxy-)?authorization|(?:set-)?cookie)(\s*:\s*)(?:"(?:[^"\\\r\n]|\\.)*"|'(?:[^'\\\r\n]|\\.)*'|[^\r\n,}]+)/gi;
// Quoted JSON / JS object entries for common inline credential keys.
const DOUBLE_QUOTED_SECRET_PATTERN = /"(api[-_]?key|pass(?:word|wd)|pwd|(?:access|refresh|id)[-_]?token|client[-_]?secret)"(\s*[:=]\s*)"(?:[^"\\\r\n]|\\.)*"/gi;
const SINGLE_QUOTED_SECRET_PATTERN = /'(api[-_]?key|pass(?:word|wd)|pwd|(?:access|refresh|id)[-_]?token|client[-_]?secret)'(\s*[:=]\s*)'(?:[^'\\\r\n]|\\.)*'/gi;
// Unquoted key=value or key: value credentials (e.g. api_key=..., password=...).
const UNQUOTED_SECRET_PATTERN = /\b(api[-_]?key|pass(?:word|wd)|pwd|(?:access|refresh|id)[-_]?token|client[-_]?secret)(\s*[:=]\s*)(?:"(?:[^"\\\r\n]|\\.)*"|'(?:[^'\\\r\n]|\\.)*'|[^\s&;,}\r\n"']+)/gi;
/** Scrubs common credentials (JWTs, Bearer tokens, auth headers, api_key/password assignments) from console text. */
export function scrubSecrets(text) {
    if (!text) {
        return text;
    }
    return text
        .replace(JWT_PATTERN, REDACTED)
        .replace(BEARER_PATTERN, `$1${REDACTED}`)
        .replace(DOUBLE_QUOTED_HEADER_PATTERN, `"$1"$2"${REDACTED}"`)
        .replace(SINGLE_QUOTED_HEADER_PATTERN, `'$1'$2'${REDACTED}'`)
        .replace(UNQUOTED_HEADER_PATTERN, `$1$2${REDACTED}`)
        .replace(DOUBLE_QUOTED_SECRET_PATTERN, `"$1"$2"${REDACTED}"`)
        .replace(SINGLE_QUOTED_SECRET_PATTERN, `'$1'$2'${REDACTED}'`)
        .replace(UNQUOTED_SECRET_PATTERN, `$1$2${REDACTED}`);
}
//# sourceMappingURL=secretScrubber.js.map