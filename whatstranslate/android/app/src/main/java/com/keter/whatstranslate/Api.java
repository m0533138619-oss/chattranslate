package com.keter.whatstranslate;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import org.json.JSONObject;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** תקשורת עם השרת + שמירת הגדרות */
public class Api {
    public static final String DEFAULT_SERVER = "https://whatstranslate.SUBDOMAIN.workers.dev";
    public static final String[][] LANGS = {
        {"off","ללא תרגום"},{"en","אנגלית"},{"ar","ערבית"},{"ru","רוסית"},{"fr","צרפתית"},{"es","ספרדית"},
        {"de","גרמנית"},{"it","איטלקית"},{"pt","פורטוגזית"},{"yi","יידיש"},{"th","תאילנדית"},{"zh","סינית"},
        {"hi","הינדית"},{"uk","אוקראינית"},{"am","אמהרית"},{"tr","טורקית"},{"ro","רומנית"},{"pl","פולנית"},
        {"tl","פיליפינית"},{"ja","יפנית"}};

    public interface Cb { void done(String text, String error); }

    private static final ExecutorService pool = Executors.newFixedThreadPool(3);
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static final Map<String,String> cache = new LinkedHashMap<String,String>(200, .75f, true) {
        protected boolean removeEldestEntry(Map.Entry<String,String> e) { return size() > 400; }
    };

    public static SharedPreferences prefs(Context c) { return c.getSharedPreferences("wt", Context.MODE_PRIVATE); }
    public static String langFor(Context c, String contact) { return prefs(c).getString("lang:" + contact, "off"); }
    public static void setLang(Context c, String contact, String code) { prefs(c).edit().putString("lang:" + contact, code).apply(); }
    public static String langName(String code) { for (String[] l : LANGS) if (l[0].equals(code)) return l[1]; return code; }

    public static String cached(String text, String target) { synchronized (cache) { return cache.get(target + "|" + text); } }

    public static void translate(Context c, String text, String target, Cb cb) {
        String hit = cached(text, target);
        if (hit != null) { cb.done(hit, null); return; }
        String server = prefs(c).getString("server", DEFAULT_SERVER);
        String license = prefs(c).getString("license", "");
        if (server.contains("SUBDOMAIN")) { freeTranslate(text, target, cb); return; }
        pool.execute(() -> {
            try {
                JSONObject body = new JSONObject().put("license", license).put("text", text).put("target", target);
                JSONObject r = post(server + "/translate", body);
                if (r.has("text")) {
                    String t = r.getString("text");
                    synchronized (cache) { cache.put(target + "|" + text, t); }
                    main.post(() -> cb.done(t, null));
                } else { String e = r.optString("error", "שגיאה"); main.post(() -> cb.done(null, e)); }
            } catch (Exception e) { main.post(() -> cb.done(null, "אין חיבור לשרת")); }
        });
    }

    /** תרגום חינמי בלי חשבון (גוגל) – פועל כל עוד לא הוגדר שרת משלך */
    private static void freeTranslate(String text, String target, Cb cb) {
        pool.execute(() -> {
            try {
                String u = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t&tl="
                        + java.net.URLEncoder.encode(target, "UTF-8") + "&q=" + java.net.URLEncoder.encode(text, "UTF-8");
                HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
                h.setConnectTimeout(10000); h.setReadTimeout(20000);
                StringBuilder sb = new StringBuilder();
                try (BufferedReader br = new BufferedReader(new InputStreamReader(h.getInputStream(), StandardCharsets.UTF_8))) {
                    String line; while ((line = br.readLine()) != null) sb.append(line);
                }
                org.json.JSONArray parts = new org.json.JSONArray(sb.toString()).getJSONArray(0);
                StringBuilder out = new StringBuilder();
                for (int i = 0; i < parts.length(); i++) out.append(parts.getJSONArray(i).optString(0, ""));
                String t = out.toString();
                synchronized (cache) { cache.put(target + "|" + text, t); }
                main.post(() -> cb.done(t, null));
            } catch (Exception e) { main.post(() -> cb.done(null, "התרגום נכשל")); }
        });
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

    private static JSONObject post(String url, JSONObject body) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setRequestMethod("POST"); h.setDoOutput(true);
        h.setConnectTimeout(10000); h.setReadTimeout(20000);
        h.setRequestProperty("Content-Type", "application/json");
        try (OutputStream o = h.getOutputStream()) { o.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
        InputStream in = h.getResponseCode() < 400 ? h.getInputStream() : h.getErrorStream();
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            String line; while ((line = br.readLine()) != null) sb.append(line);
        }
        return new JSONObject(sb.toString());
    }

    /** יש בטקסט אותיות עבריות? */
    public static boolean isHebrew(String s) {
        int heb = 0, letters = 0;
        for (char ch : s.toCharArray()) { if (Character.isLetter(ch)) { letters++; if (ch >= 0x0590 && ch <= 0x05FF) heb++; } }
        return letters == 0 || heb * 2 >= letters;
    }
}
