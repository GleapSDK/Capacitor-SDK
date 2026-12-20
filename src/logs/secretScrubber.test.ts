import { describe, expect, it } from '@jest/globals';

import { scrubSecrets } from './secretScrubber';

describe('scrubSecrets', () => {
  it('redacts Bearer tokens and 3-part JWTs', () => {
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
    expect(scrubSecrets(`Token: Bearer super_secret_token_12345`)).toBe('Token: Bearer [REDACTED]');
    expect(scrubSecrets(`User jwt=${jwt} logged in`)).toBe('User jwt=[REDACTED] logged in');
  });

  it('redacts Authorization and Cookie headers in plain and JSON text', () => {
    expect(scrubSecrets('Authorization: Basic dXNlcjpwYXNz')).toBe('Authorization: [REDACTED]');
    expect(scrubSecrets('Cookie: sid=abc123; theme=dark')).toBe('Cookie: [REDACTED]');
    expect(scrubSecrets('Set-Cookie: session=xyz; HttpOnly')).toBe('Set-Cookie: [REDACTED]');
    expect(scrubSecrets('{"Authorization": "Bearer secretToken12345", "ok": true}')).toBe(
      '{"Authorization": "[REDACTED]", "ok": true}',
    );
  });

  it('redacts api_key and password assignments without corrupting unrelated text', () => {
    expect(scrubSecrets('GET /x?api_key=sk_live_9999&page=2')).toBe('GET /x?api_key=[REDACTED]&page=2');
    expect(scrubSecrets('login failed password=hunter2 user=ada')).toBe('login failed password=[REDACTED] user=ada');
    expect(scrubSecrets('{"password": "my-secret", "user": "ada"}')).toBe('{"password": "[REDACTED]", "user": "ada"}');
    expect(scrubSecrets('Invalid password entered by user')).toBe('Invalid password entered by user');
  });
});
