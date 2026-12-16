/**
 * The identity the plugin reports on the web: the user fields of the JavaScript SDK's session,
 * without its credentials (gleapId, gleapHash, grant), and with `userId` always a string ('' for
 * a guest), as on iOS and Android.
 */
export function pluginIdentityOf<T extends Record<string, unknown>>(_session: T): Omit<T, 'gleapId' | 'gleapHash' | 'grant' | 'userId'> & { userId: string } {
  throw new Error('not implemented');
}
