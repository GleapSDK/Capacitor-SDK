# Changelog

## 20.0.1
No changes in this plugin. The version moves together with the other Gleap SDKs.
Updated native iOS dependency to 20.0.1
Updated native Android dependency to 20.0.1

## 20.0.0
All Gleap SDKs move to 20.0.0 together. There are no breaking changes: updating from 19.x needs no code changes.

WebView logs (iOS and Android): console lines also mask a value named only `token`, such as `token=abc123` or `{"token":"abc123"}`. Lines such as `Unexpected token: }`, `token: 5` and `Failed to get token: IOException` stay readable.
The native SDKs and the JavaScript SDK mask the same values.
iOS: the chat button and the notifications show at the bottom right when the project has no button position saved. Before, the button stuck to the left edge.
Android: screen readers read the chat button as "Feedback" when the project has no button text saved. Before, they read "null".
Web: the JavaScript SDK is about 15% smaller before compression. It is built for the browsers it already needed: Chrome and Edge 80, Firefox 74 and Safari 13.1 or newer.
Updated native iOS dependency to 20.0.0
Updated native Android dependency to 20.0.0
Updated the JavaScript SDK to 20.0.0

## 19.13.0
Fix (iOS): every plugin call runs the native SDK on the main thread; opening the widget and other UI calls no longer run on Capacitor's background queue.
Fix (iOS): `getIdentity()` no longer returns the session's `gleapId` and `gleapHash`, and reports an empty `userId` for a guest, as on Android and web.
Fix (iOS): a token request from `setUserJwtProvider` that the app never answers is dropped after 15 seconds, as on Android, and agent tool runs left unanswered are capped at 64, so they no longer pile up in memory.
Fix (iOS): `addAttachment` accepts a `data:` URL and base64 with line breaks, and rejects data that decodes to nothing.
Fix (Android): `getIdentity()` reports `{ userId: '' }` for a guest instead of `null`, as on iOS and web.
Fix (Android): `startFeedbackFlow`, `startClassicForm` and `startBot` work without an id, as on iOS and web, instead of rejecting.
Fix (Android): `identify` and `updateContact` no longer crash when `sla` or `value` is `null`.
Fix (Android): `initialize` works when no activity is attached yet, and sets the Capacitor application type before the SDK starts.
Fix (Android): `addAttachment` works on every Android version, accepts `.jpg` and `.txt` files and file names with more than one dot, writes into a folder of its own in the app's cache, rejects invalid base64 and answers `attachmentAdded: false` for a file type it skips.
Fix (Android): the plugin no longer declares the unused wake lock permission.
WebView logs (iOS and Android): secrets in console lines are masked (auth headers, cookies, passwords, API keys, tokens in URLs, JWTs, private keys).
WebView logs (iOS and Android): network logs always mask the values of 16 credential headers, of token and password parameters in URLs and of the user name and password in a URL.
WebView logs (iOS and Android): a body cut at the size limit is dropped when an ignored key in it holds an object or a list, so its contents cannot leak; a body with NUL bytes and no content type is logged as binary.
WebView logs (iOS and Android): FormData request bodies are logged as their text fields plus a description of each file.
WebView logs (iOS and Android): a failed log push no longer stops log capture for the rest of the session.
Fix (web): `getIdentity()` reports an empty `userId` when the JavaScript SDK has no session yet.
Fix: `setUserJwtProvider` can be called again after registering its listener failed.
With the native SDKs and the JavaScript SDK 19.13.0:
Android: a window with `FLAG_SECURE` is completely black in bug report screenshots, replays and silent crash reports too, so bug reports from such a screen show no content.
Reports carry more device context (memory, CPU, thermal state, network, orientation, time zone). Android tablets report the device type `tablet` instead of `mobile`; audience rules on the device type see them as tablets.
The screenshot in a bug form shows the app without the chat button, and screen readers find the button by name.
Fix (iOS): events tracked before `clearIdentity` are no longer sent with the next user's session, and replays go on after Control Center, an alert or Face ID.
Web: phones in landscape show the widget in its phone layout, and console and network logs mask credentials with the same rules as in the apps. See the JavaScript SDK's release notes for 19.13.0.
Updated native iOS dependency to 19.13.0
Updated native Android dependency to 19.13.0
Updated the JavaScript SDK to 19.13.0

## 19.12.1
Fix (Android): switch `proguard-android.txt` to `proguard-android-optimize.txt` in `android/build.gradle` so apps on Capacitor 9 / Android Gradle Plugin 9 build cleanly (still compatible with Capacitor 7 and 8).

## 19.12.0
All Gleap SDKs now share one version number; this release follows 19.5.1.
With the native SDKs and the JavaScript SDK 19.12.0 (no plugin API changes):
Reply buttons under a chat message's notification. A proactive chat message can carry up to three buttons, set up per message in the dashboard; a tap sends the button's text as the contact's reply and opens the conversation, opens a link, or closes the card.
Notification cards show the whole chat message instead of two lines (a very long one ends with an ellipsis), a sender without a picture shows their initials, and a news notification shows the article's preview text under its title. On iOS and Android the cards fit the screen in every orientation, on tablets and on foldables, also when the app handles a rotation itself, as Capacitor apps do.
App version on the contact (iOS and Android): session start sends the app's version and build, so audience rules in the dashboard can target contacts by app version.
Protected conversation files open in the app (iOS and Android): a file from a conversation with authenticated files is downloaded with the session's file access and shown in the app.
Fix (iOS): a logout while a session answer was being handled could bring the user who logged out back.
CocoaPods: the Gleap iOS SDK 19.12.0 is not on CocoaPods trunk (read-only since December 2, 2026). Apps on CocoaPods add the `pod 'Gleap', :git => …, :tag => '19.12.0'` line from the README to their Podfile; Swift Package Manager apps need nothing.
Fix (web): `getIdentity()` reports an empty `userId` for a guest, as its typing says, instead of `undefined`.
Updated native iOS dependency to 19.12.0
Updated native Android dependency to 19.12.0
Updated the JavaScript SDK dependency to 19.12.0

## 19.5.1
Documentation only: README, package description and doc comments name the Project ID (Settings → Project → General) and sign users in with `setUserJwt`. No code changes.

## 19.5.0
The key `Gleap.initialize` takes is now called **Project ID** (formerly "API key" / "SDK key"). The value is the same and every existing key keeps working; nothing needs to change in your app.
New: `Gleap.initialize({ projectId: "YOUR_PROJECT_ID" })`. The former `{ API_KEY }` is still accepted and marked deprecated in the typings (`GleapInitializeOptions`). The plugin sends the Project ID under both names, so JavaScript updated over the air keeps working on an older native build. On iOS it is passed to the native `initialize(withProjectId:)` (native SDK 19.5.0; `initialize(withToken:)` on older native builds), on Android to `Gleap.initialize(String, Application)`, and on web to `Gleap.initialize(projectId)` of the JavaScript SDK. Find the Project ID in the Gleap dashboard under Settings → Project → General.
`setUserJwtProvider` works when it is set before or after `initialize` (covered by tests; no behaviour change). With the native SDKs 19.5.0 the provider also restores the signed session after an app restart.
Updated native iOS dependency to 19.5.0
Updated native Android dependency to 19.5.0

## 19.4.0
Customer identity: `Gleap.setUserJwt({ token })`, `Gleap.setUserJwtProvider(fn)` and `Gleap.setAuthTokens({ tokens })` wrap the native SDK methods on iOS and Android and the Gleap JavaScript SDK on web. `setUserJwt` identifies the user with one HS256 JWT signed by your backend (the token is the whole identify, kept in memory only); `setAuthTokens` stores per-user tokens for API tools on the signed contact (a `null` value removes one). The provider stays in JavaScript: when the native (or JavaScript) SDK needs a fresh token (it expired, or expires within 5 minutes) it emits the `userJwtExpired` event, the plugin calls the provider and answers with `userJwtProviderResult`, and the SDK sends the identify again with the new token. The SDK keeps the rules (one call at a time, 10 second timeout, 30 second pause after a failure). Needs native SDKs with these methods (the next synchronized native release) and, on web, a Gleap JavaScript SDK with them. New: `Gleap.setSessionDuration({ milliseconds })` shortens the signed session (the project's maximum applies); on web it goes to the JavaScript SDK's `initialize` option and `Gleap.setSessionDuration`.
Requires gleap ≥ 19.5.0 on web (`setUserJwt`, `setUserJwtProvider`, `setAuthTokens`, `setSessionDuration`): the release step bumps the web dependency.

Updated native iOS dependency to 19.4.0
Updated native Android dependency to 19.4.0
Updated the web (JavaScript) dependency to 19.5.0

## 19.3.1
Updated native iOS dependency to 19.3.1
Updated native Android dependency to 19.3.1

## 19.3.0
Inline banners can push the page down instead of covering it on Android and iOS: the new `banner-height-changed` event (`setEventCallback`) and `getBannerHeight()` give the height in CSS pixels from the top edge (the banner covers the status bar; 0 when none is shown or the banner floats). See the README for the CSS. Web returns 0: the web SDK pushes the page itself.
Updated native iOS dependency to 19.3.0
Updated native Android dependency to 19.3.0

## 19.2.4
Android: the realtime socket opens and closes far less often (no reconnect on a network change or an unchanged identify, closed with 1001 after 10 s in the background, backoff reset only after a healthy socket); see the Android SDK 19.2.4 notes.
Updated native iOS dependency to 19.2.4
Updated native Android dependency to 19.2.4

## 19.2.3
iOS: the realtime socket opens and closes far less often and closes cleanly (close codes 1000/1001 instead of none, one socket per session start and identify, backoff after errors, closed in the background); see the iOS SDK 19.2.3 notes.
Web: the websocket closes with code 1000 and going back online no longer opens a second socket; see the JavaScript SDK 19.2.3 notes.
Updated native iOS dependency to 19.2.3
Updated native Android dependency to 19.2.3
Updated the web (JavaScript) dependency to 19.2.3

## 19.2.2
iOS: sending a form or bug report no longer freezes the app for seconds (no loading state after Submit, late thank-you screen); see the iOS SDK 19.2.2 notes.
Updated native iOS dependency to 19.2.2
Updated native Android dependency to 19.2.2

## 19.2.1
Updated native iOS dependency to 19.2.1
Updated native Android dependency to 19.2.1
Updated the web (JavaScript) dependency to 19.2.1

## 19.2.0
Updated native iOS dependency to 19.2.0
Updated native Android dependency to 19.2.0
Updated the web (JavaScript) dependency to 19.2.0 (Surveys 2.0)
Surveys 2.0: the feedback sent and outbound sent callbacks (and on Android feedback will be sent) now also fire when a Surveys 2.0 survey is completed in the native SDKs, with the survey's answers; server-triggered surveys keep their resume data, and full-screen and card surveys look right on Android (native SDK 19.2.0).

## 19.1.0
Updated native iOS dependency to 19.1.0
Updated native Android dependency to 19.1.0
Updated the web (JavaScript) dependency to 19.1.0
New `Gleap.setCaptureEnabled({ enabled })` and `Gleap.setRemoteLogCollectionEnabled({ enabled })` for capture requests: in-app screenshots and screen recordings that workflows, AI agents and teammates ask for in a conversation, and background log collection. The WebView's console and network logs are handed to the native SDK before it collects logs for a request.

## 19.0.1
Native iOS and Android dependencies stay on 19.0.0, the web (JavaScript) dependency on 19.0.0
(protected conversation files: new `Gleap.openProtectedFileFromUrl({ url })` opens the conversation of a file linked in an email reply. With "Require authenticated file access" enabled, emails link attachments to your customer application URL with a `gleapFile` query parameter; when that URL opens your app (universal link / App Link), pass it on, e.g. from `App.addListener('appUrlOpen')` or `App.getLaunchUrl()` of `@capacitor/app`. Resolves `{ opened: true }` when the URL carries a Gleap file reference; the conversation opens once the customer is identified with a user hash. On web the JavaScript SDK handles `?gleapFile=` links on page load itself, so it resolves `{ opened: false }` there)

## 19.0.0
Updated native iOS dependency to 19.0.0
Updated native Android dependency to 19.0.0
Updated the web (JavaScript) dependency to 19.0.0
(iOS via Swift Package Manager: CocoaPods trunk becomes read-only on December 2, 2026, so the plugin now ships a `Package.swift` that pulls the Gleap iOS SDK from GitHub (`from: "19.0.0"`). Apps that use SPM (`npx cap add ios --packagemanager SPM`, or `npx cap spm-migration-assistant` for existing apps) get it with `npx cap sync ios`. Requires Capacitor 7 or later and an iOS deployment target of 15.0: raise it in Xcode and run `npx cap sync ios` again so `CapApp-SPM` picks it up. CocoaPods apps keep working through the podspec (Podfile `platform :ios, '15.0'`); for Gleap iOS SDK versions released after December 2, 2026 they add `pod 'Gleap', :git => 'https://github.com/GleapSDK/Gleap-iOS-SDK.git', :tag => '<version>'` to their Podfile, see README → iOS. The plugin registers through `CAPBridgedPlugin` now; its Objective-C bridge file is gone)
(dark mode: new `Gleap.setColorScheme({ colorScheme: "auto" | "light" | "dark", lightBackgroundColor?, darkBackgroundColor? })` switches the widget between dark and light mode and overrides the color scheme set in the dashboard (only when "Adapt to dark / light mode" is enabled there). `auto` follows the device appearance on iOS and Android and the page theme on web; apps with their own in-app theme toggle should pass `light` / `dark` explicitly and call it again when the theme changes. Before the first call the dashboard setting applies. In dark mode the widget uses the dark mode colors, logo, header image and composer glow set in the Gleap dashboard; without dark colors it keeps its normal colors. `lightBackgroundColor` / `darkBackgroundColor` override the background in light / dark mode. Works on iOS, Android and web and can be called before or after `initialize`)
(console and network logs from your app's WebView: on iOS and Android, tickets now include the WebView's console output — `console.log`, `info`, `warn`, `error` and `debug`, uncaught errors and unhandled promise rejections — and, when network logs are enabled for your project, its `fetch` and `XMLHttpRequest` calls with status, timing, headers and text bodies. Until now the native SDKs could not see either, so tickets from release builds had no WebView console or network logs at all. Console recording starts as soon as the plugin is imported, network recording once the project config enabling network logs has loaded; bodies are kept up to 150 KB, streaming and binary bodies are skipped, credential headers are masked, and `setNetworkLogPropsToIgnore` / `setNetworkLogsBlacklist` apply together with your project's settings. `disableConsoleLogOverwrite()` stops the console recording. Android debug builds already forward the console to logcat, so there only network requests are added. On web nothing changes: the JavaScript SDK records both itself)
(fixes: `openConversation` now opens the conversations on iOS and Android too, where it was not implemented and its promise never settled. iOS: `log` did nothing and its promise never settled, and `showSurvey` swapped the `survey` and `survey_full` formats. Android: `updateContact` was not implemented, `log` sent every message as INFO, `sendSilentCrashReport` sent every report with LOW severity, and leaving out the optional `showBackButton`, `show` or `disableInAppNotifications` option crashed the app)
(API: `openChecklists`, `openChecklist`, `startChecklist` and `openConversations`, which already existed on iOS and Android, are now part of the TypeScript API and work on web. Return values now match the TypeScript types on every platform: `trackEvent` resolves `{ loggedEvent }` (iOS and Android returned `trackedEvent`), `openNews` resolves `{ openedNews }` (iOS and Android returned `opened`) and `attachCustomData` resolves `{ attachedCustomData }` on iOS too (was `addedCustomData`). The `showBackButton` option of `openNews` on iOS and of `startFeedbackFlow` on Android was ignored and now applies. Android: the `setEventCallback` callback no longer receives a spurious `widget-opened` event, carrying the project config, when the config loads)

## 18.1.0
Updated native iOS dependency to 18.1.0
Updated native Android dependency to 18.1.0
Updated the web (JavaScript) dependency to 18.1.0
(env data controls: new `Gleap.setEnvDataPropsToIgnore({ propsToIgnore: ["deviceName", "currentUrl"] })` drops individual env data fields before a ticket or conversation is sent, and `Gleap.setDisableEnvData({ disableEnvData: true })` stops collecting env data entirely. Both work on iOS, Android and web and can be called before or after `initialize`)

## 18.0.0
Updated native iOS dependency to 18.0.0
Updated native Android dependency to 18.0.0
Updated the web (JavaScript) dependency to 18.0.0
(data regions: new `Gleap.setRegion({ region: "us" })` points the SDK at the region your Gleap project lives in — it sets the API, websocket and realtime hosts at once, "eu" stays the default. New host overrides `setApiUrl`, `setWSApiUrl`, `setRealtimeHost`, `setFrameUrl`, `setBannerUrl` and `setModalUrl` on all three platforms; a manual setter called after `setRegion` overrides that single host. All of them must be called before `initialize`)

## 17.0.0
Updated native iOS dependency to 17.0.0
Updated native Android dependency to 17.0.0
Updated the web (JavaScript) dependency to 16.4.7
(Android: remote images are now downsampled to their destination size and served from a memory-pressure-aware cache, replacing the manual full-size bitmap decodes flagged by Google Play's new Android Vitals bitmap-optimization advisory; both platforms: calling setLanguage() after initialize() now reloads the widget config, so server-translated copy switches language immediately)

## 16.4.5
Updated native iOS dependency to 16.4.5
Updated native Android dependency to 16.4.5
Updated the web (JavaScript) dependency to 16.4.5
(redesigned in-app notifications: contained cards with the sender and time inside the card, a collapsible notification stack, and the rounded-square bot avatar — on all three platforms)

## 16.4.3
Updated native iOS dependency to 16.4.3
(fixes info cards scrolling in two places at once, and flickering in portrait, when the content is taller than the screen)
Updated the web (JavaScript) dependency to 16.4.3
(fixes the info card losing its footer buttons on short browser windows)
Native Android dependency stays on 16.4.2 (unaffected)

## 16.4.2
Updated native iOS dependency to 16.4.2
Updated native Android dependency to 16.4.2
(shows the app background while the widget is loading and raises the attachment file size limit)
Updated the web (JavaScript) dependency to 16.3.6

## 16.4.0
Updated native iOS dependency to 16.4.0
Updated native Android dependency to 16.4.0
(fixes Gleap not responding when the app is launched without an internet connection)

## 15.3.4
Updated native iOS dependency to 15.3.4 (fixes the feedback button disappearing after launch on iOS in apps where the key window changes)
