import Foundation
import Capacitor
import Gleap

/**
 * Please read the Capacitor iOS Plugin Development Guide
 * here: https://capacitorjs.com/docs/plugins/ios
 */
@objc(GleapPlugin)
public class GleapPlugin: CAPPlugin, CAPBridgedPlugin, GleapDelegate {
    // Registers the plugin with Capacitor (replaces the CAP_PLUGIN macros of the former GleapPlugin.m,
    // which Swift Package Manager cannot build next to Swift in one target).
    public let identifier = "GleapPlugin"
    public let jsName = "Gleap"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "initialize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setRegion", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setApiUrl", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setWSApiUrl", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setRealtimeHost", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setFrameUrl", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setBannerUrl", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setModalUrl", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "identify", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "updateContact", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearIdentity", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setUserJwt", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSessionDuration", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setAuthTokens", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setUserJwtProviderEnabled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "userJwtProviderResult", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setNetworkLogsBlacklist", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setNetworkLogPropsToIgnore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setEnvDataPropsToIgnore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "attachNetworkLogs", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "attachConsoleLogs", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "logsFlushed", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "attachCustomData", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setCustomData", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "removeCustomData", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearCustomData", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTicketAttribute", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unsetTicketAttribute", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clearTicketAttributes", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "registerAgentTool", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sendAgentToolResult", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "trackEvent", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "trackPage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "sendSilentCrashReport", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openChecklists", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openChecklist", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startChecklist", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "open", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openNews", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showSurvey", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openNewsArticle", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openHelpCenter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openHelpCenterArticle", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "askAI", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openHelpCenterCollection", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "searchHelpCenter", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openFeatureRequests", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "close", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "isOpened", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getBannerHeight", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showFeedbackButton", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "enableDebugConsoleLog", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "log", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disableConsoleLogOverwrite", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startFeedbackFlow", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startBot", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setLanguage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setEventCallback", returnType: CAPPluginReturnCallback),
        CAPPluginMethod(name: "preFillForm", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "addAttachment", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "removeAllAttachments", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getIdentity", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "isUserIdentified", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setTags", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setDisableInAppNotifications", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setDisableEnvData", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setColorScheme", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setCaptureEnabled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setRemoteLogCollectionEnabled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startClassicForm", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startConversation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openConversations", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openConversation", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openProtectedFileFromUrl", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setNotificationContainerOffset", returnType: CAPPluginReturnPromise)
    ]

    // Registered setEventCallback callback IDs (main queue only).
    private var eventCallbackIds: Set<String> = []
    // Pending agent tool executions waiting for JS sendAgentToolResult (main queue only).
    private var pendingAgentToolExecutions: [String: GleapAgentToolCompletion] = [:]
    // setUserJwtProvider: the native SDK's token requests waiting for the JS provider (main queue only).
    private var pendingUserJwtRequests: [String: (String?) -> Void] = [:]
    // Network log settings from the last loaded config, for the WebView log capture (main queue only).
    private var lastLogConfig: [String: Any]?
    // Set by disableConsoleLogOverwrite: WebView console logs are no longer attached (main queue only).
    private var webViewConsoleLogsDisabled = false
    // Capture requests: log flushes the native SDK waits for (at most 500 ms) until the WebView log capture handed
    // over what it buffers, by flush id (main queue only).
    private var pendingLogFlushes: [String: () -> Void] = [:]

    private static let userJwtPendingMax = 16
    private static let userJwtRequestForgetSeconds: TimeInterval = 15
    private static let agentToolPendingMax = 64
    private static let agentToolRequestForgetSeconds: TimeInterval = 120
    private static let logFlushPendingMax = 32

    deinit {
        let pendingFlushes = Array(pendingLogFlushes.values)
        pendingLogFlushes.removeAll()
        for done in pendingFlushes {
            done()
        }
        let pendingJwt = Array(pendingUserJwtRequests.values)
        pendingUserJwtRequests.removeAll()
        for completion in pendingJwt {
            completion(nil)
        }
        let pendingTools = Array(pendingAgentToolExecutions.values)
        pendingAgentToolExecutions.removeAll()
        for completion in pendingTools {
            completion("")
        }
        eventCallbackIds.removeAll()
    }

    /// The Project ID (formerly the SDK key). Native iOS SDK 19.5.0+ has initialize(withProjectId:)
    /// (initialize(withToken:) is deprecated there); 19.4.0 only has initialize(withToken:), which takes
    /// the same value. Looked up at runtime so this builds and runs against both.
    static func initializeGleap(withProjectId projectId: String) {
        let gleapClass: AnyObject = Gleap.self
        let projectIdSelector = NSSelectorFromString("initializeWithProjectId:")
        if gleapClass.responds(to: projectIdSelector) {
            _ = gleapClass.perform(projectIdSelector, with: projectId)
        } else {
            _ = gleapClass.perform(NSSelectorFromString("initializeWithToken:"), with: projectId)
        }
    }

    @objc func initialize(_ call: CAPPluginCall) {
        // The Project ID: projectId, or the former name API_KEY (same value).
        var projectId = call.getString("projectId") ?? ""
        if projectId.isEmpty {
            projectId = call.getString("API_KEY") ?? ""
        }
        guard !projectId.isEmpty else {
            call.reject("Must provide a projectId")
            return
        }
        
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                call.reject("Plugin instance deallocated")
                return
            }

            // Receive configLoaded, which carries the network log settings for the WebView log capture.
            // A delegate the app set natively is kept.
            if Gleap.sharedInstance().delegate == nil {
                Gleap.sharedInstance().delegate = self
            }

            // Before initialize: the SDK starts reading stdout there and skips Capacitor's own
            // console copies only once it knows it runs inside Capacitor.
            Gleap.setApplicationType(CAPACITOR)

            GleapPlugin.initializeGleap(withProjectId: projectId)

            self.registerLogFlushHandler()

            // A reloaded WebView calls initialize again: hand it the config that was already loaded.
            if let logConfig = self.lastLogConfig {
                self.notifyListeners("logConfigLoaded", data: logConfig, retainUntilConsumed: true)
            }

            call.resolve([
                "initialized": true
            ])
        }
    }
    
    // Capture requests: before the native SDK collects the logs for a request, the WebView log capture hands over
    // what it buffers (pushed at most every 500 ms otherwise). The SDK waits at most 500 ms for done; without a
    // flushLogs listener it does not wait.
    private func registerLogFlushHandler() {
        Gleap.setLogFlushHandler { [weak self] done in
            DispatchQueue.main.async {
                guard let self = self, self.hasListeners("flushLogs") else {
                    done()
                    return
                }
                if self.pendingLogFlushes.count >= Self.logFlushPendingMax {
                    let stale = Array(self.pendingLogFlushes.values)
                    self.pendingLogFlushes.removeAll()
                    for staleDone in stale {
                        staleDone()
                    }
                }
                let flushId = UUID().uuidString
                self.pendingLogFlushes[flushId] = done
                self.notifyListeners("flushLogs", data: ["flushId": flushId])
                // An unanswered flush (e.g. the page reloaded) is forgotten; the SDK stopped waiting long before.
                DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in
                    self?.pendingLogFlushes.removeValue(forKey: flushId)
                }
            }
        }
    }
    
    // The WebView log capture handed over what it buffered for the flush with this id.
    @objc func logsFlushed(_ call: CAPPluginCall) {
        let flushId = call.getString("flushId")
        DispatchQueue.main.async { [weak self] in
            if let flushId = flushId, let done = self?.pendingLogFlushes.removeValue(forKey: flushId) {
                done()
            }
            call.resolve()
        }
    }
    
    // Data region & host overrides. All of them must be called before initialize.
    @objc func setRegion(_ call: CAPPluginCall) {
        guard let region = call.options["region"] as? String else {
            call.reject("No region provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setRegion(region)
            call.resolve([
                "region": region
            ])
        }
    }
    
    @objc func setApiUrl(_ call: CAPPluginCall) {
        guard let url = call.options["url"] as? String else {
            call.reject("No url provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setApiUrl(url)
            call.resolve([
                "url": url
            ])
        }
    }
    
    @objc func setWSApiUrl(_ call: CAPPluginCall) {
        guard let url = call.options["url"] as? String else {
            call.reject("No url provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setWSApiUrl(url)
            call.resolve([
                "url": url
            ])
        }
    }
    
    @objc func setRealtimeHost(_ call: CAPPluginCall) {
        guard let host = call.options["host"] as? String else {
            call.reject("No host provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setRealtimeHost(host)
            call.resolve([
                "host": host
            ])
        }
    }
    
    @objc func setFrameUrl(_ call: CAPPluginCall) {
        guard let url = call.options["url"] as? String else {
            call.reject("No url provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setFrameUrl(url)
            call.resolve([
                "url": url
            ])
        }
    }
    
    @objc func setBannerUrl(_ call: CAPPluginCall) {
        guard let url = call.options["url"] as? String else {
            call.reject("No url provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setBannerUrl(url)
            call.resolve([
                "url": url
            ])
        }
    }
    
    @objc func setModalUrl(_ call: CAPPluginCall) {
        guard let url = call.options["url"] as? String else {
            call.reject("No url provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setModalUrl(url)
            call.resolve([
                "url": url
            ])
        }
    }
    
    @objc func identify(_ call: CAPPluginCall) {
        // If userId is empty, then pass back error
        guard let userId = call.options["userId"] as? String else {
            call.reject("Must provide an user ID")
            return;
        }
        
        // Map all values
        let userProperty = GleapUserProperty()
        if (call.getString("name") != nil) {
            userProperty.name = call.getString("name") ?? ""
        }
        if (call.getString("email") != nil) {
            userProperty.email = call.getString("email") ?? ""
        }
        if (call.getDouble("value") != nil) {
            userProperty.value = (call.getDouble("value") ?? 0.0) as NSNumber
        }
        if (call.getString("phone") != nil) {
            userProperty.phone = call.getString("phone") ?? ""
        }
        if (call.getString("plan") != nil) {
            userProperty.plan = call.getString("plan") ?? ""
        }
        if (call.getDouble("sla") != nil) {
            userProperty.sla = (call.getDouble("sla") ?? 0.0) as NSNumber
        }
        if (call.getString("companyName") != nil) {
            userProperty.companyName = call.getString("companyName") ?? ""
        }
        if (call.getString("companyId") != nil) {
            userProperty.companyId = call.getString("companyId") ?? ""
        }
        if (call.getString("avatar") != nil) {
            userProperty.avatar = call.getString("avatar") ?? ""
        }
        if let customData = call.getObject("customData") {
            userProperty.customData = customData
        }
        
        let userHash = call.getString("userHash")
        DispatchQueue.main.async {
            if let userHash = userHash {
                Gleap.identifyContact(userId, andData: userProperty, andUserHash: userHash)
            } else {
                Gleap.identifyContact(userId, andData: userProperty)
            }
            call.resolve([
                "identify": true
            ])
        }
    }
    
    @objc func updateContact(_ call: CAPPluginCall) {
        // Map all values
        let userProperty = GleapUserProperty()
        if let name = call.getString("name") {
            userProperty.name = name
        }
        if let email = call.getString("email") {
            userProperty.email = email
        }
        if let value = call.getDouble("value") {
            userProperty.value = value as NSNumber
        }
        if let phone = call.getString("phone") {
            userProperty.phone = phone
        }
        if let plan = call.getString("plan") {
            userProperty.plan = plan
        }
        if let sla = call.getDouble("sla") {
            userProperty.sla = sla as NSNumber
        }
        if let companyName = call.getString("companyName") {
            userProperty.companyName = companyName
        }
        if let companyId = call.getString("companyId") {
            userProperty.companyId = companyId
        }
        if let avatar = call.getString("avatar") {
            userProperty.avatar = avatar
        }
        if let customData = call.getObject("customData") {
            userProperty.customData = customData
        }
        
        DispatchQueue.main.async {
            Gleap.updateContact(userProperty)
            call.resolve([
                "identify": true
            ])
        }
    }
    
    @objc func clearIdentity(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            Gleap.clearIdentity()
            call.resolve([
                "clearIdentity": true
            ])
        }
    }
    
    // Customer identity: the token is the whole identify (see Gleap.setUserJwt).
    @objc func setUserJwt(_ call: CAPPluginCall) {
        guard let token = call.options["token"] as? String else {
            call.reject("Must provide a token")
            return
        }
        DispatchQueue.main.async {
            Gleap.setUserJwt(token)
            call.resolve()
        }
    }

    // Customer identity: caps how long a signed session stays signed (milliseconds).
    @objc func setSessionDuration(_ call: CAPPluginCall) {
        guard let milliseconds = call.options["milliseconds"] as? NSNumber else {
            call.reject("Must provide milliseconds")
            return
        }
        DispatchQueue.main.async {
            Gleap.setSessionDuration(milliseconds.intValue)
            call.resolve()
        }
    }

    // Customer identity: per-user tokens for API tools; null (NSNull) removes one.
    @objc func setAuthTokens(_ call: CAPPluginCall) {
        guard let tokens = call.options["tokens"] as? [String: Any] else {
            call.reject("Must provide tokens")
            return
        }
        DispatchQueue.main.async {
            Gleap.setAuthTokens(tokens)
            call.resolve()
        }
    }

    // Customer identity: the JS provider answers each userJwtExpired event with userJwtProviderResult. The native
    // SDK keeps the rules (one call at a time, 10 s timeout, 30 s pause after a failure).
    @objc func setUserJwtProviderEnabled(_ call: CAPPluginCall) {
        let enabled = call.getBool("enabled") ?? false
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                call.resolve()
                return
            }
            if !enabled {
                Gleap.setUserJwtProvider(nil)
                let pending = Array(self.pendingUserJwtRequests.values)
                self.pendingUserJwtRequests.removeAll()
                for completion in pending {
                    completion(nil)
                }
                call.resolve()
                return
            }
            Gleap.setUserJwtProvider { [weak self] completion in
                DispatchQueue.main.async {
                    guard let self = self else {
                        completion(nil)
                        return
                    }
                    if self.pendingUserJwtRequests.count >= Self.userJwtPendingMax {
                        let stale = Array(self.pendingUserJwtRequests.values)
                        self.pendingUserJwtRequests.removeAll()
                        for staleCompletion in stale {
                            staleCompletion(nil)
                        }
                    }
                    let requestId = UUID().uuidString
                    self.pendingUserJwtRequests[requestId] = completion
                    self.notifyListeners("userJwtExpired", data: ["requestId": requestId])
                    DispatchQueue.main.asyncAfter(deadline: .now() + Self.userJwtRequestForgetSeconds) { [weak self] in
                        self?.pendingUserJwtRequests.removeValue(forKey: requestId)
                    }
                }
            }
            call.resolve()
        }
    }

    @objc func userJwtProviderResult(_ call: CAPPluginCall) {
        let requestId = call.getString("requestId") ?? ""
        let token = call.getString("token")
        DispatchQueue.main.async { [weak self] in
            if let completion = self?.pendingUserJwtRequests.removeValue(forKey: requestId) {
                completion(token?.isEmpty == false ? token : nil)
            }
            call.resolve()
        }
    }

    @objc func getIdentity(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            // The user fields only, as on Android and web: never the session's credentials (gleapId, gleapHash),
            // and userId is "" for a guest.
            var identity: [String: Any] = [:]
            let session: [AnyHashable: Any] = Gleap.getIdentity()
            for (key, value) in session {
                guard let key = key as? String, key != "gleapId", key != "gleapHash", !(value is NSNull) else {
                    continue
                }
                identity[key] = value
            }
            identity["userId"] = identity["userId"] as? String ?? ""
            call.resolve([
                "identity": identity
            ])
        }
    }
    
    @objc func isUserIdentified(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve([
                "isUserIdentified": Gleap.isUserIdentified()
            ])
        }
    }
    
    @objc func disableConsoleLogOverwrite(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            // The plugin's JavaScript restores the WebView console; drop what it attached so far.
            self?.webViewConsoleLogsDisabled = true
            Gleap.attachExternalData(["consoleLog": [Any]()])
            call.resolve([
                "consoleLogDisabled": true
            ])
        }
    }
    
    // Network requests made inside the WebView (fetch / XMLHttpRequest), recorded by the plugin's
    // JavaScript. Each call replaces the previous list; the SDK merges and sanitizes them.
    @objc func attachNetworkLogs(_ call: CAPPluginCall) {
        let logs = call.options["logs"] as? [Any] ?? []
        DispatchQueue.main.async {
            Gleap.attachExternalData(["networkLogs": logs])
            call.resolve([
                "networkLogsAttached": true
            ])
        }
    }
    
    // Console output of the WebView, recorded by the plugin's JavaScript. Each call replaces the previous list.
    @objc func attachConsoleLogs(_ call: CAPPluginCall) {
        let logs = call.options["logs"] as? [Any] ?? []
        DispatchQueue.main.async { [weak self] in
            if self?.webViewConsoleLogsDisabled == true {
                call.resolve([
                    "consoleLogsAttached": false
                ])
                return
            }
            Gleap.attachExternalData(["consoleLog": logs])
            call.resolve([
                "consoleLogsAttached": true
            ])
        }
    }
    
    @objc func enableDebugConsoleLog(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            Gleap.enableDebugConsoleLog()
            call.resolve([
                "debugConsoleLogEnabled": true
            ])
        }
    }
    
    @objc func log(_ call: CAPPluginCall) {
        guard let message = call.options["message"] as? String else {
            call.reject("Must provide a log message")
            return
        }
        
        var logLevel = INFO
        switch call.getString("logLevel") ?? "INFO" {
        case "WARNING":
            logLevel = WARNING
        case "ERROR":
            logLevel = ERROR
        default:
            logLevel = INFO
        }
        
        DispatchQueue.main.async {
            Gleap.log(message, with: logLevel)
            call.resolve([
                "logged": true
            ])
        }
    }
    
    @objc func showSurvey(_ call: CAPPluginCall) {
        guard let surveyId = call.options["surveyId"] as? String else {
            call.reject("Must provide a surveyId")
            return
        }
        
        var surveyFormat = SURVEY
        if call.getString("format") == "survey_full" {
            surveyFormat = SURVEY_FULL
        }
        
        DispatchQueue.main.async {
            Gleap.showSurvey(surveyId, andFormat: surveyFormat)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func attachCustomData(_ call: CAPPluginCall) {
        guard let data = call.getObject("data") else {
            call.reject("Must provide data")
            return
        }
        DispatchQueue.main.async {
            Gleap.attachCustomData(data)
            call.resolve([
                "attachedCustomData": true
            ])
        }
    }
    
    @objc func setNetworkLogsBlacklist(_ call: CAPPluginCall) {
        guard let blacklist = call.options["blacklist"] as? [String] else {
            call.reject("Must provide a blacklist array")
            return
        }
        DispatchQueue.main.async {
            Gleap.setNetworkLogsBlacklist(blacklist)
            call.resolve([
                "blacklistSet": true
            ])
        }
    }
    
    @objc func setNetworkLogPropsToIgnore(_ call: CAPPluginCall) {
        guard let propsToIgnore = call.options["propsToIgnore"] as? [String] else {
            call.reject("Must provide a propsToIgnore array")
            return
        }
        DispatchQueue.main.async {
            Gleap.setNetworkLogPropsToIgnore(propsToIgnore)
            call.resolve([
                "propsToIgnoreSet": true
            ])
        }
    }
    
    @objc func setEnvDataPropsToIgnore(_ call: CAPPluginCall) {
        guard let propsToIgnore = call.options["propsToIgnore"] as? [String] else {
            call.reject("Must provide a propsToIgnore array")
            return
        }
        DispatchQueue.main.async {
            Gleap.setEnvDataPropsToIgnore(propsToIgnore)
            call.resolve([
                "envDataPropsToIgnoreSet": true
            ])
        }
    }
    
    @objc func setTags(_ call: CAPPluginCall) {
        guard let tags = call.options["tags"] as? [String] else {
            call.reject("Must provide a tag array")
            return
        }
        DispatchQueue.main.async {
            Gleap.setTags(tags)
            call.resolve([
                "tagsSet": true
            ])
        }
    }
    
    @objc func setCustomData(_ call: CAPPluginCall) {
        guard let key = call.options["key"] as? String else {
            call.reject("Must provide a data key")
            return
        }
        guard let value = call.options["value"] as? String else {
            call.reject("Must provide a data value")
            return
        }
        DispatchQueue.main.async {
            Gleap.setCustomData(value, forKey: key)
            call.resolve([
                "setCustomData": true
            ])
        }
    }

    @objc func registerAgentTool(_ call: CAPPluginCall) {
        guard let name = call.options["name"] as? String else {
            call.reject("Must provide a name")
            return
        }

        DispatchQueue.main.async { [weak self] in
            // Executions round-trip to JS via the agentToolExecution event and sendAgentToolResult.
            Gleap.registerAgentTool(name, handler: { [weak self] (params, completion) in
                DispatchQueue.main.async {
                    guard let self = self else {
                        completion("")
                        return
                    }
                    if self.pendingAgentToolExecutions.count >= Self.agentToolPendingMax {
                        let stale = Array(self.pendingAgentToolExecutions.values)
                        self.pendingAgentToolExecutions.removeAll()
                        for staleCompletion in stale {
                            staleCompletion("")
                        }
                    }
                    let executionId = UUID().uuidString
                    self.pendingAgentToolExecutions[executionId] = completion

                    self.notifyListeners("agentToolExecution", data: [
                        "executionId": executionId,
                        "name": name,
                        "params": params
                    ])

                    DispatchQueue.main.asyncAfter(deadline: .now() + Self.agentToolRequestForgetSeconds) { [weak self] in
                        if let stale = self?.pendingAgentToolExecutions.removeValue(forKey: executionId) {
                            stale("")
                        }
                    }
                }
            })
            call.resolve()
        }
    }

    @objc func sendAgentToolResult(_ call: CAPPluginCall) {
        guard let executionId = call.options["executionId"] as? String else {
            call.reject("Must provide an executionId")
            return
        }
        let result = call.options["result"] as? String ?? ""

        DispatchQueue.main.async { [weak self] in
            if let completion = self?.pendingAgentToolExecutions.removeValue(forKey: executionId) {
                completion(result)
            }
            call.resolve()
        }
    }
    
    @objc func setTicketAttribute(_ call: CAPPluginCall) {
        guard let key = call.options["key"] as? String else {
            call.reject("Must provide a data key")
            return
        }
        guard let value = call.options["value"] as? String else {
            call.reject("Must provide a data value")
            return
        }
        DispatchQueue.main.async {
            Gleap.setTicketAttributeWithKey(key, value: value)
            call.resolve([
                "setTicketAttribute": true
            ])
        }
    }

    @objc func unsetTicketAttribute(_ call: CAPPluginCall) {
        guard let key = call.options["key"] as? String else {
            call.reject("Must provide a data key")
            return
        }
        DispatchQueue.main.async {
            Gleap.unsetTicketAttribute(withKey: key)
            call.resolve([
                "unsetTicketAttribute": true
            ])
        }
    }

    @objc func clearTicketAttributes(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            Gleap.clearTicketAttributes()
            call.resolve([
                "clearTicketAttributes": true
            ])
        }
    }

    @objc func removeCustomData(_ call: CAPPluginCall) {
        guard let key = call.options["key"] as? String else {
            call.reject("Must provide a data key")
            return
        }
        DispatchQueue.main.async {
            Gleap.removeCustomData(forKey: key)
            call.resolve([
                "removedCustomData": true
            ])
        }
    }
    
    @objc func clearCustomData(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            Gleap.clearCustomData()
            call.resolve([
                "clearedCustomData": true
            ])
        }
    }
    
    @objc func preFillForm(_ call: CAPPluginCall) {
        guard let data = call.getObject("data") else {
            call.reject("Must provide data")
            return
        }
        DispatchQueue.main.async {
            Gleap.preFillForm(data)
            call.resolve([
                "preFilledForm": true
            ])
        }
    }
    
    @objc func trackEvent(_ call: CAPPluginCall) {
        guard let eventName = call.options["name"] as? String else {
            call.reject("No event log subject provided")
            return
        }
        let eventData = call.getObject("data")
        DispatchQueue.main.async {
            if let eventData = eventData {
                Gleap.trackEvent(eventName, withData: eventData)
            } else {
                Gleap.trackEvent(eventName)
            }
            call.resolve([
                "loggedEvent": true
            ])
        }
    }
    
    @objc func trackPage(_ call: CAPPluginCall) {
        guard let pageName = call.options["pageName"] as? String else {
            call.reject("No page name provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.trackEvent("pageView", withData: [
                "page": pageName
            ])
            call.resolve([
                "trackedPage": true
            ])
        }
    }
    
    @objc func addAttachment(_ call: CAPPluginCall) {
        guard let base64data = call.options["base64data"] as? String else {
            call.reject("No base64 file data provided")
            return
        }
        guard let name = call.options["name"] as? String else {
            call.reject("No file name provided")
            return
        }
        let trimmed = base64data.trimmingCharacters(in: .whitespacesAndNewlines)
        let strippedBase64: String
        if trimmed.lowercased().hasPrefix("data:") {
            guard let commaIndex = trimmed.firstIndex(of: ",") else {
                call.reject("Invalid file data")
                return
            }
            strippedBase64 = String(trimmed[trimmed.index(after: commaIndex)...])
        } else {
            strippedBase64 = trimmed
        }
        guard !strippedBase64.isEmpty,
              let fileData = Data(base64Encoded: strippedBase64, options: .ignoreUnknownCharacters),
              !fileData.isEmpty else {
            call.reject("Invalid file data")
            return
        }
        DispatchQueue.main.async {
            Gleap.addAttachment(with: fileData, andName: name)
            call.resolve([
                "attachmentAdded": true
            ])
        }
    }
    
    @objc func setDisableInAppNotifications(_ call: CAPPluginCall) {
        let disableInAppNotifications = call.getBool("disableInAppNotifications") ?? false
        DispatchQueue.main.async {
            Gleap.setDisableInAppNotifications(disableInAppNotifications)
            call.resolve([
                "inAppNotificationsDisabled": true
            ])
        }
    }
    
    @objc func setDisableEnvData(_ call: CAPPluginCall) {
        let disableEnvData = call.getBool("disableEnvData") ?? false
        DispatchQueue.main.async {
            Gleap.setDisableEnvData(disableEnvData)
            call.resolve([
                "envDataDisabled": true
            ])
        }
    }
    
    @objc func setColorScheme(_ call: CAPPluginCall) {
        guard let colorScheme = call.options["colorScheme"] as? String else {
            call.reject("No colorScheme provided")
            return
        }
        let lightBackgroundColor = call.getString("lightBackgroundColor")
        let darkBackgroundColor = call.getString("darkBackgroundColor")
        DispatchQueue.main.async {
            // Missing colors fall back to the dashboard setting / the SDK defaults
            Gleap.setColorScheme(colorScheme, lightBackgroundColor: lightBackgroundColor, darkBackgroundColor: darkBackgroundColor)
            call.resolve([
                "colorScheme": colorScheme
            ])
        }
    }
    
    // Enables or disables screenshots and screen recordings for capture requests.
    @objc func setCaptureEnabled(_ call: CAPPluginCall) {
        guard let enabled = call.getBool("enabled") else {
            call.reject("No enabled value provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setCaptureEnabled(enabled)
            call.resolve([
                "captureEnabled": enabled
            ])
        }
    }
    
    // Enables or disables sending the app's logs for capture requests.
    @objc func setRemoteLogCollectionEnabled(_ call: CAPPluginCall) {
        guard let enabled = call.getBool("enabled") else {
            call.reject("No enabled value provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setRemoteLogCollectionEnabled(enabled)
            call.resolve([
                "remoteLogCollectionEnabled": enabled
            ])
        }
    }
    
    @objc func showFeedbackButton(_ call: CAPPluginCall) {
        let showFeedbackButton = call.getBool("show") ?? false
        DispatchQueue.main.async {
            Gleap.showFeedbackButton(showFeedbackButton)
            call.resolve([
                "feedbackButtonShown": true
            ])
        }
    }
    
    @objc func removeAllAttachments(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            Gleap.removeAllAttachments()
            call.resolve([
                "allAttachmentsRemoved": true
            ])
        }
    }
    
    @objc func sendSilentCrashReport(_ call: CAPPluginCall) {
        let dataExclusion = call.getObject("dataExclusion") ?? [:]
        let severity = call.getString("severity") ?? "low"
        
        guard let description = call.options["description"] as? String else {
            call.reject("No silent bug report description provided")
            return
        }
        
        var severityType = MEDIUM
        if severity == "HIGH" {
            severityType = HIGH
        } else if severity == "MEDIUM" {
            severityType = MEDIUM
        } else {
            severityType = LOW
        }
        
        DispatchQueue.main.async {
            Gleap.sendSilentCrashReport(with: description, andSeverity: severityType, andDataExclusion: dataExclusion) { success in
                call.resolve([
                    "sentSilentBugReport": success
                ])
            }
        }
    }
    
    @objc func setEventCallback(_ call: CAPPluginCall) {
        call.keepAlive = true
        guard let callbackId = call.callbackId else {
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                return
            }
            self.eventCallbackIds.insert(callbackId)
            Gleap.sharedInstance().delegate = self
        }
    }

    @objc func open(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            Gleap.open()
            call.resolve([
                "openedWidget": true
            ])
        }
    }
    
    @objc func openChecklists(_ call: CAPPluginCall) {
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openChecklists(showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func openChecklist(_ call: CAPPluginCall) {
        let checklistId = call.getString("checklistId") ?? ""
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openChecklist(checklistId, andShowBackButton: showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func startChecklist(_ call: CAPPluginCall) {
        let outboundId = call.getString("outboundId") ?? ""
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.startChecklist(outboundId, andShowBackButton: showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func openNews(_ call: CAPPluginCall) {
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openNews(showBackButton)
            call.resolve([
                "openedNews": true
            ])
        }
    }
    
    @objc func openNewsArticle(_ call: CAPPluginCall) {
        let articleId = call.getString("articleId") ?? ""
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openNewsArticle(articleId, andShowBackButton: showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func openHelpCenter(_ call: CAPPluginCall) {
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openHelpCenter(showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func askAI(_ call: CAPPluginCall) {
        let question = call.getString("question") ?? ""
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.askAI(question, andShowBackButton: showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func openHelpCenterArticle(_ call: CAPPluginCall) {
        let articleId = call.getString("articleId") ?? ""
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openHelpCenterArticle(articleId, andShowBackButton: showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func openHelpCenterCollection(_ call: CAPPluginCall) {
        let collectionId = call.getString("collectionId") ?? ""
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openHelpCenterCollection(collectionId, andShowBackButton: showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func searchHelpCenter(_ call: CAPPluginCall) {
        let term = call.getString("term") ?? ""
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.searchHelpCenter(term, andShowBackButton: showBackButton)
            call.resolve([
                "opened": true
            ])
        }
    }
    
    @objc func openFeatureRequests(_ call: CAPPluginCall) {
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openFeatureRequests(showBackButton)
            call.resolve([
                "openedFeatureRequests": true
            ])
        }
    }
    
    @objc func close(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            Gleap.close()
            call.resolve([
                "closedWidget": true
            ])
        }
    }
    
    @objc func isOpened(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve([
                "isOpened": Gleap.isOpened()
            ])
        }
    }
    
    @objc func getBannerHeight(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve([
                "height": Double(Gleap.bannerHeight())
            ])
        }
    }
    
    @objc func startBot(_ call: CAPPluginCall) {
        let botId = call.getString("botId") ?? ""
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.startBot(botId, showBackButton: showBackButton)
            call.resolve([
                "startedBot": true
            ])
        }
    }
    
    @objc func startClassicForm(_ call: CAPPluginCall) {
        let formId = call.getString("formId") ?? "bugreporting"
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.startClassicForm(formId, showBackButton: showBackButton)
            call.resolve([
                "classicFormStarted": true
            ])
        }
    }
    
    @objc func startConversation(_ call: CAPPluginCall) {
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.startConversation(showBackButton)
            call.resolve([
                "conversationStarted": true
            ])
        }
    }
    
    @objc func openConversations(_ call: CAPPluginCall) {
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.openConversations(showBackButton)
            call.resolve([
                "conversationsOpened": true
            ])
        }
    }
    
    // The name the plugin's TypeScript API uses for opening the conversations tab.
    @objc func openConversation(_ call: CAPPluginCall) {
        openConversations(call)
    }
    
    // Emailed protected file link (`gleapFile` query parameter). The SDK opens the conversation
    // once a verified identify (user hash) gave the session file access.
    @objc func openProtectedFileFromUrl(_ call: CAPPluginCall) {
        guard let urlString = call.getString("url") else {
            call.reject("No url provided")
            return
        }
        
        // A string that is no URL carries no file reference.
        guard let url = URL(string: urlString) else {
            call.resolve([
                "opened": false
            ])
            return
        }
        
        DispatchQueue.main.async {
            let opened = Gleap.openProtectedFile(from: url)
            call.resolve([
                "opened": opened
            ])
        }
    }
    
    @objc func startFeedbackFlow(_ call: CAPPluginCall) {
        let feedbackFlow = call.getString("feedbackFlow") ?? "bugreporting"
        let showBackButton = call.getBool("showBackButton") ?? true
        DispatchQueue.main.async {
            Gleap.startFeedbackFlow(feedbackFlow, showBackButton: showBackButton)
            call.resolve([
                "startedFeedbackFlow": true
            ])
        }
    }
    
    @objc func setNotificationContainerOffset(_ call: CAPPluginCall) {
        let x = call.getInt("x") ?? 0
        let y = call.getInt("y") ?? 0
        DispatchQueue.main.async {
            Gleap.setNotificationContainerOffsetX(Int32(x), y: Int32(y))
            call.resolve([
                "notificationContainerOffsetSet": true
            ])
        }
    }
    
    @objc func setLanguage(_ call: CAPPluginCall) {
        guard let languageCode = call.options["languageCode"] as? String else {
            call.reject("No language provided")
            return
        }
        DispatchQueue.main.async {
            Gleap.setLanguage(languageCode)
            call.resolve([
                "setLanguage": languageCode
            ])
        }
    }
    
    func notifyEventUpdate(name: String, data: Any?) {
        notifyEventUpdate(name: name, data: data, shareToken: nil)
    }
    
    func notifyEventUpdate(name: String, data: Any?, shareToken: String?) {
        var eventData: PluginCallResultData = [
            "name": name
        ]
        if let data = data {
            eventData["data"] = data
        }
        if let shareToken = shareToken {
            eventData["shareToken"] = shareToken
        }
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                return
            }
            for id in self.eventCallbackIds {
                if let call = self.bridge?.savedCall(withID: id) {
                    call.resolve(eventData)
                }
            }
        }
    }
    
    public func customActionCalled(_ customAction: String, withShareToken shareToken: String?) {
        notifyEventUpdate(name: "custom-action-called", data: customAction, shareToken: shareToken)
    }
    
    public func widgetClosed() {
        notifyEventUpdate(name: "widget-closed", data: nil)
    }
    
    public func initialized() {
        notifyEventUpdate(name: "initialized", data: nil)
    }
    
    public func configLoaded(_ config: [AnyHashable : Any]) {
        // Only what the WebView log capture needs: whether network logs are on, and the redaction rules.
        let logConfig: [String: Any] = [
            "enableNetworkLogs": (config["enableNetworkLogs"] as? Bool) ?? false,
            "networkLogPropsToIgnore": (config["networkLogPropsToIgnore"] as? [String]) ?? [],
            "networkLogBlacklist": (config["networkLogBlacklist"] as? [String]) ?? []
        ]
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                return
            }
            self.lastLogConfig = logConfig
            self.notifyListeners("logConfigLoaded", data: logConfig, retainUntilConsumed: true)
        }
    }
    
    public func widgetOpened() {
        notifyEventUpdate(name: "widget-opened", data: nil)
    }

    public func notificationCountUpdated(_ count: Int32) {
        notifyEventUpdate(name: "notification-count-updated", data: count)
    }

    public func bannerHeightChanged(_ height: CGFloat) {
        notifyEventUpdate(name: "banner-height-changed", data: Double(height))
    }
    
    public func onToolExecution(_ toolExecution: [AnyHashable : Any]) {
        notifyEventUpdate(name: "tool-execution", data: toolExecution)
    }
    
    public func feedbackFlowStarted(_ feedbackAction: [AnyHashable : Any]) {
        notifyEventUpdate(name: "flow-started", data: feedbackAction)
    }
    
    public func feedbackSent(_ data: [AnyHashable : Any]) {
        notifyEventUpdate(name: "feedback-sent", data: data)
    }
    
    public func outboundSent(_ data: [AnyHashable : Any]) {
        notifyEventUpdate(name: "outbound-sent", data: data)
    }
    
    // GleapDelegate declares feedbackSendingFailed: with the error data; the SDK never calls a
    // variant without it.
    public func feedbackSendingFailed(_ data: [AnyHashable : Any]) {
        notifyEventUpdate(name: "error-while-sending", data: nil)
    }
    
    public func registerPushMessageGroup(_ pushMessageGroup: String) {
        notifyEventUpdate(name: "register-pushmessage-group", data: pushMessageGroup)
    }
    
    public func unregisterPushMessageGroup(_ pushMessageGroup: String) {
        notifyEventUpdate(name: "unregister-pushmessage-group", data: pushMessageGroup)
    }
}
