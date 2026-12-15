package com.keter.whatstranslate;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.speech.tts.TextToSpeech;
import android.view.Gravity;
import android.view.View;
import android.widget.*;
import java.util.Locale;

/** עיצוב משותף לכל המסכים */
public class Ui {
    public static final int GREEN = Color.parseColor("#00463C"), BRIGHT = Color.parseColor("#25D366"),
            LIME = Color.parseColor("#E6F5C8"), INK = Color.parseColor("#10201C"), GREY = Color.parseColor("#5A6B66");

    public static int dp(Activity a, int v) { return Math.round(v * a.getResources().getDisplayMetrics().density); }

    public static GradientDrawable round(int color, float r) { GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(r); return g; }

    /** מסך עם כותרת ירוקה; מחזיר את האזור לתוכן */
    public static LinearLayout page(Activity a, String title, String sub) {
        a.getWindow().getDecorView().setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        a.getWindow().setStatusBarColor(GREEN);
        LinearLayout outer = new LinearLayout(a); outer.setOrientation(LinearLayout.VERTICAL); outer.setBackgroundColor(Color.WHITE);
        LinearLayout head = new LinearLayout(a); head.setOrientation(LinearLayout.VERTICAL); head.setBackgroundColor(GREEN);
        head.setPadding(dp(a, 22), dp(a, 22), dp(a, 22), dp(a, 22));
        TextView t = new TextView(a); t.setText(title); t.setTextSize(28); t.setTextColor(Color.WHITE); t.setTypeface(Typeface.DEFAULT_BOLD);
        head.addView(t);
        if (sub != null) { TextView s = new TextView(a); s.setText(sub); s.setTextSize(15); s.setTextColor(LIME); head.addView(s); }
        outer.addView(head);
        LinearLayout body = new LinearLayout(a); body.setOrientation(LinearLayout.VERTICAL);
        body.setPadding(dp(a, 18), dp(a, 16), dp(a, 18), dp(a, 28));
        ScrollView sv = new ScrollView(a); sv.addView(body);
        outer.addView(sv, new LinearLayout.LayoutParams(-1, -1));
        a.setContentView(outer);
        return body;
    }

    public static Button button(Activity a, String text, int color) {
        Button b = new Button(a); b.setText(text); b.setAllCaps(false); b.setTextSize(18); b.setTextColor(Color.WHITE);
        b.setBackground(round(color, dp(a, 14))); b.setPadding(dp(a, 12), dp(a, 14), dp(a, 12), dp(a, 14));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2); p.topMargin = dp(a, 10); b.setLayoutParams(p);
        return b;
    }

    public static TextView label(Activity a, String text) {
        TextView v = new TextView(a); v.setText(text); v.setTextSize(17); v.setTextColor(INK); v.setTypeface(Typeface.DEFAULT_BOLD);
        v.setPadding(0, dp(a, 16), 0, dp(a, 4)); return v;
    }

    public static TextView text(Activity a, String text) {
        TextView v = new TextView(a); v.setText(text); v.setTextSize(15); v.setTextColor(GREY); return v;
    }

    /** תיבה גדולה להצגת תוצאה */
    public static TextView result(Activity a) {
        TextView v = new TextView(a); v.setTextSize(22); v.setTextColor(INK); v.setTextIsSelectable(true);
        v.setBackground(round(LIME, dp(a, 14))); v.setPadding(dp(a, 16), dp(a, 14), dp(a, 16), dp(a, 14));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, -2); p.topMargin = dp(a, 12); v.setLayoutParams(p);
        v.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG);
        return v;
    }

    /** בחירת שפה (בלי "ללא תרגום") */
    public static Spinner langSpinner(Activity a, String selected) {
        Spinner s = new Spinner(a);
        String[] names = new String[Api.LANGS.length - 1];
        int sel = 0;
        for (int i = 1; i < Api.LANGS.length; i++) { names[i - 1] = Api.LANGS[i][1]; if (Api.LANGS[i][0].equals(selected)) sel = i - 1; }
        ArrayAdapter<String> ad = new ArrayAdapter<>(a, android.R.layout.simple_spinner_dropdown_item, names);
        s.setAdapter(ad); s.setSelection(sel);
        return s;
    }
    public static String langAt(Spinner s) { return Api.LANGS[s.getSelectedItemPosition() + 1][0]; }

    public static Locale locale(String code) { return code.equals("he") ? new Locale("iw", "IL") : Locale.forLanguageTag(code); }

    public static void speak(TextToSpeech tts, String text, String lang) {
        if (tts == null || text == null) return;
        tts.setLanguage(locale(lang));
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "wt");
    }

    public static void toast(Activity a, String s) { Toast.makeText(a, s, Toast.LENGTH_LONG).show(); }

    public static LinearLayout row(Activity a) { LinearLayout r = new LinearLayout(a); r.setOrientation(LinearLayout.HORIZONTAL); r.setGravity(Gravity.CENTER_VERTICAL); return r; }
}
