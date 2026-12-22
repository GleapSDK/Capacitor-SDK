import { pluginIdentityOf } from './webIdentity';

describe('the identity the plugin reports on the web', () => {
  it('keeps the user fields and leaves the session credentials out', () => {
    const identity = pluginIdentityOf({
      userId: 'user-1',
      name: 'Ada',
      email: 'ada@example.com',
      gleapId: 'gid-1',
      gleapHash: 'ghash-1',
      grant: 'grant-1',
    });

    expect(identity).toEqual({ userId: 'user-1', name: 'Ada', email: 'ada@example.com' });
  });

  it.each([
    ['no userId at all', { gleapId: 'gid-1', gleapHash: 'ghash-1', grant: null }],
    ['an undefined userId', { userId: undefined, gleapId: 'gid-1', gleapHash: 'ghash-1', grant: null }],
    ['a null userId', { userId: null, gleapId: 'gid-1', gleapHash: 'ghash-1', grant: null }],
    ['a userId that is not text', { userId: 42, gleapId: 'gid-1', gleapHash: 'ghash-1', grant: null }],
    ['a null session', null],
    ['an undefined session', undefined],
  ])('reports an empty userId for a guest: %s', (_name, session) => {
    expect(pluginIdentityOf(session as Record<string, unknown> | null | undefined)).toEqual({ userId: '' });
  });
});
