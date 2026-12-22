import { describe, expect, it, jest } from '@jest/globals';

import { BINARY_BODY_OMITTED } from './body';
import { NetworkCapture } from './networkCapture';

class FakeXhr {
  readyState = 0;
  status = 0;
  statusText = '';
  timeout = 0;
  responseType = '';
  responseText: unknown = '';
  response: unknown = '';
  private responseHeaders = '';
  private listeners: Record<string, (() => void)[]> = {};

  open(...args: unknown[]): void {
    void args;
    this.readyState = 1;
  }

  setRequestHeader(...args: unknown[]): void {
    void args;
  }

  send(...args: unknown[]): void {
    void args;
  }

  addEventListener(type: string, listener: () => void): void {
    this.listeners[type] = this.listeners[type] || [];
    this.listeners[type].push(listener);
  }

  getAllResponseHeaders(): string {
    return this.responseHeaders;
  }

  complete(options: { status: number; responseText: string; headers?: string }): void {
    this.status = options.status;
    this.statusText = 'OK';
    this.responseText = options.responseText;
    this.responseHeaders = options.headers || '';
    this.readyState = 4;
    for (const fn of this.listeners.load || []) {
      fn();
    }
    for (const fn of this.listeners.loadend || []) {
      fn();
    }
  }
}

function createFakeWindow(fetchImpl: (...args: unknown[]) => unknown) {
  class TestXhr extends FakeXhr {}
  const win = {
    location: {
      href: 'https://app.example.com/',
      hostname: 'app.example.com',
      port: '',
      origin: 'https://app.example.com',
    },
    document: { baseURI: 'https://app.example.com/' },
    fetch: fetchImpl,
    XMLHttpRequest: TestXhr,
  } as unknown as Window & { fetch: (...args: unknown[]) => unknown; XMLHttpRequest: typeof TestXhr };
  return win;
}

describe('NetworkCapture', () => {
  it('records a fetch while it is in flight and completes the same entry', async () => {
    let resolveFetch!: (res: unknown) => void;
    const win = createFakeWindow(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );
    const onChange = jest.fn();
    const capture = new NetworkCapture(win, onChange);
    capture.install();
    capture.setActive(true);

    const pending = win.fetch('https://api.example.com/items') as Promise<unknown>;
    expect(capture.getSnapshots()).toHaveLength(1);
    expect(capture.getSnapshots()[0].entry.response).toBeUndefined();

    resolveFetch({
      status: 200,
      statusText: 'OK',
      type: 'basic',
      headers: { 'content-type': 'application/json' },
      body: null,
    });
    await pending;

    const snapshots = capture.getSnapshots();
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].entry.success).toBe(true);
    expect(snapshots[0].entry.response?.status).toBe(200);
  });

  it('logs the body of a Request object and leaves it readable for the app', async () => {
    let sentBody: string | null = null;
    const win = createFakeWindow(async (input: unknown) => {
      sentBody = await (input as Request).text();
      return new Response('ok', { status: 201, headers: { 'content-type': 'text/plain' } });
    });
    const capture = new NetworkCapture(win, jest.fn());
    capture.install();
    capture.setActive(true);

    const body = JSON.stringify({ name: 'Ada' });
    await win.fetch(
      new Request('https://api.example.com/users', {
        method: 'POST',
        body,
        headers: { 'content-type': 'application/json' },
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(sentBody).toBe(body);
    const entry = capture.getSnapshots()[0].entry;
    expect(entry.request?.payload).toBe(body);
    expect(entry.response?.responseText).toBe('ok');
  });

  it('logs the text fields of a FormData body and describes its files', async () => {
    const win = createFakeWindow(async () => new Response(null, { status: 204 }));
    const capture = new NetworkCapture(win, jest.fn());
    capture.install();
    capture.setActive(true);

    const form = new FormData();
    form.append('title', 'Bug');
    form.append('file', new Blob(['abc'], { type: 'image/png' }), 'shot.png');
    await win.fetch('https://api.example.com/upload', { method: 'POST', body: form });

    const payload = capture.getSnapshots()[0].entry.request?.payload;
    expect(JSON.parse(payload || '')).toEqual({ title: 'Bug', file: '[file shot.png, 3 bytes, image/png]' });
  });

  it('short-circuits XHR open/header when inactive and omits NUL-containing unknown XHR bodies when active', () => {
    const win = createFakeWindow(() => Promise.resolve({}));
    const onChange = jest.fn();
    const capture = new NetworkCapture(win, onChange);
    capture.install();

    // Inactive: open/setRequestHeader/send should not capture anything even if activated before send.
    const inactiveXhr = new win.XMLHttpRequest();
    inactiveXhr.open('POST', 'https://api.example.com/inactive');
    inactiveXhr.setRequestHeader('Authorization', 'Bearer secret');
    capture.setActive(true);
    inactiveXhr.send('body');
    inactiveXhr.complete({ status: 200, responseText: 'ok' });
    expect(capture.getSnapshots()).toHaveLength(0);

    // Active: recorded once sent; NUL byte in unknown content-type is omitted as binary.
    const activeXhr = new win.XMLHttpRequest();
    activeXhr.open('GET', 'https://api.example.com/bin');
    activeXhr.send();
    expect(capture.getSnapshots()).toHaveLength(1);
    activeXhr.complete({ status: 200, responseText: 'PNG\u0000data' });

    const snapshots = capture.getSnapshots();
    expect(snapshots).toHaveLength(1);
    expect(snapshots[0].entry.response?.responseText).toBe(BINARY_BODY_OMITTED);
  });
});
