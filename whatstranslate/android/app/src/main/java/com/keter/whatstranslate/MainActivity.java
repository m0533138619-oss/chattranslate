package com.keter.whatstranslate;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.widget.*;

/** מסך ההגדרות: קוד רישיון + הפעלת השירות */
public class MainActivity extends Activity {
    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        getWindow().getDecorView().setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(22), dp(28), dp(22), dp(22));
        root.setBackgroundColor(Color.WHITE);

        TextView title = new TextView(this);
        title.setText("WhatsTranslate"); title.setTextSize(30); title.setTextColor(Color.parseColor("#075E54"));
        root.addView(title);
        TextView sub = new TextView(this);
        sub.setText("תרגום אוטומטי בתוך הוואטסאפ – שפה נפרדת לכל איש קשר");
        sub.setTextSize(16); sub.setTextColor(Color.DKGRAY); sub.setPadding(0, dp(4), 0, dp(24));
        root.addView(sub);

        TextView l1 = label("שלב 1: קוד רישיון"); root.addView(l1);
        EditText lic = new EditText(this);
        lic.setHint("WT-XXXXXXXX"); lic.setText(Api.prefs(this).getString("license", ""));
        lic.setGravity(Gravity.START);
        root.addView(lic);
        TextView status = new TextView(this); status.setPadding(0, dp(6), 0, dp(6));
        Button save = btn("שמור ובדוק");
        save.setOnClickListener(v -> {
            String code = lic.getText().toString().trim().toUpperCase();
            Api.prefs(this).edit().putString("license", code).apply();
            status.setText("בודק…");
            Api.check(this, code, (ok, err) -> status.setText(ok != null ? "הקוד פעיל ✔" : err));
        });
        root.addView(save); root.addView(status);

        root.addView(label("שלב 2: הפעלת התרגום בוואטסאפ"));
        TextView ex = new TextView(this);
        ex.setText("לוחצים על הכפתור, בוחרים ברשימה \"WhatsTranslate\" ומפעילים. עושים את זה פעם אחת בלבד.");
        ex.setTextSize(15); ex.setTextColor(Color.DKGRAY); root.addView(ex);
        Button acc = btn("פתח הגדרות נגישות");
        acc.setOnClickListener(v -> startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)));
        root.addView(acc);

        root.addView(label("שלב 3: איך משתמשים"));
        TextView how = new TextView(this);
        how.setText("1. נכנסים לצ'אט בוואטסאפ.\n2. לוחצים על הכפתור \"תרגום\" שמופיע למעלה ובוחרים שפה לאיש הקשר.\n3. הודעות שמגיעות יופיעו מתורגמות לעברית מתחתיהן.\n4. כותבים בעברית, לוחצים \"תרגם\", מאשרים – ושולחים כרגיל.");
        how.setTextSize(15); how.setTextColor(Color.DKGRAY); root.addView(how);

        ScrollView sv = new ScrollView(this); sv.addView(root);
        setContentView(sv);
    }

    private TextView label(String t) {
        TextView v = new TextView(this); v.setText(t); v.setTextSize(18); v.setTextColor(Color.BLACK);
        v.setPadding(0, dp(18), 0, dp(6)); return v;
    }
    private Button btn(String t) { Button b = new Button(this); b.setText(t); return b; }
    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
}
