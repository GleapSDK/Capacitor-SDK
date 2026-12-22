/**
 * The identity the plugin reports on the web: the user fields of the JavaScript SDK's session,
 * without its credentials (gleapId, gleapHash, grant), and with `userId` always a string ('' for
 * a guest), as on iOS and Android.
 */
export function pluginIdentityOf<T extends Record<string, unknown>>(
  session: T | null | undefined,
): Partial<Omit<T, 'gleapId' | 'gleapHash' | 'grant' | 'userId'>> & { userId: string } {
  if (!session || typeof session !== 'object') {
    const empty: Partial<Omit<T, 'gleapId' | 'gleapHash' | 'grant' | 'userId'>> = {};
    return { ...empty, userId: '' };
  }
  const { gleapId: _gleapId, gleapHash: _gleapHash, grant: _grant, userId, ...fields } = session;
  return { ...fields, userId: typeof userId === 'string' ? userId : '' };
}
