import { describe, expect, it } from '@jest/globals';

import type { GleapNetworkLogEntry } from '../definitions';

import {
  BODY_NOT_CAPTURED,
  REDACTED_VALUE,
  createRedactionRules,
  isBlacklistedUrl,
  redactFormBody,
  redactHeaders,
  redactJsonBody,
  redactNetworkLogs,
  redactUrl,
  stripNetworkLogEntry,
} from './redaction';

const entry = (overrides: Partial<GleapNetworkLogEntry> = {}): GleapNetworkLogEntry => ({
  date: '2026-09-27T10:00:00.123Z',
  type: 'POST',
  url: 'https://api.example.com/login',
  duration: 12,
  success: true,
  request: {
    headers: { 'content-type': 'application/json' },
    payload: '{"email":"a@b.c","password":"hunter2"}',
  },
  response: {
    status: 200,
    statusText: 'OK',
    headers: { 'content-type': 'application/json' },
    responseText: '{"token":"abc","user":{"id":1}}',
  },
  ...overrides,
});

describe('createRedactionRules', () => {
  it('trims, lowercases and dedupes props and blacklist entries', () => {
    const rules = createRedactionRules(
      [' Password ', 'password', 'User.Token', '', 42 as any],
      ['API.Example.com', 'api.example.com', null as any],
    );
    expect(Array.from(rules.props)).toEqual(['password', 'user.token']);
    expect(rules.paths).toEqual([['user', 'token']]);
    expect(rules.blacklist).toEqual(['gleap.io', 'gleap.ai', 'api.example.com']);
  });
});

describe('blacklist', () => {
  it('always drops the Gleap hosts', () => {
    const rules = createRedactionRules([], []);
    expect(isBlacklistedUrl('https://api.gleap.io/sessions', rules)).toBe(true);
    expect(isBlacklistedUrl('https://ws.gleap.ai/x', rules)).toBe(true);
    expect(isBlacklistedUrl('https://api.example.com/x', rules)).toBe(false);
  });

  it('matches configured entries as case-insensitive substrings', () => {
    const rules = createRedactionRules([], ['Example.com/private']);
    expect(isBlacklistedUrl('https://example.com/private/1', rules)).toBe(true);
    expect(isBlacklistedUrl('https://example.com/public', rules)).toBe(false);
  });

  it('matches blacklist entries case-insensitively even when rules were constructed directly', () => {
    const rules = { props: new Set<string>(), paths: [], blacklist: ['Secret.Example.COM/Admin'] };
    expect(isBlacklistedUrl('https://secret.example.com/admin/users', rules)).toBe(true);
    expect(isBlacklistedUrl('https://SECRET.EXAMPLE.COM/ADMIN/users', rules)).toBe(true);
    expect(isBlacklistedUrl('https://other.example.com/public', rules)).toBe(false);
  });

  it('removes blacklisted entries from the list', () => {
    const rules = createRedactionRules([], ['tracking']);
    const logs = redactNetworkLogs(
      [
        entry({ url: 'https://api.gleap.io/widget' }),
        entry({ url: 'https://tracking.example.com/p' }),
        entry({ url: 'https://api.example.com/ok' }),
      ],
      rules,
    );
    expect(logs.map((log) => log.url)).toEqual(['https://api.example.com/ok']);
  });
});

describe('headers', () => {
  it('removes headers named like a prop, case-insensitive', () => {
    const rules = createRedactionRules(['X-Api-Key'], []);
    expect(redactHeaders({ 'x-api-key': 'secret', 'X-API-KEY': 's2', accept: '*/*' }, rules)).toEqual({
      accept: '*/*',
    });
  });

  it('always masks the credential headers but keeps their names', () => {
    const rules = createRedactionRules([], []);
    expect(
      redactHeaders(
        {
          Authorization: 'Bearer abc',
          'proxy-authorization': 'Basic x',
          Cookie: 'sid=1',
          'set-cookie': 'sid=2',
          'content-type': 'application/json',
        },
        rules,
      ),
    ).toEqual({
      Authorization: REDACTED_VALUE,
      'proxy-authorization': REDACTED_VALUE,
      Cookie: REDACTED_VALUE,
      'set-cookie': REDACTED_VALUE,
      'content-type': 'application/json',
    });
  });

  it('removes a credential header entirely when it is a prop', () => {
    const rules = createRedactionRules(['authorization'], []);
    expect(redactHeaders({ Authorization: 'Bearer abc' }, rules)).toEqual({});
  });

  it('always masks all 16 default sensitive headers regardless of casing', () => {
    const rules = createRedactionRules([], []);
    const headers: { [name: string]: string } = {
      Authorization: 'Bearer a',
      'Proxy-Authorization': 'Basic b',
      Cookie: 'sid=1',
      'Set-Cookie': 'sid=2',
      'X-Api-Key': 'k1',
      'Api-Key': 'k2',
      'X-Auth-Token': 't1',
      'X-Access-Token': 't2',
      'X-CSRF-Token': 'c1',
      'X-XSRF-Token': 'c2',
      'X-Session-Token': 's1',
      'X-Amz-Security-Token': 'aws1',
      'Api-Token': 'at1',
      'Gleap-Hash': 'gh1',
      'Gleap-Grant': 'gg1',
      'X-File-Session': 'fs1',
      Accept: 'application/json',
    };
    const redacted = redactHeaders(headers, rules);
    expect(redacted?.Accept).toBe('application/json');
    for (const key of Object.keys(headers)) {
      if (key !== 'Accept') {
        expect(redacted?.[key]).toBe(REDACTED_VALUE);
      }
    }
  });
});

describe('JSON bodies', () => {
  it('removes matching keys at any depth, also inside arrays, case-insensitive', () => {
    const rules = createRedactionRules(['password', 'TOKEN'], []);
    const body = JSON.stringify({
      Password: 'a',
      user: { name: 'n', password: 'b', sessions: [{ token: 't1', id: 1 }] },
      list: [[{ Token: 't2' }]],
    });
    expect(JSON.parse(redactJsonBody(body, rules))).toEqual({
      user: { name: 'n', sessions: [{ id: 1 }] },
      list: [[{}]],
    });
  });

  it('applies dotted props as a path from the root and as a whole key', () => {
    const rules = createRedactionRules(['user.password'], []);
    const body = JSON.stringify({
      user: { password: 'root', name: 'n' },
      nested: { user: { password: 'kept' } },
      'user.password': 'whole-key',
      deep: { 'User.Password': 'whole-key-deep' },
      users: [{ password: 'kept-in-array' }],
    });
    expect(JSON.parse(redactJsonBody(body, rules))).toEqual({
      user: { name: 'n' },
      nested: { user: { password: 'kept' } },
      deep: {},
      users: [{ password: 'kept-in-array' }],
    });
  });

  it('walks arrays along a dotted path', () => {
    const rules = createRedactionRules(['items.secret'], []);
    expect(redactJsonBody('[{"items":[{"secret":1,"a":2}]},{"items":{"SECRET":3}}]', rules)).toBe(
      '[{"items":[{"a":2}]},{"items":{}}]',
    );
  });

  it('returns an unchanged body untouched (no re-serialisation)', () => {
    const rules = createRedactionRules(['password'], []);
    const body = '{ "email" : "a@b.c",\n  "n": 1.50 }';
    expect(redactJsonBody(body, rules)).toBe(body);
  });

  it('leaves bodies without matching keys as they are (no double encoding)', () => {
    const rules = createRedactionRules(['password'], []);
    const truncated = '{"other":"y","list":[1,2\n… [truncated, 200000 bytes]';
    expect(redactJsonBody(truncated, rules)).toBe(truncated);
    expect(redactJsonBody('"password"', rules)).toBe('"password"');
    expect(redactJsonBody('password=1', rules)).toBe('password=1');
  });

  it('masks ignored keys in JSON that does not parse (cut at the size limit)', () => {
    const marker = '\n… [truncated, 200000 bytes]';
    const rules = createRedactionRules(['password', 'token'], []);
    expect(
      redactJsonBody('{"user":{"password":"pw-0","name":"n"},"token":"abc","items":[{"Token":"x"' + marker, rules),
    ).toBe('{"user":{"password":"[REDACTED]","name":"n"},"token":"[REDACTED]","items":[{"Token":"[REDACTED]"' + marker);
    // Dotted props also mask their last segment; numbers and a string cut at the end are masked too.
    const dotted = createRedactionRules(['user.pin'], []);
    expect(redactJsonBody('{"user":{"PIN" : 1234,"id":7},"pin":"12' + marker, dotted)).toBe(
      '{"user":{"PIN" : "[REDACTED]","id":7},"pin":"[REDACTED]"' + marker,
    );
  });

  it('fails closed on truncated JSON when an ignored key holds an object or array', () => {
    const marker = '\n… [truncated, 200000 bytes]';
    const rules = createRedactionRules(['credentials', 'tokens'], []);
    expect(redactJsonBody('{"ok":true,"credentials":{"secret":"s1","key":"k1"},"tail":"cut' + marker, rules)).toBe(
      BODY_NOT_CAPTURED,
    );
    expect(redactJsonBody('{"ok":true,"credentials":{"secret":"s1"' + marker, rules)).toBe(BODY_NOT_CAPTURED);
    expect(redactJsonBody('{"ok":true,"Tokens":["tok1","tok2"' + marker, rules)).toBe(BODY_NOT_CAPTURED);
  });

  it('does nothing without props', () => {
    const rules = createRedactionRules([], []);
    const body = '{"password":"x"}';
    expect(redactJsonBody(body, rules)).toBe(body);
  });
});

describe('form bodies and query parameters', () => {
  it('removes form fields named like a prop, case-insensitive, keeping the encoding of the rest', () => {
    const rules = createRedactionRules(['password'], []);
    expect(redactFormBody('user=a%20b&PassWord=secret&x=1+2&password', rules)).toBe('user=a%20b&x=1+2');
  });

  it('decodes encoded field names before matching', () => {
    const rules = createRedactionRules(['api key'], []);
    expect(redactFormBody('api%20key=1&api+key=2&other=3', rules)).toBe('other=3');
  });

  it('treats bracket names like nested keys', () => {
    const rules = createRedactionRules(['password', 'card.number'], []);
    expect(redactFormBody('user%5Bpassword%5D=a&user[name]=n&card[number]=4242&card[cvc]=1', rules)).toBe(
      'user[name]=n&card[cvc]=1',
    );
  });

  it('returns the body untouched when nothing matched', () => {
    const rules = createRedactionRules(['password'], []);
    const body = 'a=1&b=%20';
    expect(redactFormBody(body, rules)).toBe(body);
  });

  it('removes query parameters and keeps the rest of the URL as it was', () => {
    const rules = createRedactionRules(['token', 'Session'], []);
    expect(redactUrl('https://x.com/a/b?q=hello%20world&TOKEN=abc&session=1#frag', rules)).toBe(
      'https://x.com/a/b?q=hello%20world#frag',
    );
    expect(redactUrl('https://x.com/a?token=abc', rules)).toBe('https://x.com/a');
    const untouched = 'https://x.com/a?q=a+b&z=%7E';
    expect(redactUrl(untouched, rules)).toBe(untouched);
  });

  it('masks URL userinfo without altering @ in path, query or fragment', () => {
    const rules = createRedactionRules([], []);
    expect(
      redactUrl('https://alice:hunter2@api.example.com:8443/users/bob@example.com?email=a@b.c#at@end', rules),
    ).toBe('https://***@api.example.com:8443/users/bob@example.com?email=a@b.c#at@end');
    expect(redactUrl('https://user@api.example.com/v1', rules)).toBe('https://***@api.example.com/v1');
    expect(stripNetworkLogEntry(entry({ url: 'https://user:pass@api.example.com/v1?secret=1' })).url).toBe(
      'https://***@api.example.com/v1',
    );
  });

  it('masks default sensitive query and fragment keys even without configured props', () => {
    const rules = createRedactionRules([], []);
    expect(
      redactUrl('https://api.example.com/cb?access_token=tok1&api_key=k1&page=2#id_token=jwt1&state=ok', rules),
    ).toBe('https://api.example.com/cb?access_token=[REDACTED]&api_key=[REDACTED]&page=2#id_token=[REDACTED]&state=ok');
    expect(redactUrl('https://app.example.com/#/callback?refresh_token=rt1&tab=home', rules)).toBe(
      'https://app.example.com/#/callback?refresh_token=[REDACTED]&tab=home',
    );
  });
});

describe('redactNetworkLogs', () => {
  it('redacts URL, headers and both bodies of an entry', () => {
    const rules = createRedactionRules(['password', 'token', 'x-trace'], []);
    const [log] = redactNetworkLogs(
      [
        entry({
          url: 'https://api.example.com/login?token=1&keep=2',
          request: {
            headers: {
              'content-type': 'application/json',
              authorization: 'Bearer x',
              'X-Trace': 't',
            },
            payload: '{"email":"a@b.c","password":"hunter2"}',
          },
          response: {
            status: 200,
            statusText: 'OK',
            headers: { 'content-type': 'application/json', 'x-trace': 't' },
            responseText: '{"token":"abc","user":{"id":1}}',
          },
        }),
      ],
      rules,
    );
    expect(log).toEqual({
      date: '2026-09-27T10:00:00.123Z',
      type: 'POST',
      url: 'https://api.example.com/login?keep=2',
      duration: 12,
      success: true,
      request: {
        headers: { 'content-type': 'application/json', authorization: REDACTED_VALUE },
        payload: '{"email":"a@b.c"}',
      },
      response: {
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        responseText: '{"user":{"id":1}}',
      },
    });
  });

  it('redacts urlencoded request bodies, also without a content type', () => {
    const rules = createRedactionRules(['password'], []);
    const [withType, withoutType, plainText] = redactNetworkLogs(
      [
        entry({
          request: {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
            payload: 'user=a&password=b',
          },
        }),
        entry({ request: { headers: {}, payload: 'user=a&password=b' } }),
        entry({
          request: { headers: { 'content-type': 'text/plain' }, payload: 'password=b' },
        }),
      ],
      rules,
    );
    expect(withType.request?.payload).toBe('user=a');
    expect(withoutType.request?.payload).toBe('user=a');
    expect(plainText.request?.payload).toBe('password=b');
  });

  it('keeps failed requests (errorText, no status) and masks their headers', () => {
    const rules = createRedactionRules([], []);
    const [log] = redactNetworkLogs(
      [
        entry({
          success: false,
          request: { headers: { Cookie: 'a=b' }, payload: '' },
          response: { errorText: 'TypeError: Failed to fetch' },
        }),
      ],
      rules,
    );
    expect(log.request?.headers).toEqual({ Cookie: REDACTED_VALUE });
    expect(log.response).toEqual({ errorText: 'TypeError: Failed to fetch' });
  });

  it('does not modify the input entries', () => {
    const rules = createRedactionRules(['password'], []);
    const input = entry({
      request: {
        headers: { authorization: 'Bearer x' },
        payload: '{"password":"p"}',
      },
    });
    const snapshot = JSON.parse(JSON.stringify(input));
    redactNetworkLogs([input], rules);
    expect(input).toEqual(snapshot);
  });

  it('strips an entry whose body cannot be redacted instead of sending it unredacted', () => {
    const rules = createRedactionRules(['a.b'], []);
    let deep = '{"a":';
    for (let i = 0; i < 70000; i++) {
      deep += '[';
    }
    deep += '1';
    for (let i = 0; i < 70000; i++) {
      deep += ']';
    }
    deep += ',"password":"p"}';
    const [log] = redactNetworkLogs(
      [
        entry({
          url: 'https://api.example.com/x?token=1',
          request: { headers: { authorization: 'Bearer x' }, payload: deep },
        }),
      ],
      rules,
    );
    expect(log.url).toBe('https://api.example.com/x');
    expect(log.request).toEqual({ headers: {}, payload: BODY_NOT_CAPTURED });
    expect(log.response?.responseText).toBe(BODY_NOT_CAPTURED);
  });
});

describe('stripNetworkLogEntry', () => {
  it('keeps the error of a failed request', () => {
    expect(
      stripNetworkLogEntry(entry({ success: false, response: { errorText: 'Request timed out' } })).response,
    ).toEqual({ errorText: 'Request timed out' });
  });
});

// The logging contract all Gleap SDKs share for URLs.
describe('URL contract', () => {
  it.each([
    ['https://user:pass@a.com/x', 'https://***@a.com/x'],
    ['https://a.com/x?token=abc&tab=1', 'https://a.com/x?token=[REDACTED]&tab=1'],
    ['https://a.com/x?TOKEN=abc&tab=1', 'https://a.com/x?TOKEN=[REDACTED]&tab=1'],
    [
      'https://a.com/x?user%5Bpassword%5D=abc&user[name]=x',
      'https://a.com/x?user%5Bpassword%5D=[REDACTED]&user[name]=x',
    ],
    ['https://a.com/cb#access_token=abc&state=1', 'https://a.com/cb#access_token=[REDACTED]&state=1'],
    ['https://a.com/#/route?token=abc&x=1', 'https://a.com/#/route?token=[REDACTED]&x=1'],
    ['/api/me?api_key=abc', '/api/me?api_key=[REDACTED]'],
    ['https://a.com/p@2x.png?q=x#section', 'https://a.com/p@2x.png?q=x#section'],
    ['https://a.com/x?token=', 'https://a.com/x?token='],
    ['https://a.com/x?mytoken=abc', 'https://a.com/x?mytoken=abc'],
  ])('redacts %s', (input, expected) => {
    expect(redactUrl(input, createRedactionRules([], []))).toBe(expected);
  });

  it('masks the last part of a bracketed name only', () => {
    const rules = createRedactionRules([], []);
    expect(redactUrl('https://a.com/x?auth[token]=abc&token[kind]=bearer', rules)).toBe(
      'https://a.com/x?auth[token]=[REDACTED]&token[kind]=bearer',
    );
  });

  it('removes a configured prop and masks a secret param in the same query', () => {
    const rules = createRedactionRules(['custom'], []);
    expect(redactUrl('https://a.com/x?custom=1&password=pw&keep=ok#sig=abc&section=top', rules)).toBe(
      'https://a.com/x?password=[REDACTED]&keep=ok#sig=[REDACTED]&section=top',
    );
  });
});
