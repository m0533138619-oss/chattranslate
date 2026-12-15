package com.keter.whatstranslate;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.text.InputType;
import android.widget.*;
import androidx.core.content.FileProvider;
import org.json.JSONObject;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;

/**
 * הודעות קוליות:
 * 1. לשלוח – מדברים בעברית, נוצרת הודעה קולית בשפה של איש הקשר ונשלחת בוואטסאפ.
 * 2. לקבל – משתפים הודעה קולית מהוואטסאפ לאפליקציה, ורואים ושומעים אותה בעברית.
 */
public class VoiceActivity extends Activity {
    private TextToSpeech tts;
    private Spinner lang;
    private TextView sendOut, recvOut, recvOrig;

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        tts = new TextToSpeech(this, st -> {});
        LinearLayout b = Ui.page(this, "הודעות קוליות", "לשלוח ולקבל הודעות קוליות בכל שפה");

        // ---- שליחה ----
        b.addView(Ui.label(this, "לשלוח הודעה קולית"));
        String start = getIntent().getStringExtra("lang");
        lang = Ui.langSpinner(this, start != null && !start.equals("off") ? start : Api.toolLang(this));
        b.addView(lang);
        Button rec = Ui.button(this, "🎤  לחץ ודבר בעברית", Ui.GREEN);
        rec.setOnClickListener(v -> listen());
        b.addView(rec);
        sendOut = Ui.result(this); b.addView(sendOut);
        b.addView(Ui.text(this, "אחרי שמדברים, נפתח הוואטסאפ – בוחרים את איש הקשר ושולחים. הוא יקבל הודעה קולית בשפה שלו."));

        // ---- קבלה ----
        b.addView(Ui.label(this, "לתרגם הודעה קולית שקיבלתי"));
        b.addView(Ui.text(this, "בוואטסאפ: לוחצים לחיצה ארוכה על ההודעה הקולית ← שיתוף (הסימן <) ← WhatsTranslate."));
        recvOut = Ui.result(this); recvOut.setText("כאן יופיע התרגום לעברית"); b.addView(recvOut);
        recvOrig = Ui.text(this, ""); b.addView(recvOrig);
        Button again = Ui.button(this, "🔊  השמע את התרגום", Ui.BRIGHT);
        again.setOnClickListener(v -> Ui.speak(tts, recvOut.getText().toString(), "he"));
        b.addView(again);

        // ---- מפתח ----
        b.addView(Ui.label(this, "מפתח Groq (חינמי) – נדרש רק לקבלת הודעות קוליות"));
        b.addView(Ui.text(this, "פותחים חשבון חינמי ב-console.groq.com/keys, יוצרים מפתח ומדביקים כאן. המפתח נשמר רק בטלפון."));
        EditText key = new EditText(this); key.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        key.setHint(Api.prefs(this).getString("groqKey", "").isEmpty() ? "gsk_..." : "המפתח שמור ✓");
        b.addView(key);
        Button save = Ui.button(this, "שמור מפתח", Ui.GREEN);
        save.setOnClickListener(v -> {
            String k = key.getText().toString().trim(); if (k.isEmpty()) return;
            Api.prefs(this).edit().putString("groqKey", k).apply(); key.setText(""); key.setHint("המפתח שמור ✓"); Ui.toast(this, "נשמר");
        });
        b.addView(save);

        handleShare(getIntent());
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); handleShare(i); }

    // ---------- שליחה ----------
    private void listen() {
        Api.setToolLang(this, Ui.langAt(lang));
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "he-IL");
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "דבר עכשיו בעברית");
        try { startActivityForResult(i, 1); }
        catch (Exception e) { Ui.toast(this, "לא נמצא זיהוי דיבור בטלפון. צריך להתקין את אפליקציית Google"); }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (res != RESULT_OK || data == null) return;
        ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (r == null || r.isEmpty()) return;
        String heb = r.get(0), l = Ui.langAt(lang);
        sendOut.setText(heb + "\n\nמתרגם…");
        Api.translate(this, heb, "he", l, (t, err) -> {
            if (t == null) { sendOut.setText(err); return; }
            sendOut.setText(heb + "\n\n" + t + "\n\nיוצר הודעה קולית…");
            makeAudio(t, l);
        });
    }

    private void makeAudio(String text, String l) {
        try {
            File dir = new File(getCacheDir(), "voice"); dir.mkdirs();
            File f = new File(dir, "voice_" + System.currentTimeMillis() + ".wav");
            tts.setLanguage(Ui.locale(l));
            tts.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
                public void onStart(String id) {}
                public void onError(String id) { runOnUiThread(() -> Ui.toast(VoiceActivity.this, "יצירת הקול נכשלה. בדוק שיש קול לשפה הזו בהגדרות הטלפון")); }
                public void onDone(String id) { runOnUiThread(() -> share(f)); }
            });
            tts.synthesizeToFile(text, null, f, "voice");
        } catch (Exception e) { Ui.toast(this, "יצירת הקול נכשלה"); }
    }

    private void share(File f) {
        Uri u = FileProvider.getUriForFile(this, getPackageName() + ".files", f);
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("audio/*"); i.putExtra(Intent.EXTRA_STREAM, u); i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        for (String p : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
            try { getPackageManager().getPackageInfo(p, 0); i.setPackage(p); break; } catch (Exception ignored) {}
        }
        try { startActivity(i); } catch (Exception e) { i.setPackage(null); startActivity(Intent.createChooser(i, "שלח ב...")); }
    }

    // ---------- קבלה ----------
    private void handleShare(Intent in) {
        if (in == null || !Intent.ACTION_SEND.equals(in.getAction())) return;
        Uri u = in.getParcelableExtra(Intent.EXTRA_STREAM);
        if (u == null) return;
        String key = Api.prefs(this).getString("groqKey", "");
        if (key.isEmpty()) { recvOut.setText("כדי לתרגם הודעות קוליות צריך מפתח Groq חינמי – ראה למטה."); return; }
        recvOut.setText("מקשיב להודעה…"); recvOrig.setText("");
        Api.pool.execute(() -> {
            try {
                String text = transcribe(u, key);
                Api.main.post(() -> {
                    recvOrig.setText("המקור: " + text);
                    if (Api.isHebrew(text)) { recvOut.setText(text); return; }
                    recvOut.setText("מתרגם…");
                    Api.translate(this, text, "auto", "he", (t, err) -> { recvOut.setText(t != null ? t : err); if (t != null) Ui.speak(tts, t, "he"); });
                });
            } catch (Exception e) { Api.main.post(() -> recvOut.setText("לא הצלחתי לשמוע את ההודעה. בדוק את המפתח ואת האינטרנט")); }
        });
    }

    /** תמלול בעזרת Whisper של Groq */
    private String transcribe(Uri u, String key) throws Exception {
        String bd = "----wt" + System.currentTimeMillis();
        HttpURLConnection h = (HttpURLConnection) new URL("https://api.groq.com/openai/v1/audio/transcriptions").openConnection();
        h.setRequestMethod("POST"); h.setDoOutput(true); h.setConnectTimeout(15000); h.setReadTimeout(60000);
        h.setRequestProperty("Authorization", "Bearer " + key);
        h.setRequestProperty("Content-Type", "multipart/form-data; boundary=" + bd);
        try (OutputStream o = h.getOutputStream(); InputStream in = getContentResolver().openInputStream(u)) {
            o.write(("--" + bd + "\r\nContent-Disposition: form-data; name=\"model\"\r\n\r\nwhisper-large-v3-turbo\r\n").getBytes(StandardCharsets.UTF_8));
            o.write(("--" + bd + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"voice.ogg\"\r\nContent-Type: audio/ogg\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            byte[] buf = new byte[8192]; int n; while ((n = in.read(buf)) > 0) o.write(buf, 0, n);
            o.write(("\r\n--" + bd + "--\r\n").getBytes(StandardCharsets.UTF_8));
        }
        InputStream rs = h.getResponseCode() < 400 ? h.getInputStream() : h.getErrorStream();
        StringBuilder sb = new StringBuilder();
        try (BufferedReader br = new BufferedReader(new InputStreamReader(rs, StandardCharsets.UTF_8))) { String line; while ((line = br.readLine()) != null) sb.append(line); }
        JSONObject j = new JSONObject(sb.toString());
        if (!j.has("text")) throw new Exception(sb.toString());
        return j.getString("text").trim();
    }

    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); super.onDestroy(); }
}
