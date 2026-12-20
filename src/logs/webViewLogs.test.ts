import { afterEach, describe, expect, it, jest } from '@jest/globals';

import type { LogTarget } from './webViewLogs';
import { FLUSH_BEFORE_TIMEOUT_MS, PUSH_DELAY_MS, WebViewLogCapture, wrapPluginWithLogCapture } from './webViewLogs';

function createFakeWin() {
  const fakeConsole = {
    log: jest.fn(),
    info: jest.fn(),
    debug: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    assert: jest.fn(),
  };
  return {
    console: fakeConsole,
    location: {
      href: 'https://app.example.com/',
      hostname: 'app.example.com',
      port: '',
      origin: 'https://app.example.com',
    },
    document: { baseURI: 'https://app.example.com/' },
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  } as unknown as Window & { console: typeof fakeConsole };
}

function createFakeTarget(): LogTarget & {
  attachConsoleLogs: jest.Mock<LogTarget['attachConsoleLogs']>;
  attachNetworkLogs: jest.Mock<LogTarget['attachNetworkLogs']>;
  logsFlushed: jest.Mock<LogTarget['logsFlushed']>;
} {
  return {
    attachConsoleLogs: jest.fn(async () => ({ consoleLogsAttached: true })),
    attachNetworkLogs: jest.fn(async () => ({ networkLogsAttached: true })),
    logsFlushed: jest.fn(async () => undefined),
    addListener: jest.fn(async () => ({ remove: async () => undefined })),
  };
}

afterEach(() => {
  jest.useRealTimers();
});

describe('WebViewLogCapture', () => {
  it('awaits flushNow before report submission and bounds the wait by FLUSH_BEFORE_TIMEOUT_MS', async () => {
    jest.useFakeTimers();
    const win = createFakeWin();
    const target = createFakeTarget();
    const events: string[] = [];

    target.attachConsoleLogs.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            events.push('flushed');
            resolve({ consoleLogsAttached: true });
          }, 50);
        }),
    );

    const capture = new WebViewLogCapture(win, target, 'ios');
    capture.start();
    win.console.log('before report');

    const plugin = {
      sendSilentCrashReport: jest.fn(async () => {
        events.push('report');
        return { sentSilentBugReport: true };
      }),
    };
    const wrapped = wrapPluginWithLogCapture(plugin, capture);

    const callPromise = wrapped.sendSilentCrashReport();
    expect(events).toEqual([]);
    await jest.advanceTimersByTimeAsync(50);
    await callPromise;
    expect(events).toEqual(['flushed', 'report']);

    // When flush hangs longer than the timeout, the report call still proceeds after FLUSH_BEFORE_TIMEOUT_MS.
    events.length = 0;
    target.attachConsoleLogs.mockImplementation(() => new Promise(() => undefined));
    win.console.log('stalled flush');
    const stalledCall = wrapped.sendSilentCrashReport();
    await jest.advanceTimersByTimeAsync(FLUSH_BEFORE_TIMEOUT_MS);
    await stalledCall;
    expect(events).toEqual(['report']);
  });

  it('does not permanently kill a channel after 3 transient errors, but stops on UNIMPLEMENTED', async () => {
    jest.useFakeTimers();
    const win = createFakeWin();
    const target = createFakeTarget();
    const capture = new WebViewLogCapture(win, target, 'ios');
    capture.start();

    target.attachConsoleLogs.mockRejectedValue(new Error('transient bridge error'));
    win.console.log('line 1');

    // Initial push (500ms), retry 1 (1000ms), retry 2 (2000ms) -> 3 failures total.
    await jest.advanceTimersByTimeAsync(PUSH_DELAY_MS + 1000 + 2000 + 5000);
    expect(target.attachConsoleLogs).toHaveBeenCalledTimes(3);

    // Channel recovers when bridge works again and a new log arrives.
    target.attachConsoleLogs.mockResolvedValue({ consoleLogsAttached: true });
    win.console.log('line 2');
    await jest.advanceTimersByTimeAsync(PUSH_DELAY_MS);
    expect(target.attachConsoleLogs).toHaveBeenCalledTimes(4);

    // UNIMPLEMENTED stops the channel permanently.
    target.attachConsoleLogs.mockRejectedValue(Object.assign(new Error('not implemented'), { code: 'UNIMPLEMENTED' }));
    win.console.log('line 3');
    await jest.advanceTimersByTimeAsync(PUSH_DELAY_MS);
    expect(target.attachConsoleLogs).toHaveBeenCalledTimes(5);

    win.console.log('line 4');
    await jest.advanceTimersByTimeAsync(PUSH_DELAY_MS * 10);
    expect(target.attachConsoleLogs).toHaveBeenCalledTimes(5);
  });
});
