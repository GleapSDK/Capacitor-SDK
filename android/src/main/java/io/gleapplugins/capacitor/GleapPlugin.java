package io.gleapplugins.capacitor;

import android.Manifest;
import android.app.Activity;
import android.app.Application;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import io.gleap.APPLICATIONTYPE;
import io.gleap.Gleap;
import io.gleap.GleapLogFlushHandler;
import io.gleap.GleapLogLevel;
import io.gleap.GleapNotInitialisedException;
import io.gleap.GleapSessionProperties;
import io.gleap.GleapUserJwtProvider;
import io.gleap.SurveyType;
import io.gleap.callbacks.AiToolExecutedCallback;
import io.gleap.callbacks.GleapAgentToolHandler;
import io.gleap.callbacks.GleapAgentToolResultCallback;
import io.gleap.callbacks.InitializedCallback;
import io.gleap.callbacks.ConfigLoadedCallback;
import io.gleap.callbacks.CustomActionCallback;
import io.gleap.callbacks.FeedbackFlowStartedCallback;
import io.gleap.callbacks.FeedbackSendingFailedCallback;
import io.gleap.callbacks.FeedbackSentCallback;
import io.gleap.callbacks.OutboundSentCallback;
import io.gleap.callbacks.RegisterPushMessageGroupCallback;
import io.gleap.callbacks.UnRegisterPushMessageGroupCallback;
import io.gleap.callbacks.WidgetClosedCallback;
import io.gleap.callbacks.WidgetOpenedCallback;
import io.gleap.callbacks.BannerHeightChangedCallback;
import io.gleap.callbacks.NotificationUnreadCountUpdatedCallback;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(
    name = "Gleap",
    permissions = {
        @Permission(strings = { Manifest.permission.ACCESS_NETWORK_STATE }, alias = "network"),
        @Permission(strings = { Manifest.permission.INTERNET }, alias = "internet")
    }
)
public class GleapPlugin extends Plugin {

    private Gleap implementation;
    private final Map<String, GleapAgentToolResultCallback> pendingAgentToolExecutions = new ConcurrentHashMap<>();
    // setUserJwtProvider: the native SDK's token requests waiting for the JS provider.
    private final Map<String, GleapUserJwtProvider.Callback> pendingUserJwtRequests = new ConcurrentHashMap<>();
    // The native SDK stops waiting for a token after 10 s; an unanswered request is forgotten a little later.
    private static final long USER_JWT_REQUEST_FORGET_MS = 15000;
    // The native SDK asks one token at a time, so more than a few pending requests are stale ones.
    private static final int USER_JWT_PENDING_MAX = 16;
    private static final int AGENT_TOOL_PENDING_MAX = 64;
    private static final long AGENT_TOOL_REQUEST_FORGET_MS = 120000;
    private static final int LOG_FLUSH_PENDING_MAX = 32;
    // Network log settings from the last loaded config, for the WebView log capture.
    private volatile JSObject lastLogConfig;
    // Set by disableConsoleLogOverwrite: WebView console logs are no longer attached.
    private volatile boolean webViewConsoleLogsDisabled = false;
    // Capture requests: log flushes the native SDK waits for (at most 500 ms) until the WebView log capture handed
    // over what it buffers, by flush id.
    private final Map<String, Runnable> pendingLogFlushes = new ConcurrentHashMap<>();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    // An unanswered flush (e.g. the page reloaded) is forgotten after this; the SDK stopped waiting long before.
    private static final long LOG_FLUSH_FORGET_MS = 1000;

    @Override
    public void load() {
        implementation = Gleap.getInstance();
        // The loaded config only feeds the WebView log capture; like on iOS, setEventCallback gets no event for it.
        implementation.setConfigLoadedCallback(
            new ConfigLoadedCallback() {
                @Override
                public void configLoaded(JSONObject jsonObject) {
                    notifyLogConfig(jsonObject);
                }
            }
        );
    }

    /**
     * Sends the network log settings of the loaded config to the WebView log capture.
     */
    private void notifyLogConfig(JSONObject config) {
        JSObject logConfig = new JSObject();
        logConfig.put("enableNetworkLogs", config != null && config.optBoolean("enableNetworkLogs", false));
        logConfig.put("networkLogPropsToIgnore", stringArray(config, "networkLogPropsToIgnore"));
        logConfig.put("networkLogBlacklist", stringArray(config, "networkLogBlacklist"));
        lastLogConfig = logConfig;
        notifyListeners("logConfigLoaded", logConfig, true);
    }

    private static JSONArray stringArray(JSONObject config, String key) {
        JSONArray result = new JSONArray();
        JSONArray values = config != null ? config.optJSONArray(key) : null;
        if (values != null) {
            for (int i = 0; i < values.length(); i++) {
                Object value = values.opt(i);
                if (value instanceof String) {
                    result.put(value);
                }
            }
        }
        return result;
    }

    @Override
    protected void handleOnDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        for (Runnable done : pendingLogFlushes.values()) {
            try {
                done.run();
            } catch (Exception ignore) {}
        }
        pendingLogFlushes.clear();
        for (GleapUserJwtProvider.Callback callback : pendingUserJwtRequests.values()) {
            try {
                callback.onToken(null);
            } catch (Exception ignore) {}
        }
        pendingUserJwtRequests.clear();
        for (GleapAgentToolResultCallback callback : pendingAgentToolExecutions.values()) {
            try {
                callback.onResult("");
            } catch (Exception ignore) {}
        }
        pendingAgentToolExecutions.clear();
        super.handleOnDestroy();
    }

    private Application getApplicationContextSafe() {
        Activity activity = getActivity();
        if (activity != null && activity.getApplication() != null) {
            return activity.getApplication();
        }
        Context context = getContext();
        if (context != null) {
            Context appContext = context.getApplicationContext();
            if (appContext instanceof Application) {
                return (Application) appContext;
            }
        }
        return null;
    }

    private Context getAppContextSafe() {
        Activity activity = getActivity();
        if (activity != null && activity.getApplicationContext() != null) {
            return activity.getApplicationContext();
        }
        Context context = getContext();
        return context != null ? context.getApplicationContext() : null;
    }

    private static boolean getBoolOrDefault(PluginCall call, String key, boolean defaultValue) {
        Boolean value = call.getBoolean(key);
        return value != null ? value : defaultValue;
    }

    private static int getIntOrDefault(PluginCall call, String key, int defaultValue) {
        Integer value = call.getInt(key);
        return value != null ? value : defaultValue;
    }

    @PluginMethod
    public void initialize(PluginCall call) {
        // The Project ID: projectId, or the former name API_KEY (same value).
        String projectId = call.getString("projectId");
        if (projectId == null || projectId.isEmpty()) {
            projectId = call.getString("API_KEY");
        }

        if (projectId == null || projectId.isEmpty()) {
            call.reject("Must provide a projectId");
            return;
        }

        Application application = getApplicationContextSafe();
        if (application == null) {
            call.reject("Application context is not available");
            return;
        }

        // Set the application type before initialize so the SDK knows it runs inside Capacitor from the start.
        Gleap.getInstance().setApplicationType(APPLICATIONTYPE.CAPACITOR);

        // Gleap.initialize(String, Application) takes the Project ID (formerly the SDK key).
        Gleap.initialize(projectId, application);

        registerLogFlushHandler();

        // A reloaded WebView calls initialize again: hand it the config that was already loaded.
        JSObject logConfig = lastLogConfig;
        if (logConfig != null) {
            notifyListeners("logConfigLoaded", logConfig, true);
        }

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("initialized", true);
        call.resolve(ret);
    }

    /**
     * Capture requests: before the native SDK collects the logs for a request, the WebView log capture hands over
     * what it buffers (pushed at most every 500 ms otherwise). The SDK calls this on the main thread and waits at
     * most 500 ms for done; without a flushLogs listener it does not wait.
     */
    private void registerLogFlushHandler() {
        try {
            implementation.setLogFlushHandler(
                new GleapLogFlushHandler() {
                    @Override
                    public void onFlushRequested(Runnable done) {
                        requestLogFlush(done);
                    }
                }
            );
        } catch (Exception | LinkageError ex) {
            System.out.println(ex);
        }
    }

    private void requestLogFlush(Runnable done) {
        if (done == null) {
            return;
        }
        if (!hasListeners("flushLogs")) {
            done.run();
            return;
        }
        if (pendingLogFlushes.size() >= LOG_FLUSH_PENDING_MAX) {
            for (Runnable staleDone : pendingLogFlushes.values()) {
                try {
                    staleDone.run();
                } catch (Exception ignore) {}
            }
            pendingLogFlushes.clear();
        }
        final String flushId = UUID.randomUUID().toString();
        pendingLogFlushes.put(flushId, done);
        try {
            JSObject data = new JSObject();
            data.put("flushId", flushId);
            notifyListeners("flushLogs", data);
        } catch (Exception ex) {
            finishLogFlush(flushId);
            return;
        }
        mainHandler.postDelayed(
            new Runnable() {
                @Override
                public void run() {
                    pendingLogFlushes.remove(flushId);
                }
            },
            LOG_FLUSH_FORGET_MS
        );
    }

    private void finishLogFlush(String flushId) {
        if (flushId == null) {
            return;
        }
        Runnable done = pendingLogFlushes.remove(flushId);
        if (done != null) {
            try {
                done.run();
            } catch (Exception ignore) {}
        }
    }

    /**
     * The WebView log capture handed over what it buffered for the flush with this id.
     */
    @PluginMethod
    public void logsFlushed(PluginCall call) {
        finishLogFlush(call.getString("flushId"));
        call.resolve();
    }

    // Data region & host overrides. All of them must be called before initialize.
    @PluginMethod
    public void setRegion(PluginCall call) {
        if (!call.getData().has("region")) {
            call.reject("No region provided");
            return;
        }

        String region = call.getString("region");
        implementation.setRegion(region);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("region", region);
        call.resolve(ret);
    }

    @PluginMethod
    public void setApiUrl(PluginCall call) {
        if (!call.getData().has("url")) {
            call.reject("No url provided");
            return;
        }

        String url = call.getString("url");
        implementation.setApiUrl(url);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("url", url);
        call.resolve(ret);
    }

    @PluginMethod
    public void setWSApiUrl(PluginCall call) {
        if (!call.getData().has("url")) {
            call.reject("No url provided");
            return;
        }

        String url = call.getString("url");
        implementation.setWSApiUrl(url);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("url", url);
        call.resolve(ret);
    }

    @PluginMethod
    public void setRealtimeHost(PluginCall call) {
        if (!call.getData().has("host")) {
            call.reject("No host provided");
            return;
        }

        String host = call.getString("host");
        implementation.setRealtimeHost(host);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("host", host);
        call.resolve(ret);
    }

    @PluginMethod
    public void setFrameUrl(PluginCall call) {
        if (!call.getData().has("url")) {
            call.reject("No url provided");
            return;
        }

        String url = call.getString("url");
        implementation.setFrameUrl(url);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("url", url);
        call.resolve(ret);
    }

    @PluginMethod
    public void setBannerUrl(PluginCall call) {
        if (!call.getData().has("url")) {
            call.reject("No url provided");
            return;
        }

        String url = call.getString("url");
        implementation.setBannerUrl(url);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("url", url);
        call.resolve(ret);
    }

    @PluginMethod
    public void setModalUrl(PluginCall call) {
        if (!call.getData().has("url")) {
            call.reject("No url provided");
            return;
        }

        String url = call.getString("url");
        implementation.setModalUrl(url);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("url", url);
        call.resolve(ret);
    }

    @PluginMethod
    public void identify(PluginCall call) {
        // If userId is empty, then pass back error
        if (!call.getData().has("userId")) {
            call.reject("You must provide an user ID");
            return;
        }

        GleapSessionProperties sessionProperties = new GleapSessionProperties();
        if (call.getData().has("email")) {
            sessionProperties.setEmail(call.getString("email"));
        }
        if (call.getData().has("name")) {
            sessionProperties.setName(call.getString("name"));
        }
        if (call.getData().has("phone")) {
            sessionProperties.setPhone(call.getString("phone"));
        }
        if (call.getData().has("plan")) {
            sessionProperties.setPlan(call.getString("plan"));
        }
        if (call.getData().has("companyName")) {
            sessionProperties.setCompanyName(call.getString("companyName"));
        }
        if (call.getData().has("avatar")) {
            sessionProperties.setAvatar(call.getString("avatar"));
        }
        Double sla = call.getDouble("sla");
        if (sla != null) {
            sessionProperties.setSla(sla);
        }
        if (call.getData().has("companyId")) {
            sessionProperties.setCompanyId(call.getString("companyId"));
        }
        Double value = call.getDouble("value");
        if (value != null) {
            sessionProperties.setValue(value);
        }
        if (call.getData().has("userHash")) {
            sessionProperties.setHash(call.getString("userHash"));
        }
        JSObject customData = call.getObject("customData");
        if (customData != null) {
            sessionProperties.setCustomData(customData);
        }

        String userId = call.getString("userId");
        implementation.identifyContact(userId, sessionProperties);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("identify", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void updateContact(PluginCall call) {
        GleapSessionProperties sessionProperties = new GleapSessionProperties();
        if (call.getData().has("email")) {
            sessionProperties.setEmail(call.getString("email"));
        }
        if (call.getData().has("name")) {
            sessionProperties.setName(call.getString("name"));
        }
        if (call.getData().has("phone")) {
            sessionProperties.setPhone(call.getString("phone"));
        }
        if (call.getData().has("plan")) {
            sessionProperties.setPlan(call.getString("plan"));
        }
        if (call.getData().has("companyName")) {
            sessionProperties.setCompanyName(call.getString("companyName"));
        }
        if (call.getData().has("avatar")) {
            sessionProperties.setAvatar(call.getString("avatar"));
        }
        Double sla = call.getDouble("sla");
        if (sla != null) {
            sessionProperties.setSla(sla);
        }
        if (call.getData().has("companyId")) {
            sessionProperties.setCompanyId(call.getString("companyId"));
        }
        Double value = call.getDouble("value");
        if (value != null) {
            sessionProperties.setValue(value);
        }
        JSObject customData = call.getObject("customData");
        if (customData != null) {
            sessionProperties.setCustomData(customData);
        }

        implementation.updateContact(sessionProperties);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("identify", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearIdentity(PluginCall call) {
        // Clear User Identity in Gleap
        implementation.clearIdentity();

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("clearIdentity", true);
        call.resolve(ret);
    }

    /**
     * Customer identity: the token is the whole identify (see Gleap.getInstance().setUserJwt).
     */
    @PluginMethod
    public void setUserJwt(PluginCall call) {
        String token = call.getString("token");
        if (token == null) {
            call.reject("Must provide a token");
            return;
        }
        Gleap.getInstance().setUserJwt(token);
        call.resolve();
    }

    /**
     * Customer identity: caps how long a signed session stays signed (milliseconds).
     */
    @PluginMethod
    public void setSessionDuration(PluginCall call) {
        Double milliseconds = call.getDouble("milliseconds");
        if (milliseconds == null) {
            call.reject("Must provide milliseconds");
            return;
        }
        Gleap.getInstance().setSessionDuration(milliseconds.longValue());
        call.resolve();
    }

    /**
     * Customer identity: per-user tokens for API tools; a null value removes one.
     */
    @PluginMethod
    public void setAuthTokens(PluginCall call) {
        JSObject tokens = call.getObject("tokens");
        if (tokens == null) {
            call.reject("Must provide tokens");
            return;
        }
        Map<String, String> map = new HashMap<>();
        Iterator<String> names = tokens.keys();
        while (names.hasNext()) {
            String name = names.next();
            Object value = tokens.opt(name);
            if (value == null || value == JSONObject.NULL) {
                map.put(name, null);
            } else if (value instanceof String) {
                map.put(name, (String) value);
            }
        }
        Gleap.getInstance().setAuthTokens(map);
        call.resolve();
    }

    /**
     * Customer identity: the JS provider answers each userJwtExpired event with userJwtProviderResult. The
     * native SDK keeps the rules (one call at a time, 10 s timeout, 30 s pause after a failure).
     */
    @PluginMethod
    public void setUserJwtProviderEnabled(PluginCall call) {
        if (!Boolean.TRUE.equals(call.getBoolean("enabled", false))) {
            Gleap.getInstance().setUserJwtProvider(null);
            for (GleapUserJwtProvider.Callback pending : pendingUserJwtRequests.values()) {
                try {
                    pending.onToken(null);
                } catch (Exception ignore) {}
            }
            pendingUserJwtRequests.clear();
            call.resolve();
            return;
        }
        Gleap.getInstance().setUserJwtProvider(new GleapUserJwtProvider() {
            @Override
            public void fetchToken(Callback callback) {
                final String requestId = UUID.randomUUID().toString();
                if (pendingUserJwtRequests.size() >= USER_JWT_PENDING_MAX) {
                    for (GleapUserJwtProvider.Callback stale : pendingUserJwtRequests.values()) {
                        try {
                            stale.onToken(null);
                        } catch (Exception ignore) {}
                    }
                    pendingUserJwtRequests.clear();
                }
                pendingUserJwtRequests.put(requestId, callback);
                mainHandler.postDelayed(
                    new Runnable() {
                        @Override
                        public void run() {
                            pendingUserJwtRequests.remove(requestId);
                        }
                    },
                    USER_JWT_REQUEST_FORGET_MS
                );
                JSObject eventData = new JSObject();
                eventData.put("requestId", requestId);
                notifyListeners("userJwtExpired", eventData);
            }
        });
        call.resolve();
    }

    @PluginMethod
    public void userJwtProviderResult(PluginCall call) {
        String requestId = call.getString("requestId");
        String token = call.getString("token");
        GleapUserJwtProvider.Callback callback = requestId != null ? pendingUserJwtRequests.remove(requestId) : null;
        if (callback != null) {
            callback.onToken(token != null && !token.isEmpty() ? token : null);
        }
        call.resolve();
    }

    @PluginMethod
    public void getIdentity(PluginCall call) {
        // Build Json object and resolve success
        JSObject ret = new JSObject();

        try {
            GleapSessionProperties userProps = implementation.getIdentity();

            JSObject identityObj = new JSObject();
            if (userProps != null) {
                identityObj.put("userId", userProps.getUserId());
                identityObj.put("phone", userProps.getPhone());
                identityObj.put("email", userProps.getEmail());
                identityObj.put("name", userProps.getName());
                identityObj.put("companyId", userProps.getCompanyId());
                identityObj.put("companyName", userProps.getCompanyName());
                identityObj.put("avatar", userProps.getAvatar());
                identityObj.put("plan", userProps.getPlan());
                identityObj.put("value", userProps.getValue());
                identityObj.put("sla", userProps.getSla());
                ret.put("identity", identityObj);
            } else {
                ret.put("identity", null);
            }
        } catch (Exception ex) {
        }

        call.resolve(ret);
    }

    @PluginMethod
    public void isUserIdentified(PluginCall call) {
        // Build Json object and resolve success
        JSObject ret = new JSObject();
        try {
            ret.put("isUserIdentified", implementation.isUserIdentified());
        } catch (Exception ex) {
        }
        call.resolve(ret);
    }

    @PluginMethod
    public void setCustomData(PluginCall call) {
        // If key is empty, then pass back error
        if (!call.getData().has("key")) {
            call.reject("Must provide a data key");
            return;
        }

        // If value is empty, then pass back error
        if (!call.getData().has("value")) {
            call.reject("Must provide a data value");
            return;
        }

        // Set custom data
        String key = call.getString("key");
        String value = call.getString("value");
        implementation.setCustomData(key, value);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("setCustomData", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setTags(PluginCall call) {
        // If key is empty, then pass back error
        if (!call.getData().has("tags")) {
            call.reject("Must provide a tags array");
            return;
        }

        try {
            // Set custom data
            JSArray jsonTags = call.getArray("tags");
            String[] tags = new String[jsonTags.length()];
            for (int i = 0; i < jsonTags.length(); i++) {
                tags[i] = jsonTags.getString(i);
            }

            implementation.setTags(tags);
        } catch (Exception ex) {
        }

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("tagsSet", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setNetworkLogsBlacklist(PluginCall call) {
        // If key is empty, then pass back error
        if (!call.getData().has("blacklist")) {
            call.reject("Must provide a blacklist array");
            return;
        }

        try {
            // Set custom data
            JSArray jsonBlacklist = call.getArray("blacklist");
            String[] blacklist = new String[jsonBlacklist.length()];
            for (int i = 0; i < jsonBlacklist.length(); i++) {
                blacklist[i] = jsonBlacklist.getString(i);
            }

            implementation.setNetworkLogsBlacklist(blacklist);
        } catch (Exception ex) {
        }

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("blacklistSet", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setTicketAttribute(PluginCall call) {
        // If key is empty, then pass back error
        if (!call.getData().has("key")) {
            call.reject("Must provide a data key");
            return;
        }

        // If value is empty, then pass back error
        if (!call.getData().has("value")) {
            call.reject("Must provide a data value");
            return;
        }

        // Set custom data
        String key = call.getString("key");
        String value = call.getString("value");
        implementation.setTicketAttribute(key, value);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("setTicketAttribute", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void unsetTicketAttribute(PluginCall call) {
        // If key is empty, then pass back error
        if (!call.getData().has("key")) {
            call.reject("Must provide a data key");
            return;
        }

        String key = call.getString("key");
        implementation.unsetTicketAttribute(key);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("unsetTicketAttribute", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearTicketAttributes(PluginCall call) {
        implementation.clearTicketAttributes();

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("clearTicketAttributes", true);
        call.resolve(ret);
    }

    /**
     * Registers the handler for a dashboard-defined Frontend tool. Executions
     * round-trip to JS via the agentToolExecution event and sendAgentToolResult.
     */
    @PluginMethod
    public void registerAgentTool(PluginCall call) {
        final String name = call.getString("name");
        if (name == null || name.isEmpty()) {
            call.reject("Must provide a name");
            return;
        }

        implementation.registerAgentTool(name, new GleapAgentToolHandler() {
            @Override
            public void execute(JSONObject params, GleapAgentToolResultCallback callback) {
                if (pendingAgentToolExecutions.size() >= AGENT_TOOL_PENDING_MAX) {
                    for (GleapAgentToolResultCallback stale : pendingAgentToolExecutions.values()) {
                        try {
                            stale.onResult("");
                        } catch (Exception ignore) {}
                    }
                    pendingAgentToolExecutions.clear();
                }
                final String executionId = UUID.randomUUID().toString();
                pendingAgentToolExecutions.put(executionId, callback);
                mainHandler.postDelayed(
                    new Runnable() {
                        @Override
                        public void run() {
                            GleapAgentToolResultCallback stale = pendingAgentToolExecutions.remove(executionId);
                            if (stale != null) {
                                try {
                                    stale.onResult("");
                                } catch (Exception ignore) {}
                            }
                        }
                    },
                    AGENT_TOOL_REQUEST_FORGET_MS
                );

                JSObject eventData = new JSObject();
                eventData.put("executionId", executionId);
                eventData.put("name", name);
                eventData.put("params", params != null ? params : new JSONObject());

                notifyListeners("agentToolExecution", eventData);
            }
        });

        call.resolve();
    }

    /**
     * Resolves a pending agent tool execution with the handler's result.
     */
    @PluginMethod
    public void sendAgentToolResult(PluginCall call) {
        String executionId = call.getString("executionId");
        if (executionId == null || executionId.isEmpty()) {
            call.reject("Must provide an executionId");
            return;
        }

        GleapAgentToolResultCallback callback = pendingAgentToolExecutions.remove(executionId);
        if (callback != null) {
            callback.onResult(call.getString("result"));
        }

        call.resolve();
    }

    /**
     * Sets properties to be ignored in network logs.
     *
     * @since 13.2.1
     */
    @PluginMethod
    public void setNetworkLogPropsToIgnore(PluginCall call) {
        // Check if 'propsToIgnore' key is provided, return error if not
        if (!call.getData().has("propsToIgnore")) {
            call.reject("Must provide a propsToIgnore array");
            return;
        }

        try {
            // Retrieve and set the properties to be ignored
            JSArray jsonPropsToIgnore = call.getArray("propsToIgnore");
            String[] propsToIgnore = new String[jsonPropsToIgnore.length()];
            for (int i = 0; i < jsonPropsToIgnore.length(); i++) {
                propsToIgnore[i] = jsonPropsToIgnore.getString(i);
            }

            implementation.setNetworkLogPropsToIgnore(propsToIgnore);
        } catch (Exception ex) {
            // Handle exceptions if necessary
        }

        // Confirm successful setting of properties to ignore
        JSObject ret = new JSObject();
        ret.put("propsToIgnoreSet", true);
        call.resolve(ret);
    }

    /**
     * Sets env data properties to be removed before a ticket is sent.
     *
     * @since 18.1.0
     */
    @PluginMethod
    public void setEnvDataPropsToIgnore(PluginCall call) {
        // Check if 'propsToIgnore' key is provided, return error if not
        if (!call.getData().has("propsToIgnore")) {
            call.reject("Must provide a propsToIgnore array");
            return;
        }

        try {
            // Retrieve and set the env data properties to be ignored
            JSArray jsonPropsToIgnore = call.getArray("propsToIgnore");
            String[] propsToIgnore = new String[jsonPropsToIgnore.length()];
            for (int i = 0; i < jsonPropsToIgnore.length(); i++) {
                propsToIgnore[i] = jsonPropsToIgnore.getString(i);
            }

            implementation.setEnvDataPropsToIgnore(propsToIgnore);
        } catch (Exception ex) {
            // Handle exceptions if necessary
        }

        // Confirm successful setting of env data properties to ignore
        JSObject ret = new JSObject();
        ret.put("envDataPropsToIgnoreSet", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void attachCustomData(PluginCall call) {
        // If key is empty, then pass back error
        if (!call.getData().has("data")) {
            call.reject("No data is provided");
            return;
        }

        // Append custom data
        implementation.attachCustomData(call.getObject("data"));

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("attachedCustomData", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void removeCustomData(PluginCall call) {
        // If key is empty, then pass back error
        if (!call.getData().has("key")) {
            call.reject("Must provide a data key");
            return;
        }

        String key = call.getString("key");
        implementation.removeCustomDataForKey(key);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("removedCustomData", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void clearCustomData(PluginCall call) {
        implementation.clearCustomData();

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("clearedCustomData", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void preFillForm(PluginCall call) {
        // If key is empty, then pass back error
        if (!call.getData().has("data")) {
            call.reject("No data is provided");
            return;
        }

        // Prefill form
        implementation.preFillForm(call.getObject("data"));

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("preFilledForm", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void log(PluginCall call) {
        if (!call.getData().has("message")) {
            call.reject("No log message provided");
            return;
        }

        String message = call.getString("message");
        String logLevel = call.getString("logLevel", "INFO");
        GleapLogLevel logLevelObj = GleapLogLevel.INFO;
        if ("ERROR".equals(logLevel)) {
            logLevelObj = GleapLogLevel.ERROR;
        } else if ("WARNING".equals(logLevel)) {
            logLevelObj = GleapLogLevel.WARNING;
        }

        // Forward log message to native implementation
        implementation.log(message, logLevelObj);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("logged", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void showSurvey(PluginCall call) {
        if (!call.getData().has("surveyId")) {
            call.reject("No surveyId provided");
            return;
        }

        String surveyId = call.getString("surveyId");
        String format = call.getString("format", "survey");

        SurveyType surveyFormat = SurveyType.SURVEY;
        if ("survey_full".equalsIgnoreCase(format)) {
            surveyFormat = SurveyType.SURVEY_FULL;
        }

        // Forward log message to native implementation
        implementation.showSurvey(surveyId, surveyFormat);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("opened", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void trackEvent(PluginCall call) {
        // If name is empty, then pass back error
        if (!call.getData().has("name")) {
            call.reject("No event name provided");
            return;
        }

        String name = call.getString("name");
        // If data is empty call for function without data
        if (!call.getData().has("data")) {
            implementation.trackEvent(name);
        } else {
            JSObject eventData = call.getObject("data");
            implementation.trackEvent(name, eventData);
        }

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("loggedEvent", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void trackPage(PluginCall call) {
        // If page name is empty, then pass back error
        if (!call.getData().has("pageName")) {
            call.reject("No page name provided");
            return;
        }

        try {
            String pageName = call.getString("pageName");
            JSONObject eventData = new JSONObject();
            eventData.put("page", pageName);
            implementation.trackEvent("pageView", eventData);
        } catch (Exception ignore) {}

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("trackedPage", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void addAttachment(PluginCall call) {
        String base64file = call.getString("base64data");
        if (base64file == null || base64file.trim().isEmpty()) {
            call.reject("No base64 file data provided");
            return;
        }

        String fileName = call.getString("name");
        if (fileName == null || fileName.trim().isEmpty()) {
            call.reject("No file name provided");
            return;
        }

        Context appContext = getAppContextSafe();
        File cacheDir = appContext != null ? appContext.getCacheDir() : null;
        if (cacheDir == null) {
            call.reject("Cache directory is not available");
            return;
        }

        try {
            String trimmedBase64 = base64file.trim();
            String encodedPayload = trimmedBase64;
            if (trimmedBase64.toLowerCase(Locale.ROOT).startsWith("data:")) {
                int commaIndex = trimmedBase64.indexOf(',');
                if (commaIndex < 0) {
                    call.reject("Invalid file data");
                    return;
                }
                encodedPayload = trimmedBase64.substring(commaIndex + 1);
            }

            byte[] data = Base64.decode(encodedPayload, Base64.DEFAULT);
            if (data == null || data.length == 0) {
                call.reject("Invalid file data");
                return;
            }

            String fileNameConcated = fileName.trim();
            if (fileNameConcated.indexOf('/') >= 0 || fileNameConcated.indexOf('\\') >= 0) {
                call.reject("Invalid file name");
                return;
            }

            String mimetype = extractMimeType(trimmedBase64);
            String[] splitted = mimetype.split("/");
            if (splitted.length == 2 && !fileNameConcated.contains(".")) {
                String ext = splitted[1];
                int plusIndex = ext.indexOf('+');
                if (plusIndex > 0) {
                    ext = ext.substring(0, plusIndex);
                }
                fileNameConcated += "." + ext;
            }

            if (!checkAllowedEndings(fileNameConcated)) {
                call.reject("Unsupported file extension");
                return;
            }

            File canonicalCacheDir = cacheDir.getCanonicalFile();
            File file = new File(canonicalCacheDir, fileNameConcated).getCanonicalFile();
            String cachePrefix = canonicalCacheDir.getPath();
            if (!cachePrefix.endsWith(File.separator)) {
                cachePrefix += File.separator;
            }
            if (!file.getPath().startsWith(cachePrefix) || !canonicalCacheDir.equals(file.getParentFile())) {
                call.reject("Invalid file name");
                return;
            }

            try (OutputStream stream = new FileOutputStream(file)) {
                stream.write(data);
            }

            implementation.addAttachment(file);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("attachmentAdded", true);
            call.resolve(ret);
        } catch (IllegalArgumentException e) {
            call.reject("Invalid base64 file data", e);
        } catch (Exception e) {
            call.reject("Failed to add attachment", e);
        }
    }

    @PluginMethod
    public void setNotificationContainerOffset(PluginCall call) {
        int x = getIntOrDefault(call, "x", 0);
        int y = getIntOrDefault(call, "y", 0);

        implementation.setNotificationContainerOffset(x, y);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("notificationContainerOffsetSet", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setDisableInAppNotifications(PluginCall call) {
        boolean disableInAppNotifications = getBoolOrDefault(call, "disableInAppNotifications", false);

        implementation.setDisableInAppNotifications(disableInAppNotifications);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("inAppNotificationsDisabled", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void setDisableEnvData(PluginCall call) {
        boolean disableEnvData = getBoolOrDefault(call, "disableEnvData", false);

        implementation.setDisableEnvData(disableEnvData);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("envDataDisabled", true);
        call.resolve(ret);
    }

    /**
     * Sets the color scheme of the widget ("auto", "light" or "dark").
     *
     * @since 19.0.0
     */
    @PluginMethod
    public void setColorScheme(PluginCall call) {
        if (!call.getData().has("colorScheme")) {
            call.reject("No colorScheme provided");
            return;
        }

        String colorScheme = call.getString("colorScheme");

        // Missing colors fall back to the dashboard setting / the SDK defaults
        implementation.setColorScheme(colorScheme, call.getString("lightBackgroundColor"), call.getString("darkBackgroundColor"));

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("colorScheme", colorScheme);
        call.resolve(ret);
    }

    /**
     * Enables or disables screenshots and screen recordings for capture requests.
     */
    @PluginMethod
    public void setCaptureEnabled(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        if (enabled == null) {
            call.reject("No enabled value provided");
            return;
        }

        try {
            implementation.setCaptureEnabled(enabled);
        } catch (Exception | LinkageError ex) {
            System.out.println(ex);
        }

        JSObject ret = new JSObject();
        ret.put("captureEnabled", enabled);
        call.resolve(ret);
    }

    /**
     * Enables or disables sending the app's logs for capture requests.
     */
    @PluginMethod
    public void setRemoteLogCollectionEnabled(PluginCall call) {
        Boolean enabled = call.getBoolean("enabled");
        if (enabled == null) {
            call.reject("No enabled value provided");
            return;
        }

        try {
            implementation.setRemoteLogCollectionEnabled(enabled);
        } catch (Exception | LinkageError ex) {
            System.out.println(ex);
        }

        JSObject ret = new JSObject();
        ret.put("remoteLogCollectionEnabled", enabled);
        call.resolve(ret);
    }

    @PluginMethod
    public void showFeedbackButton(PluginCall call) {
        boolean show = getBoolOrDefault(call, "show", false);

        implementation.showFeedbackButton(show);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("feedbackButtonShown", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void removeAllAttachments(PluginCall call) {
        implementation.removeAllAttachments();

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("allAttachmentsRemoved", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void disableConsoleLogOverwrite(PluginCall call) {
        // The plugin's JavaScript restores the WebView console; drop what it attached so far.
        webViewConsoleLogsDisabled = true;
        implementation.attachConsoleLogs(new JSONArray());

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("consoleLogDisabled", true);
        call.resolve(ret);
    }

    /**
     * Network requests made inside the WebView (fetch / XMLHttpRequest), recorded by the plugin's
     * JavaScript. Each call replaces the previous list; the SDK merges and sanitizes them.
     *
     * @since 19.0.0
     */
    @PluginMethod
    public void attachNetworkLogs(PluginCall call) {
        JSONArray logs = call.getArray("logs", new JSArray());
        implementation.attachNetworkLogs(logs);

        JSObject ret = new JSObject();
        ret.put("networkLogsAttached", true);
        call.resolve(ret);
    }

    /**
     * Console output of the WebView, recorded by the plugin's JavaScript. Each call replaces the
     * previous list.
     *
     * @since 19.0.0
     */
    @PluginMethod
    public void attachConsoleLogs(PluginCall call) {
        JSObject ret = new JSObject();
        if (webViewConsoleLogsDisabled) {
            ret.put("consoleLogsAttached", false);
            call.resolve(ret);
            return;
        }

        JSONArray logs = call.getArray("logs", new JSArray());
        implementation.attachConsoleLogs(logs);

        ret.put("consoleLogsAttached", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void enableDebugConsoleLog(PluginCall call) {
        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("debugConsoleLogEnabled", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void sendSilentCrashReport(PluginCall call) {
        if (!call.getData().has("description")) {
            call.reject("No description provided");
            return;
        }

        String description = call.getString("description");
        String severity = call.getString("severity");

        Gleap.SEVERITY severityObj = Gleap.SEVERITY.HIGH;
        if ("HIGH".equalsIgnoreCase(severity)) {
            severityObj = Gleap.SEVERITY.HIGH;
        } else if ("MEDIUM".equalsIgnoreCase(severity)) {
            severityObj = Gleap.SEVERITY.MEDIUM;
        } else {
            severityObj = Gleap.SEVERITY.LOW;
        }

        JSONObject dataExclusion = call.getObject("dataExclusion");
        if (dataExclusion != null) {
            implementation.sendSilentCrashReport(description, severityObj, dataExclusion);
        } else {
            implementation.sendSilentCrashReport(description, severityObj);
        }

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("sentSilentBugReport", true);
        call.resolve(ret);
    }

    @PluginMethod
    public void getBannerHeight(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("height", implementation.getBannerHeight());
        call.resolve(ret);
    }

    @PluginMethod
    public void isOpened(PluginCall call) {
        try {
            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("isOpened", implementation.isOpened());
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void open(PluginCall call) {
        try {
            // Open widget
            implementation.open();

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("openedWidget", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openChecklists(PluginCall call) {
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.openChecklists(showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openChecklist(PluginCall call) {
        String checklistId = call.getString("checklistId");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.openChecklist(checklistId, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void startChecklist(PluginCall call) {
        String outboundId = call.getString("outboundId");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.startChecklist(outboundId, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openNews(PluginCall call) {
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.openNews(showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("openedNews", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openNewsArticle(PluginCall call) {
        String articleId = call.getString("articleId");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.openNewsArticle(articleId, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openHelpCenter(PluginCall call) {
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.openHelpCenter(showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void askAI(PluginCall call) {
        // Open news
        String question = call.getString("question");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.askAI(question, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openHelpCenterArticle(PluginCall call) {
        // Open news
        String articleId = call.getString("articleId");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.openHelpCenterArticle(articleId, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openHelpCenterCollection(PluginCall call) {
        // Open news
        String collectionId = call.getString("collectionId");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.openHelpCenterCollection(collectionId, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void searchHelpCenter(PluginCall call) {
        // Open news
        String term = call.getString("term");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.searchHelpCenter(term, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openFeatureRequests(PluginCall call) {
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            // Open feature requests
            implementation.openFeatureRequests(showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("openedFeatureRequests", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void close(PluginCall call) {
        try {
            // Open widget
            implementation.close();

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("closedWidget", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void startBot(PluginCall call) {
        if (!call.getData().has("botId")) {
            call.reject("No botId provided");
            return;
        }

        // Start bot
        String botId = call.getString("botId");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.startBot(botId, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("startedBot", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void startFeedbackFlow(PluginCall call) {
        if (!call.getData().has("feedbackFlow")) {
            call.reject("No feedback flow provided");
            return;
        }

        // Start feedback flow
        String feedbackFlow = call.getString("feedbackFlow");
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            implementation.startFeedbackFlow(feedbackFlow, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("startedFeedbackFlow", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void startConversation(PluginCall call) {
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            // Start conversation
            implementation.startConversation(showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("conversationStarted", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void openConversations(PluginCall call) {
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        try {
            // Start conversation
            implementation.openConversations(showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("conversationsOpened", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    // The name the plugin's TypeScript API uses for opening the conversations tab.
    @PluginMethod
    public void openConversation(PluginCall call) {
        openConversations(call);
    }

    // Emailed protected file link (gleapFile query parameter). The SDK opens the conversation
    // once a verified identify (user hash) gave the session file access.
    @PluginMethod
    public void openProtectedFileFromUrl(PluginCall call) {
        String url = call.getString("url");
        if (url == null) {
            call.reject("No url provided");
            return;
        }

        boolean opened = implementation.openProtectedFileFromUrl(url);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("opened", opened);
        call.resolve(ret);
    }

    @PluginMethod
    public void startClassicForm(PluginCall call) {
        if (!call.getData().has("formId")) {
            call.reject("No formId provided");
            return;
        }

        // Start feedback flow
        boolean showBackButton = getBoolOrDefault(call, "showBackButton", true);
        String formId = call.getString("formId");
        try {
            implementation.startClassicForm(formId, showBackButton);

            // Build Json object and resolve success
            JSObject ret = new JSObject();
            ret.put("classicFormStarted", true);
            call.resolve(ret);
        } catch (GleapNotInitialisedException ex) {
            call.reject("Gleap is not initialised", ex);
        }
    }

    @PluginMethod
    public void setLanguage(PluginCall call) {
        // If languageCode is empty, then pass back error
        if (!call.getData().has("languageCode")) {
            call.reject("No language provided");
            return;
        }

        // Pass language
        String languageCode = call.getString("languageCode");
        implementation.setLanguage(languageCode);

        // Build Json object and resolve success
        JSObject ret = new JSObject();
        ret.put("setLanguage", languageCode);
        call.resolve(ret);
    }

    @PluginMethod(returnType = PluginMethod.RETURN_CALLBACK)
    public void setEventCallback(PluginCall call) {
        call.setKeepAlive(true);

        implementation.setWidgetOpenedCallback(
            new WidgetOpenedCallback() {
                @Override
                public void invoke() {
                    JSObject data = new JSObject();
                    data.put("name", "widget-opened");
                    call.resolve(data);
                }
            }
        );

        implementation.setNotificationUnreadCountUpdatedCallback(new NotificationUnreadCountUpdatedCallback() {
            @Override
            public void invoke(int count) {
                    // called when the sending of the feedback failed
                    JSObject data = new JSObject();
                    data.put("name", "notification-count-updated");
                    data.put("data", count);
                    call.resolve(data);
                }
            }
        );

        implementation.setBannerHeightChangedCallback(new BannerHeightChangedCallback() {
                @Override
                public void invoke(int height) {
                    JSObject data = new JSObject();
                    data.put("name", "banner-height-changed");
                    data.put("data", height);
                    call.resolve(data);
                }
            }
        );

        implementation.setWidgetClosedCallback(
            new WidgetClosedCallback() {
                @Override
                public void invoke() {
                    JSObject data = new JSObject();
                    data.put("name", "widget-closed");
                    call.resolve(data);
                }
            }
        );

        implementation.setInitializedCallback(
            new InitializedCallback() {
                @Override
                public void initialized() {
                    JSObject data = new JSObject();
                    data.put("name", "initialized");
                    call.resolve(data);
                }
            }
        );

        implementation.setFeedbackSentCallback(
            new FeedbackSentCallback() {
                @Override
                public void invoke(JSONObject jsonObject) {
                    JSObject data = new JSObject();
                    data.put("name", "feedback-sent");
                    data.put("data", jsonObject);
                    call.resolve(data);
                }
            }
        );

        implementation.setOutboundSentCallback(
            new OutboundSentCallback() {
                @Override
                public void invoke(JSONObject jsonObject) {
                    JSObject data = new JSObject();
                    data.put("name", "outbound-sent");
                    data.put("data", jsonObject);
                    call.resolve(data);
                }
            }
        );

        implementation.setAiToolExecutedCallback(new AiToolExecutedCallback() {
            @Override
            public void aiToolExecuted(JSONObject jsonObject) {
                JSObject data = new JSObject();
                data.put("name", "tool-execution");
                data.put("data", jsonObject);
                call.resolve(data);
            }
        });

        implementation.setFeedbackSendingFailedCallback(
            new FeedbackSendingFailedCallback() {
                @Override
                public void invoke(String message) {
                    // called when the sending of the feedback failed
                    JSObject data = new JSObject();
                    data.put("name", "error-while-sending");
                    data.put("data", message);
                    call.resolve(data);
                }
            }
        );

        implementation.registerCustomAction(
            new CustomActionCallback() {
                @Override
                public void invoke(String message, String shareToken) {
                    // called when a custom action from the widget is issued
                    JSObject data = new JSObject();
                    data.put("name", "custom-action-called");
                    data.put("data", message);
                    data.put("shareToken", shareToken);
                    call.resolve(data);
                }
            }
        );

        implementation.setFeedbackFlowStartedCallback(
            new FeedbackFlowStartedCallback() {
                @Override
                public void invoke(String message) {
                    // called when the feedback flow ist started, not only the widget is opened
                    JSObject data = new JSObject();
                    data.put("name", "flow-started");
                    data.put("data", message);
                    call.resolve(data);
                }
            }
        );

        implementation.setRegisterPushMessageGroupCallback(
            new RegisterPushMessageGroupCallback() {
                @Override
                public void invoke(String pushMessageGroup) {
                    // called when the feedback flow ist started, not only the widget is opened
                    JSObject data = new JSObject();
                    data.put("name", "register-pushmessage-group");
                    data.put("data", pushMessageGroup);
                    call.resolve(data);
                }
            }
        );

        implementation.setUnRegisterPushMessageGroupCallback(
            new UnRegisterPushMessageGroupCallback() {
                @Override
                public void invoke(String pushMessageGroup) {
                    // called when the feedback flow ist started, not only the widget is opened
                    JSObject data = new JSObject();
                    data.put("name", "unregister-pushmessage-group");
                    data.put("data", pushMessageGroup);
                    call.resolve(data);
                }
            }
        );
    }

    /**
     * Extract the MIME type from a base64 string
     *
     * @param encoded Base64 string
     * @return MIME type string
     */
    private String extractMimeType(final String encoded) {
        final Pattern mime = Pattern.compile("^data:([a-zA-Z0-9]+/[a-zA-Z0-9+.-]+).*,.*", Pattern.CASE_INSENSITIVE);
        final Matcher matcher = mime.matcher(encoded);
        if (!matcher.find()) return "";
        return matcher.group(1).toLowerCase(Locale.ROOT);
    }

    private boolean checkAllowedEndings(String fileName) {
        if (fileName == null) {
            return false;
        }
        int lastDot = fileName.lastIndexOf('.');
        if (lastDot < 0 || lastDot == fileName.length() - 1) {
            return false;
        }
        String extension = fileName.substring(lastDot + 1).toLowerCase(Locale.ROOT);
        String[] allowedTypes = { "jpg", "jpeg", "svg", "png", "mp4", "webp", "xml", "plain", "txt", "json" };
        for (String type : allowedTypes) {
            if (type.equals(extension)) {
                return true;
            }
        }
        return false;
    }
}
