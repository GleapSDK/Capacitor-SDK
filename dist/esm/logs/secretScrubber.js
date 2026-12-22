// The console scrubber every Gleap SDK shares: portable regular expressions (no lookbehind) that run in
// linear time, so a hostile log line cannot stall the app.
const REDACTED = '[REDACTED]';
const SECRET_KEYS = 'api[_-]?key|api[_-]?token|access[_-]?token|id[_-]?token|refresh[_-]?token|auth[_-]?token|session[_-]?token|csrf[_-]?token|xsrf[_-]?token|security[_-]?token|client[_-]?secret|private[_-]?key|gleap-hash|gleap-grant|x-file-session|passwd|password|secret';
const URL_PARAMS = 'token|access_token|id_token|refresh_token|api_key|apikey|password|secret|jwt|x-amz-security-token|x-amz-signature|sig';
// "key": / key= / \"key\": and never a value that is only a literal (password: undefined is a useful hint).
// Swift prints an optional as Optional("..."): the wrapper stays, the value in its quotes is masked.
const SEPARATOR = String.raw `(\\?["']?\s*[:=]\s*(?:Optional\((?=\\?["']))?)(?!\\?["']?(?:undefined|null|true|false|nil|none|nan)\b)`;
const QUOTED = String.raw `"(?:\\.|[^"\\\r\n])*"?|'(?:\\.|[^'\\\r\n])*'?|\\"[^"\\\r\n]*(?:\\")?`;
const BARE = String.raw `[^\s"'&,;}\])\[{\\]+`;
// "token" alone also names parser tokens and counts, and "Failed to get token: IOException" is no credential:
// its value is masked from 6 characters with a digit, in quotes also from 16 characters without one. An
// address stays readable.
const TOKEN_CHAR = '[A-Za-z0-9._~+/=:|%-]';
const LOOKS_LIKE_TOKEN = String.raw `(?!\\?["']?https?://)(?=\\?["']${TOKEN_CHAR}{16}|\\?["']?(?=${TOKEN_CHAR}{6})${TOKEN_CHAR}{0,63}[0-9])`;
const PEM = /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g;
const USERINFO = /(:\/\/)[^\s/?#@"'\\]+@/g;
const URL_PARAM = new RegExp(`([?&#](?:${URL_PARAMS})=)[^&#\\s"'<>\\\\]+`, 'gi');
const HEADER = new RegExp(`(authorization|cookie)${SEPARATOR}(${QUOTED}|\\[[^\\]\\r\\n]*\\]?|[^\\r\\n"'}\\]\\[\\\\]+)`, 'gi');
const KEY_VALUE = new RegExp(`(${SECRET_KEYS})${SEPARATOR}(${QUOTED}|${BARE})`, 'gi');
const TOKEN = new RegExp(`((?:^|[^A-Za-z0-9_-])token)${SEPARATOR}${LOOKS_LIKE_TOKEN}(${QUOTED}|${BARE})`, 'gi');
const JWT = /(^|[^A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{4,}\.eyJ[A-Za-z0-9_-]{4,}(?:\.[A-Za-z0-9_-]*)?/g;
const SCHEME = /\b(Bearer|bearer|BEARER|Basic|basic|BASIC)(\s+)(?=[A-Za-z.+/~-]*(?:[0-9_=]|[a-z][A-Z]))[A-Za-z0-9._~+/=-]{8,}/g;
// quality-allow params: String.replace calls it with the match and its groups.
const mask = (_match, key, separator, value) => {
    const quote = value.startsWith('\\"') ? '\\"' : /^["']/.test(value) ? value[0] : '';
    return key + separator + quote + REDACTED + quote;
};
/** Masks credentials (auth headers, cookies, secret keys, URL tokens, JWTs, private keys) in a console line. */
export function scrubLogText(text) {
    if (typeof text !== 'string' || text.length === 0) {
        return text;
    }
    return text
        .replace(PEM, REDACTED)
        .replace(USERINFO, '$1***@')
        .replace(URL_PARAM, `$1${REDACTED}`)
        .replace(HEADER, mask)
        .replace(KEY_VALUE, mask)
        .replace(TOKEN, mask)
        .replace(JWT, `$1${REDACTED}`)
        .replace(SCHEME, `$1$2${REDACTED}`);
}
//# sourceMappingURL=secretScrubber.js.map