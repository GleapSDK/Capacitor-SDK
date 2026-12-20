import { describe, expect, it } from '@jest/globals';

import { BINARY_BODY_OMITTED, bytesToBodyText, captureRequestBody, utf8ByteLength } from './body';

describe('body helpers', () => {
  it('treats unknown-content-type payloads containing NUL bytes as binary', () => {
    const bytesWithNul = new Uint8Array([0x68, 0x69, 0x00, 0x21]);
    expect(bytesToBodyText(bytesWithNul, 'unknown', true, bytesWithNul.byteLength)).toBe(BINARY_BODY_OMITTED);
    expect(bytesToBodyText(bytesWithNul, 'text', true, bytesWithNul.byteLength)).toBe('hi\u0000!');
    expect(captureRequestBody('abc\u0000def', 'unknown')).toBe(BINARY_BODY_OMITTED);
    expect(captureRequestBody('abc\u0000def', 'text')).toBe('abc\u0000def');
  });

  it('computes utf8ByteLength accurately for surrogate pairs and lone high surrogates', () => {
    expect(utf8ByteLength('hello')).toBe(5);
    // Valid surrogate pair (😀 = U+1F600): 4 UTF-8 bytes
    expect(utf8ByteLength('\uD83D\uDE00')).toBe(4);
    // Lone high surrogate followed by ASCII 'a': 3 bytes (U+FFFD) + 1 byte = 4 bytes
    expect(utf8ByteLength('\uD800a')).toBe(4);
    // Lone high surrogate followed by 2-byte char 'é' (U+00E9): 3 + 2 = 5 bytes
    expect(utf8ByteLength('\uD800\u00E9')).toBe(5);
    // Lone high surrogate at end of string: 3 bytes
    expect(utf8ByteLength('\uD800')).toBe(3);
  });
});
