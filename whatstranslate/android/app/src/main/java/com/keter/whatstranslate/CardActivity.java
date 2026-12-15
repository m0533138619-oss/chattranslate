package com.keter.whatstranslate;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.*;

/** כותבים כתובת/בקשה בעברית – מוצג גדול בשפה המקומית להראות לנהג */
public class CardActivity extends Activity {
    private TextToSpeech tts;
    private FrameLayout full;

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        tts = new TextToSpeech(this, st -> {});
        LinearLayout b = Ui.page(this, "כרטיס כתובת", "מראים לנהג או לעובר אורח");
        b.addView(Ui.label(this, "לאיזו שפה"));
        Spinner lang = Ui.langSpinner(this, Api.toolLang(this)); b.addView(lang);
        b.addView(Ui.label(this, "מה לכתוב (בעברית)"));
        EditText in = new EditText(this); in.setMinLines(3); in.setTextSize(18);
        in.setHint("למשל: בבקשה תיקח אותי למלון ... ברחוב ...");
        in.setText(Api.prefs(this).getString("cardText", ""));
        b.addView(in);
        Button go = Ui.button(this, "הצג גדול", Ui.GREEN);
        b.addView(go);
        go.setOnClickListener(v -> {
            String t = in.getText().toString().trim(); if (t.isEmpty()) return;
            String l = Ui.langAt(lang);
            Api.setToolLang(this, l);
            Api.prefs(this).edit().putString("cardText", t).apply();
            go.setText("מתרגם…");
            Api.translate(this, t, "he", l, (tr, err) -> {
                go.setText("הצג גדול");
                if (tr == null) { Ui.toast(this, err); return; }
                show(tr, t, l);
            });
        });
        b.addView(Ui.text(this, "\nהכרטיס נשמר. הכתובת האחרונה תופיע גם בפעם הבאה."));
    }

    private void show(String big, String heb, String l) {
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        full = new FrameLayout(this); full.setBackgroundColor(Color.WHITE);
        LinearLayout col = new LinearLayout(this); col.setOrientation(LinearLayout.VERTICAL); col.setGravity(Gravity.CENTER);
        col.setPadding(Ui.dp(this, 24), Ui.dp(this, 24), Ui.dp(this, 24), Ui.dp(this, 24));
        TextView t = new TextView(this); t.setText(big); t.setTextSize(40); t.setTextColor(Color.BLACK);
        t.setTypeface(Typeface.DEFAULT_BOLD); t.setGravity(Gravity.CENTER); t.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG);
        TextView h = new TextView(this); h.setText(heb); h.setTextSize(16); h.setTextColor(Ui.GREY); h.setGravity(Gravity.CENTER);
        h.setPadding(0, Ui.dp(this, 20), 0, 0);
        Button say = Ui.button(this, "🔊  השמע בקול", Ui.BRIGHT);
        say.setOnClickListener(v -> Ui.speak(tts, big, l));
        Button close = Ui.button(this, "סגור", Ui.GREEN);
        close.setOnClickListener(v -> { getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); recreate(); });
        col.addView(t); col.addView(h); col.addView(say); col.addView(close);
        ScrollView sv = new ScrollView(this); sv.setFillViewport(true); sv.addView(col);
        full.addView(sv);
        setContentView(full);
    }

    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); super.onDestroy(); }
}
