import { describe, expect, it } from '@jest/globals';

import { addHeader, identityContentLength, normalizeHeaders, parseRawHeaders } from './networkHeaders';

describe('networkHeaders', () => {
  it('normalizes header records and tuple arrays and joins duplicates', () => {
    expect(
      normalizeHeaders([
        ['Content-Type', 'application/json'],
        ['X-Custom', 'a'],
        ['x-custom', 'b'],
      ]),
    ).toEqual({ 'content-type': 'application/json', 'x-custom': 'a, b' });
    expect(normalizeHeaders({ Accept: '*/*', Empty: null })).toEqual({ accept: '*/*' });
  });

  it('ignores __proto__ and parses raw XHR header lines', () => {
    const map: { [name: string]: string } = {};
    addHeader(map, { name: '__proto__', value: 'polluted' });
    expect(Object.keys(map)).toEqual([]);
    expect(parseRawHeaders('Content-Type: text/plain\r\nX-Id: 42\r\n')).toEqual({
      'content-type': 'text/plain',
      'x-id': '42',
    });
  });

  it('returns content-length only for identity encoding', () => {
    expect(identityContentLength({ 'content-length': '128' })).toBe(128);
    expect(identityContentLength({ 'content-length': '128', 'content-encoding': 'gzip' })).toBeNull();
  });
});
