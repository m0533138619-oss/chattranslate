package com.keter.whatstranslate;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** תרגום (באינטרנט, ובלי אינטרנט כשהשפה הורדה) + שמירת הגדרות */
public class Api {
    public static final String DEFAULT_SERVER = "https://whatstranslate.SUBDOMAIN.workers.dev";
    public static final String[][] LANGS = {
        {"off","ללא תרגום"},{"pl","פולנית"},{"en","אנגלית"},{"ru","רוסית"},{"uk","אוקראינית"},{"fr","צרפתית"},{"de","גרמנית"},
        {"es","ספרדית"},{"it","איטלקית"},{"pt","פורטוגזית"},{"ar","ערבית"},{"yi","יידיש"},{"th","תאילנדית"},{"zh","סינית"},
        {"hi","הינדית"},{"am","אמהרית"},{"tr","טורקית"},{"ro","רומנית"},{"hu","הונגרית"},{"cs","צ'כית"},{"tl","פיליפינית"},{"ja","יפנית"}};

    public interface Cb { void done(String text, String error); }

    static final ExecutorService pool = Executors.newFixedThreadPool(3);
    static final Handler main = new Handler(Looper.getMainLooper());
    private static final Map<String,String> cache = new LinkedHashMap<String,String>(200, .75f, true) {
        protected boolean removeEldestEntry(Map.Entry<String,String> e) { return size() > 400; }
    };

    public static SharedPreferences prefs(Context c) { return c.getSharedPreferences("wt", Context.MODE_PRIVATE); }
    public static String langFor(Context c, String contact) { return prefs(c).getString("lang:" + contact, "off"); }
    public static void setLang(Context c, String contact, String code) { prefs(c).edit().putString("lang:" + contact, code).apply(); }
    /** שפת היעד של הכלים (פנים אל פנים, צילום, כרטיס) – ברירת מחדל פולנית */
    public static String toolLang(Context c) { return prefs(c).getString("toolLang", "pl"); }
    public static void setToolLang(Context c, String l) { prefs(c).edit().putString("toolLang", l).apply(); }
    public static String langName(String code) { for (String[] l : LANGS) if (l[0].equals(code)) return l[1]; return code; }

    public static String cached(String text, String target) { synchronized (cache) { return cache.get(target + "|" + text); } }
    private static void put(String text, String target, String t) { synchronized (cache) { cache.put(target + "|" + text, t); } }

    /** ללא שפת מקור ידועה */
    public static void translate(Context c, String text, String target, Cb cb) { translate(c, text, "auto", target, cb); }

    public static void translate(Context c, String text, String source, String target, Cb cb) { translate(c, text, source, target, null, cb); }

    /**
     * source = שפת המקור אם ידועה ("auto" אם לא). context = ההודעות האחרונות בשיחה (לא חובה).
     * סדר: AI של Groq (אם יש מפתח) ← גוגל ← תרגום במכשיר בלי אינטרנט
     */
    public static void translate(Context c, String text, String source, String target, String context, Cb cb) {
        String hit = cached(text, target);
        if (hit != null) { cb.done(hit, null); return; }
        Context app = c.getApplicationContext();
        String server = prefs(c).getString("server", DEFAULT_SERVER);
        String license = prefs(c).getString("license", "");
        pool.execute(() -> {
            try {
                String t = null;
                String key = prefs(c).getString("groqKey", "");
                if (!key.isEmpty()) { try { t = groq(key, text, target, context); } catch (Exception ignored) {} }
                if (t != null) { /* תורגם ב-AI */ }
                else if (server.contains("SUBDOMAIN")) t = google(text, source, target);
                else {
                    JSONObject r = post(server + "/translate", new JSONObject().put("license", license).put("text", text).put("target", target));
                    if (!r.has("text")) { String e = r.optString("error", "שגיאה"); main.post(() -> cb.done(null, e)); return; }
                    t = r.getString("text");
                }
                put(text, target, t);
                String fin = t; main.post(() -> cb.done(fin, null));
            } catch (Exception e) {
                // אין אינטרנט – תרגום במכשיר
                main.post(() -> Offline.translate(app, text, source, target, (t, err) -> {
                    if (t != null) put(text, target, t);
                    cb.done(t, t != null ? null : "אין אינטרנט. כדי לתרגם בלי אינטרנט, הורד את השפה במסך \"תרגום בלי אינטרנט\"");
                }));
            }
        });
    }

    private static final String[][] EN = {{"he","Hebrew"},{"pl","Polish"},{"en","English"},{"ru","Russian"},{"uk","Ukrainian"},{"fr","French"},
        {"de","German"},{"es","Spanish"},{"it","Italian"},{"pt","Portuguese"},{"ar","Arabic"},{"yi","Yiddish"},{"th","Thai"},{"zh","Chinese"},
        {"hi","Hindi"},{"am","Amharic"},{"tr","Turkish"},{"ro","Romanian"},{"hu","Hungarian"},{"cs","Czech"},{"tl","Filipino"},{"ja","Japanese"}};
    private static String en(String code) { for (String[] l : EN) if (l[0].equals(code)) return l[1]; return code; }

    /** תרגום חכם בעזרת מודל AI של Groq – מבין את ההקשר של השיחה */
    private static String groq(String key, String text, String target, String context) throws Exception {
        String sys = "You translate WhatsApp chat messages into " + en(target) + ". Translate naturally, like a native speaker would write in a chat. "
                + "Keep the tone, emojis, names, numbers and addresses. Return ONLY the translation of the message, with no quotes or explanations. "
                + "If the message is already in " + en(target) + ", return it unchanged.";
        if (context != null && !context.trim().isEmpty())
            sys += "\nRecent messages in this conversation, for context only (do not translate them):\n" + context;
        JSONArray msgs = new JSONArray()
                .put(new JSONObject().put("role", "system").put("content", sys))
                .put(new JSONObject().put("role", "user").put("content", text));
        JSONObject body = new JSONObject().put("model", "llama-3.3-70b-versatile").put("temperature", 0.2).put("messages", msgs);
        HttpURLConnection h = (HttpURLConnection) new URL("https://api.groq.com/openai/v1/chat/completions").openConnection();
        h.setRequestMethod("POST"); h.setDoOutput(true); h.setConnectTimeout(8000); h.setReadTimeout(20000);
        h.setRequestProperty("Authorization", "Bearer " + key);
        h.setRequestProperty("Content-Type", "application/json");
        try (OutputStream o = h.getOutputStream()) { o.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
        if (h.getResponseCode() >= 400) throw new Exception("groq " + h.getResponseCode());
        String out = new JSONObject(read(h.getInputStream())).getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content").trim();
        if (out.isEmpty()) throw new Exception("empty");
        return out;
    }

    private static String google(String text, String source, String target) throws Exception {
        String u = "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl=" + URLEncoder.encode(source, "UTF-8")
                + "&tl=" + URLEncoder.encode(target, "UTF-8") + "&q=" + URLEncoder.encode(text, "UTF-8");
        JSONArray parts = new JSONArray(get(u)).getJSONArray(0);
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < parts.length(); i++) out.append(parts.getJSONArray(i).optString(0, ""));
        return out.toString();
    }

    public static void check(Context c, String license, Cb cb) {
        String server = prefs(c).getString("server", DEFAULT_SERVER);
        if (server.contains("SUBDOMAIN")) { cb.done("ok", null); return; }
        pool.execute(() -> {
            try {
                JSONObject r = post(server + "/check", new JSONObject().put("license", license));
                boolean ok = r.optBoolean("ok");
                main.post(() -> cb.done(ok ? "ok" : null, ok ? null : "הקוד לא בתוקף"));
            } catch (Exception e) { main.post(() -> cb.done(null, "אין חיבור לשרת")); }
        });
    }

    static String get(String url) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(8000); h.setReadTimeout(15000);
        return read(h.getInputStream());
    }

    private static JSONObject post(String url, JSONObject body) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setRequestMethod("POST"); h.setDoOutput(true);
        h.setConnectTimeout(10000); h.setReadTimeout(20000);
        h.setRequestProperty("Content-Type", "application/json");
        try (OutputStream o = h.getOutputStream()) { o.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
        return new JSONObject(read(h.getResponseCode() < 400 ? h.getInputStream() : h.getErrorStream()));
    }

    private static String read(InputStream in) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line; while ((line = br.readLine()) != null) sb.append(line).append('\n');
        }
        return sb.toString().trim();
    }

    /** יש בטקסט אותיות עבריות? */
    public static boolean isHebrew(String s) {
        int heb = 0, letters = 0;
        for (char ch : s.toCharArray()) { if (Character.isLetter(ch)) { letters++; if (ch >= 0x0590 && ch <= 0x05FF) heb++; } }
        return letters == 0 || heb * 2 >= letters;
    }
}
