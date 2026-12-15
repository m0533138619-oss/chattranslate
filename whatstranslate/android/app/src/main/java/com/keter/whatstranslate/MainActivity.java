package com.keter.whatstranslate;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.*;

/** מסך הבית */
public class MainActivity extends Activity {
    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        LinearLayout b = Ui.page(this, "WhatsTranslate", "תרגום בוואטסאפ ובכל מקום – גם בחו\"ל");

        b.addView(Ui.label(this, "כלים לטיול"));
        open(b, "🎙  הודעות קוליות – לשלוח ולקבל", VoiceActivity.class, Ui.GREEN);
        open(b, "🗣  פנים אל פנים – מדברים ושומעים", FaceActivity.class, Ui.GREEN);
        open(b, "📷  צילום ותרגום – שלט, תפריט, פתק", PhotoActivity.class, Ui.GREEN);
        open(b, "📍  כרטיס כתובת לנהג", CardActivity.class, Ui.GREEN);
        open(b, "💱  ממיר מטבעות", CurrencyActivity.class, Ui.GREEN);
        open(b, "📶  תרגום בלי אינטרנט", OfflineActivity.class, Ui.GREEN);

        b.addView(Ui.label(this, "תרגום בתוך הוואטסאפ"));
        b.addView(Ui.text(this, "מפעילים פעם אחת: לוחצים על הכפתור, בוחרים ברשימה \"WhatsTranslate\" ומדליקים."));
        Button acc = Ui.button(this, "הפעלת התרגום בוואטסאפ", Ui.BRIGHT);
        acc.setOnClickListener(v -> startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));
        b.addView(acc);
        b.addView(Ui.text(this, "\nאיך משתמשים:\n1. נכנסים לצ'אט בוואטסאפ – בצד המסך מופיע כפתור עגול עם הלוגו.\n2. לוחצים עליו ונפתח תפריט: בוחרים שפה לאיש הקשר, ומשם יש גם את כל הכלים.\n3. הודעות שמגיעות מופיעות בעברית מתחתיהן.\n4. כותבים בעברית, לוחצים על הכפתור ← \"תרגם את מה שכתבתי\", מאשרים ושולחים.\n5. אפשר לגרור את הכפתור לכל מקום במסך.\n\nצ'אט עם מספר פולני (48+) שלא שמור באנשי הקשר מתורגם לפולנית אוטומטית."));

        b.addView(Ui.label(this, "בדיקת חיבור"));
        b.addView(Ui.text(this, "אם התרגום לא עובד – לוחצים כאן, ורואים איזה שירות עובד ואיזה לא."));
        TextView diag = Ui.result(this); diag.setTextSize(15); diag.setText("");
        Button dg = Ui.button(this, "בדיקת חיבור", Ui.BRIGHT);
        dg.setOnClickListener(v -> { diag.setText("בודק…"); Api.diagnose(this, (r, e) -> diag.setText(r)); });
        b.addView(dg); b.addView(diag);

        b.addView(Ui.label(this, "תרגום חכם (AI)"));
        b.addView(Ui.text(this, "עם מפתח Groq חינמי, התרגום נעשה במודל AI שמבין את ההקשר של השיחה – יותר טבעי ומדויק. אותו מפתח משמש גם לתרגום הודעות קוליות.\nפותחים חשבון חינמי ב-console.groq.com/keys, לוחצים Create API Key ומדביקים כאן. בלי מפתח – התרגום הרגיל ממשיך לעבוד."));
        android.widget.EditText gk = new android.widget.EditText(this);
        gk.setInputType(android.text.InputType.TYPE_CLASS_TEXT | android.text.InputType.TYPE_TEXT_VARIATION_PASSWORD);
        gk.setHint(Api.prefs(this).getString("groqKey", "").isEmpty() ? "gsk_..." : "המפתח שמור ✓ – התרגום החכם פעיל");
        b.addView(gk);
        Button gs = Ui.button(this, "שמור מפתח", Ui.GREEN);
        gs.setOnClickListener(v -> {
            String k = gk.getText().toString().trim(); if (k.isEmpty()) return;
            Api.prefs(this).edit().putString("groqKey", k).apply(); gk.setText(""); gk.setHint("המפתח שמור ✓ – התרגום החכם פעיל");
            Ui.toast(this, "נשמר. התרגום החכם פעיל");
        });
        b.addView(gs);

        b.addView(Ui.label(this, "קוד רישיון (לא חובה)"));
        EditText lic = new EditText(this); lic.setHint("WT-XXXXXXXX"); lic.setText(Api.prefs(this).getString("license", ""));
        b.addView(lic);
        TextView st = Ui.text(this, "");
        Button save = Ui.button(this, "שמור", Ui.GREEN);
        save.setOnClickListener(v -> {
            String code = lic.getText().toString().trim().toUpperCase();
            Api.prefs(this).edit().putString("license", code).apply();
            Api.check(this, code, (ok, err) -> st.setText(ok != null ? "נשמר ✓" : err));
        });
        b.addView(save); b.addView(st);
    }

    private void open(LinearLayout b, String title, Class<?> cls, int color) {
        Button x = Ui.button(this, title, color);
        x.setOnClickListener(v -> startActivity(new Intent(this, cls)));
        b.addView(x);
    }
}
