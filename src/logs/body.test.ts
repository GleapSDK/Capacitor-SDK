import { describe, expect, it } from '@jest/globals';

import { BINARY_BODY_OMITTED, bytesToBodyText, captureRequestBody } from './body';

describe('body helpers', () => {
  it('treats unknown-content-type payloads containing NUL bytes as binary', () => {
    const bytesWithNul = new Uint8Array([0x68, 0x69, 0x00, 0x21]);
    expect(bytesToBodyText(bytesWithNul, 'unknown', true, bytesWithNul.byteLength)).toBe(BINARY_BODY_OMITTED);
    expect(bytesToBodyText(bytesWithNul, 'text', true, bytesWithNul.byteLength)).toBe('hi\u0000!');
    expect(captureRequestBody('abc\u0000def', 'unknown')).toBe(BINARY_BODY_OMITTED);
    expect(captureRequestBody('abc\u0000def', 'text')).toBe('abc\u0000def');
  });
});
