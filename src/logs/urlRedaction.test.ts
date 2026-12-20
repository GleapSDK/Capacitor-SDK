import { describe, expect, it } from '@jest/globals';

import { ALWAYS_MASKED_HEADERS, decodeParamName, redactUrlWithRules, stripUrlUserinfo } from './urlRedaction';

describe('urlRedaction', () => {
  it('defines 16 default masked headers', () => {
    expect(ALWAYS_MASKED_HEADERS.size).toBe(16);
    expect(ALWAYS_MASKED_HEADERS.has('x-api-key')).toBe(true);
    expect(ALWAYS_MASKED_HEADERS.has('gleap-hash')).toBe(true);
    expect(ALWAYS_MASKED_HEADERS.has('gleap-grant')).toBe(true);
    expect(ALWAYS_MASKED_HEADERS.has('x-file-session')).toBe(true);
  });

  it('strips userinfo from URLs while keeping non-authority @ characters', () => {
    expect(stripUrlUserinfo('https://u:p@host.test/a@b?c=d@e')).toBe('https://host.test/a@b?c=d@e');
    expect(stripUrlUserinfo('https://u:p@ss@host.test/path')).toBe('https://host.test/path');
    expect(stripUrlUserinfo('/relative/a@b')).toBe('/relative/a@b');
  });

  it('falls back to raw parameter name on invalid percent-encoding', () => {
    expect(decodeParamName('api%20key')).toBe('api key');
    expect(decodeParamName('bad%E0%A4%A')).toBe('bad%E0%A4%A');
  });

  it('removes matched props and masks default sensitive params in query and fragment', () => {
    const out = redactUrlWithRules(
      'https://u:p@api.test/x?custom=1&password=pw&keep=ok#access_token=abc&section=top',
      (name) => name === 'custom',
    );
    expect(out).toBe('https://api.test/x?password=[REDACTED]&keep=ok#access_token=[REDACTED]&section=top');
  });
});
