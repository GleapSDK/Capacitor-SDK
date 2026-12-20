var __rest = (this && this.__rest) || function (s, e) {
    var t = {};
    for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p) && e.indexOf(p) < 0)
        t[p] = s[p];
    if (s != null && typeof Object.getOwnPropertySymbols === "function")
        for (var i = 0, p = Object.getOwnPropertySymbols(s); i < p.length; i++) {
            if (e.indexOf(p[i]) < 0 && Object.prototype.propertyIsEnumerable.call(s, p[i]))
                t[p[i]] = s[p[i]];
        }
    return t;
};
/**
 * The identity the plugin reports on the web: the user fields of the JavaScript SDK's session,
 * without its credentials (gleapId, gleapHash, grant), and with `userId` always a string ('' for
 * a guest), as on iOS and Android.
 */
export function pluginIdentityOf(session) {
    if (!session || typeof session !== 'object') {
        const empty = {};
        return Object.assign(Object.assign({}, empty), { userId: '' });
    }
    const { gleapId: _gleapId, gleapHash: _gleapHash, grant: _grant, userId } = session, fields = __rest(session, ["gleapId", "gleapHash", "grant", "userId"]);
    return Object.assign(Object.assign({}, fields), { userId: typeof userId === 'string' ? userId : '' });
}
//# sourceMappingURL=webIdentity.js.map