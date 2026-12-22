const REDACTED = '[REDACTED]';

/** Credential and auth headers whose value is always masked (the header itself is kept). */
export const ALWAYS_MASKED_HEADERS: ReadonlySet<string> = new Set([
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

/** Query and fragment parameters whose value is always masked (the same list in every Gleap SDK). */
const SECRET_URL_PARAMS: ReadonlySet<string> = new Set([
  'token',
  'access_token',
  'id_token',
  'refresh_token',
  'api_key',
  'apikey',
  'password',
  'secret',
  'jwt',
  'x-amz-security-token',
  'x-amz-signature',
  'sig',
]);

const PARAM_ACTION = { keep: 'keep', drop: 'drop', mask: 'mask' } as const;

export type ParamAction = (typeof PARAM_ACTION)[keyof typeof PARAM_ACTION];

const AUTHORITY = /^([a-zA-Z][a-zA-Z0-9+.-]*:\/\/)([^/?#]*)/;

/** Decodes an urlencoded parameter name, falling back to the raw name on malformed percent-encoding. */
export function decodeParamName(rawName: string): string {
  try {
    return decodeURIComponent(rawName.replace(/\+/g, ' '));
  } catch (e) {
    // Malformed percent-encoding: match the raw name.
    return rawName;
  }
}

/** Replaces the userinfo (user:pass@) of a URL with "***@"; an @ in path, query or fragment stays. */
export function maskUrlUserinfo(url: string): string {
  const match = AUTHORITY.exec(url);
  if (!match) {
    return url;
  }
  const at = match[2].lastIndexOf('@');
  if (at < 0) {
    return url;
  }
  return `${match[1]}***@${match[2].slice(at + 1)}${url.slice(match[0].length)}`;
}

/** Whether a parameter's value is always masked: its name, or the last part of a bracketed name. */
function isSecretUrlParam(name: string): boolean {
  const lower = name.toLowerCase();
  const open = lower.lastIndexOf('[');
  const last = open > -1 ? lower.slice(open + 1).replace(/\]+$/, '') : lower;
  return SECRET_URL_PARAMS.has(last);
}

/**
 * Applies an action to each parameter of an urlencoded list (query, fragment or form body). Kept and masked
 * parameters keep their encoding, and an empty value stays empty. Returns null when nothing changed.
 */
export function filterParamList(params: string, actionFor: (name: string) => ParamAction): string | null {
  const kept: string[] = [];
  let changed = false;
  for (const part of params.split('&')) {
    const equalsIndex = part.indexOf('=');
    const rawName = equalsIndex > -1 ? part.slice(0, equalsIndex) : part;
    const action = rawName ? actionFor(decodeParamName(rawName)) : PARAM_ACTION.keep;
    if (action === PARAM_ACTION.drop) {
      changed = true;
    } else if (action === PARAM_ACTION.mask && equalsIndex > -1 && equalsIndex < part.length - 1) {
      kept.push(`${rawName}=${REDACTED}`);
      changed = true;
    } else {
      kept.push(part);
    }
  }
  return changed ? kept.join('&') : null;
}

function filterFragment(hash: string, actionFor: (name: string) => ParamAction): string | null {
  const body = hash.slice(1);
  // A hash route keeps its parameters after "?" (#/route?token=...); an OAuth callback has them directly.
  const queryIndex = body.indexOf('?');
  if (queryIndex < 0 && body.indexOf('=') < 0) {
    return null;
  }
  if (queryIndex < 0) {
    const filtered = filterParamList(body, actionFor);
    return filtered === null ? null : filtered ? `#${filtered}` : '';
  }
  const filtered = filterParamList(body.slice(queryIndex + 1), actionFor);
  return filtered === null ? null : `#${body.slice(0, queryIndex)}${filtered ? `?${filtered}` : ''}`;
}

/**
 * Masks the userinfo, removes the query and fragment parameters that matchesProp names and masks the secret
 * ones. Returns the URL untouched when nothing matched.
 */
export function redactUrlParams(url: string, matchesProp: (name: string) => boolean): string {
  const actionFor = (name: string): ParamAction =>
    matchesProp(name) ? PARAM_ACTION.drop : isSecretUrlParam(name) ? PARAM_ACTION.mask : PARAM_ACTION.keep;
  const masked = maskUrlUserinfo(url);
  const hashIndex = masked.indexOf('#');
  let main = hashIndex > -1 ? masked.slice(0, hashIndex) : masked;
  let hash = hashIndex > -1 ? masked.slice(hashIndex) : '';
  const queryIndex = main.indexOf('?');
  if (queryIndex > -1) {
    const query = filterParamList(main.slice(queryIndex + 1), actionFor);
    if (query !== null) {
      main = main.slice(0, queryIndex) + (query ? `?${query}` : '');
    }
  }
  const fragment = hash ? filterFragment(hash, actionFor) : null;
  if (fragment !== null) {
    hash = fragment;
  }
  return main + hash;
}
