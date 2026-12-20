import { describe, expect, it, jest } from '@jest/globals';

import { ConsoleCapture } from './consoleCapture';

function fakeWindow() {
  const listeners: Record<string, ((event: Event) => void)[]> = {};
  const fakeConsole = {
    log: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    assert: jest.fn(),
  };
  const win = {
    console: fakeConsole,
    addEventListener: jest.fn((type: string, fn: (event: Event) => void) => {
      listeners[type] = listeners[type] || [];
      listeners[type].push(fn);
    }),
    removeEventListener: jest.fn(),
  } as unknown as Window;
  return { win, fakeConsole };
}

describe('ConsoleCapture', () => {
  it('scrubs secrets from captured console logs while forwarding original args to the underlying console', () => {
    const { win, fakeConsole } = fakeWindow();
    const originalLog = fakeConsole.log;
    const onChange = jest.fn();
    const capture = new ConsoleCapture(win, onChange);
    capture.install();

    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiI0MiJ9.signaturePartHere';
    (win as unknown as { console: typeof fakeConsole }).console.log(
      'Authorization: Bearer my_secret_token_999',
      `jwt=${jwt}`,
      'api_key=sk_test_12345',
      'password=hunter2',
    );

    expect(originalLog).toHaveBeenCalledTimes(1);
    const entries = capture.getEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].log).not.toContain('my_secret_token_999');
    expect(entries[0].log).not.toContain('eyJhbGci');
    expect(entries[0].log).not.toContain('sk_test_12345');
    expect(entries[0].log).not.toContain('hunter2');
    expect(entries[0].log).toContain('[REDACTED]');

    capture.uninstall();
    expect((win as unknown as { console: typeof fakeConsole }).console.log).toBe(originalLog);
  });
});
