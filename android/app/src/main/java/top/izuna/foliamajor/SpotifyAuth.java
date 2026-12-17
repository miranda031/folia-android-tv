package top.izuna.foliamajor;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.net.SocketTimeoutException;
import java.net.BindException;
import java.util.concurrent.TimeUnit;

import okhttp3.FormBody;
import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.RequestBody;
import okhttp3.Response;

/**
 * Spotify 的安卓登录：OAuth 授权码 + PKCE，回环地址接回调，令牌存在应用私有目录。
 *
 * <p>与桌面版（electron/spotify/signIn.cjs）用同一个 client id 和同一个回环重定向
 * （127.0.0.1:5588/login），所以安卓上也必须监听这个固定端口；端口占不到就明确失败，
 * 不换端口——换了 Spotify 不认这个重定向。
 *
 * <p>浏览器一打开就离开应用：Activity 可能在登录期间被回收，因此令牌由登录线程直接落盘，
 * 界面上重新问 {@link #status()} 就能拿到。
 */
final class SpotifyAuth {

    static final String CLIENT_ID = "1007628e199540e3b9982f3ebbabef7e";
    static final int PORT = 5588;
    static final String REDIRECT_URI = "http://127.0.0.1:" + PORT + "/login";

    private static final String PREFS = "folia_spotify_auth";
    private static final String KEY_REFRESH = "refresh_token";
    private static final String KEY_ACCESS = "access_token";
    private static final String KEY_EXPIRES = "expires_at";
    private static final String KEY_USER = "user_json";

    // 只请求现在的 Web API 还认的 scope。桌面版那份清单里有早已废弃的（user-modify、user-read-birthdate、
    // user-personalized、playlist-read/modify 旧名等），用新注册的 App 去请求会整页报 invalid_scope。
    // 播放没有实现（安卓没有 librespot），所以 streaming / app-remote-control 也不要。
    private static final String SCOPES = "playlist-read-private playlist-read-collaborative "
            + "playlist-modify-private playlist-modify-public "
            + "user-library-read user-library-modify user-follow-read user-follow-modify "
            + "user-read-private user-read-email user-top-read user-read-recently-played";

    private static final long ATTEMPT_MS = 10 * 60 * 1000L;
    private static final OkHttpClient HTTP = new OkHttpClient.Builder()
            .connectTimeout(20, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build();

    private static Attempt current;
    private static long credentialVersion;
    private static final Object refreshLock = new Object();

    static final class Attempt {
        final String key;
        final String state = randomBase64Url(24);
        final String verifier = randomBase64Url(64);
        ServerSocket server;
        Uri page;

        Attempt(String key) { this.key = key; }
    }

    private SpotifyAuth() { }

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** 有 refresh token 就是已登录（资料页拿不到不影响登录态）。 */
    static boolean hasSession(Context context) {
        String refresh = prefs(context).getString(KEY_REFRESH, null);
        return refresh != null && !refresh.isEmpty();
    }

    /** 已登录时返回账号 id（资料页还没拉到时给一个占位 id），没有令牌时 null。 */
    static String signedInId(Context context) {
        if (!hasSession(context)) return null;
        try {
            String id = new JSONObject(prefs(context).getString(KEY_USER, "{}")).optString("id", "");
            return id.isEmpty() ? "spotify" : id;
        } catch (JSONException error) {
            return "spotify";
        }
    }

    /** 当前可用令牌（过期前 60 秒刷新）。没有登录时返回 null。 */
    static String accessToken(Context context) throws IOException {
        // 刷新串行执行，网络等待期间允许用户退出或切换账号。
        synchronized (refreshLock) {
            return refreshIfNeeded(context);
        }
    }

    private static String refreshIfNeeded(Context context) throws IOException {
        long version;
        String refresh;
        synchronized (SpotifyAuth.class) {
            version = credentialVersion;
            SharedPreferences store = prefs(context);
            String access = store.getString(KEY_ACCESS, null);
            long expiresAt = store.getLong(KEY_EXPIRES, 0L);
            if (access != null && !access.isEmpty() && System.currentTimeMillis() < expiresAt - 60_000L) return access;
            refresh = store.getString(KEY_REFRESH, null);
            if (refresh == null || refresh.isEmpty()) return null;
        }
        JSONObject tokens = tokenRequest(new FormBody.Builder()
                .add("grant_type", "refresh_token")
                .add("refresh_token", refresh)
                .add("client_id", CLIENT_ID)
                .build());
        synchronized (SpotifyAuth.class) {
            if (version != credentialVersion) throw new IOException("Spotify account changed");
            if (tokens == null) throw new IOException("Spotify token refresh unavailable");
            if ("invalid_grant".equals(tokens.optString("error"))) {
                credentialVersion++;
                prefs(context).edit().clear().apply();
                return null;
            }
            saveTokens(context, tokens);
            return tokens.optString("access_token", null);
        }
    }

    // 在插件队列中登记，再启后台线程。取消与重开只对同一次授权生效。
    static synchronized Attempt begin(String key) {
        if (current != null) cancel(current.key);
        current = new Attempt(key);
        return current;
    }

    static synchronized void cancel(String key) {
        if (current == null || !current.key.equals(key)) return;
        if (current.server != null) {
            try { current.server.close(); } catch (IOException ignored) { }
        }
        current = null;
    }

    static synchronized void signOut(Context context) {
        if (current != null) cancel(current.key);
        credentialVersion++;
        prefs(context).edit().clear().apply();
    }

    static synchronized boolean openPage(Context context, String key) {
        if (current == null || !current.key.equals(key) || current.page == null) return false;
        Intent intent = new Intent(Intent.ACTION_VIEW, current.page);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            context.startActivity(intent);
            return true;
        } catch (RuntimeException unavailable) {
            return false;
        }
    }

    /** 后台等待本轮授权回调。返回空表示成功，其他值由登录窗口解释。 */
    static String signIn(Context context, Attempt attempt) {
        long deadline = android.os.SystemClock.elapsedRealtime() + ATTEMPT_MS;
        try (ServerSocket socket = new ServerSocket()) {
            synchronized (SpotifyAuth.class) {
                if (current != attempt) return "browser-unfinished";
                socket.setReuseAddress(true);
                socket.bind(new java.net.InetSocketAddress(InetAddress.getByName("127.0.0.1"), PORT), 4);
                attempt.server = socket;
                attempt.page = Uri.parse("https://accounts.spotify.com/authorize?response_type=code"
                        + "&client_id=" + Uri.encode(CLIENT_ID)
                        + "&redirect_uri=" + Uri.encode(REDIRECT_URI)
                        + "&scope=" + Uri.encode(SCOPES)
                        + "&code_challenge_method=S256&code_challenge=" + Uri.encode(base64Url(sha256(attempt.verifier)))
                        + "&state=" + Uri.encode(attempt.state));
                if (!openPage(context, attempt.key)) return "no-browser";
            }
            // 浏览器预连接、图标请求和旧页面的迟到回调不能结束当前登录。
            while (true) {
                long remaining = deadline - android.os.SystemClock.elapsedRealtime();
                if (remaining <= 0) return "browser-unfinished";
                socket.setSoTimeout((int) remaining);
                try (Socket client = socket.accept()) {
                    client.setSoTimeout(2000);
                    String line = readRequestLine(client.getInputStream());
                    if (line == null || !line.startsWith("GET /login?")) continue;
                    Uri uri = Uri.parse("http://127.0.0.1" + line.split(" ")[1]);
                    if (!attempt.state.equals(uri.getQueryParameter("state"))) continue;
                    synchronized (SpotifyAuth.class) {
                        if (current != attempt) return "browser-unfinished";
                        attempt.page = null;
                    }
                    String code = uri.getQueryParameter("code");
                    if (code == null || code.isEmpty()) {
                        writePage(client.getOutputStream(), "未授权。请回到 Folia 重试。");
                        return "access_denied".equals(uri.getQueryParameter("error")) ? "access-denied" : "failed";
                    }
                    JSONObject tokens = tokenRequest(new FormBody.Builder()
                            .add("grant_type", "authorization_code")
                            .add("code", code)
                            .add("redirect_uri", REDIRECT_URI)
                            .add("client_id", CLIENT_ID)
                            .add("code_verifier", attempt.verifier)
                            .build());
                    if (tokens == null || tokens.has("error") || tokens.optString("refresh_token", "").isEmpty()) {
                        writePage(client.getOutputStream(), "登录未完成。请回到 Folia 重试。");
                        return "failed";
                    }
                    synchronized (SpotifyAuth.class) {
                        if (current != attempt) return "browser-unfinished";
                        credentialVersion++;
                        prefs(context).edit().remove(KEY_USER).apply();
                        saveTokens(context, tokens);
                    }
                    // 资料由 login_status 读取，不在浏览器里等第二次网络请求。
                    writePage(client.getOutputStream(), "已登录 Spotify，可以回到 Folia 了。");
                    return null;
                }
            }
        } catch (BindException occupied) {
            return "cannot-listen";
        } catch (SocketTimeoutException timeout) {
            return attempt.page == null ? "no-answer" : "browser-unfinished";
        } catch (IOException | RuntimeException failed) {
            return "unreachable";
        } finally {
            synchronized (SpotifyAuth.class) {
                if (current == attempt) current = null;
            }
        }
    }

    private static String readRequestLine(InputStream input) {
        try {
            StringBuilder line = new StringBuilder();
            int read;
            while ((read = input.read()) != -1) {
                char c = (char) read;
                if (c == '\n') break;
                if (c != '\r') line.append(c);
                if (line.length() > 4096) break;
            }
            return line.length() == 0 ? null : line.toString();
        } catch (IOException error) {
            return null;
        }
    }

    private static void writePage(OutputStream output, String text) {
        String html = "<!doctype html><meta charset=\"utf-8\"><title>Folia</title><body style=\"margin:0;display:grid;"
                + "place-items:center;height:100vh;background:#121212;color:#fff;font:16px system-ui,sans-serif\">"
                + text + "</body>";
        byte[] body = html.getBytes(StandardCharsets.UTF_8);
        try {
            output.write(("HTTP/1.1 200 OK\r\nContent-Type: text/html; charset=utf-8\r\n"
                    + "Cache-Control: no-store\r\nConnection: close\r\nContent-Length: " + body.length + "\r\n\r\n")
                    .getBytes(StandardCharsets.UTF_8));
            output.write(body);
            output.flush();
        } catch (IOException ignored) {
            // 浏览器提前断开也无所谓。
        }
    }

    // ── 令牌与资料 ──────────────────────────────────────────────────────────

    private static JSONObject tokenRequest(RequestBody form) throws IOException {
        Request request = new Request.Builder()
                .url("https://accounts.spotify.com/api/token")
                .post(form)
                .build();
        try (Response response = HTTP.newCall(request).execute()) {
            String body = response.body() == null ? "" : response.body().string();
            if (!response.isSuccessful()) {
                // 仅明确失效才清除旧凭据，网络波动和限流不能把用户登出。
                if (response.code() == 400) {
                    try {
                        JSONObject failure = new JSONObject(body);
                        if ("invalid_grant".equals(failure.optString("error"))) return failure;
                    } catch (JSONException ignored) { }
                }
                return null;
            }
            try {
                JSONObject json = new JSONObject(body);
                if (json.optString("access_token", "").isEmpty()) {
                    return null;
                }
                return json;
            } catch (JSONException error) {
                return null;
            }
        } catch (IOException error) {
            throw error;
        }
    }

    private static void saveTokens(Context context, JSONObject tokens) throws IOException {
        JSONObject json = tokens;
        int expiresIn = json.optInt("expires_in", 3600);
        long expiresAt = System.currentTimeMillis() + Math.max(60, expiresIn) * 1000L;
        SharedPreferences.Editor editor = prefs(context).edit()
                .putString(KEY_ACCESS, json.optString("access_token", ""))
                .putLong(KEY_EXPIRES, expiresAt);
        String refresh = json.optString("refresh_token", "");
        if (!refresh.isEmpty()) editor.putString(KEY_REFRESH, refresh);
        editor.apply();
    }

    static JSONObject profile(Context context) {
        try {
            return new JSONObject(prefs(context).getString(KEY_USER, "{}"));
        } catch (JSONException error) {
            return new JSONObject();
        }
    }

    // ── PKCE 工具 ───────────────────────────────────────────────────────────

    private static String randomBase64Url(int bytes) {
        byte[] buffer = new byte[bytes];
        new SecureRandom().nextBytes(buffer);
        return base64Url(buffer);
    }

    private static byte[] sha256(String text) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.US_ASCII));
        } catch (Exception error) {
            throw new IllegalStateException(error);
        }
    }

    private static String base64Url(byte[] bytes) {
        return android.util.Base64.encodeToString(bytes, android.util.Base64.URL_SAFE
                        | android.util.Base64.NO_PADDING | android.util.Base64.NO_WRAP);
    }
}
