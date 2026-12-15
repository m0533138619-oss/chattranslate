package com.keter.whatstranslate;

import android.app.Activity;
import android.os.Bundle;
import android.widget.*;

/** הורדת שפות לתרגום בלי אינטרנט */
public class OfflineActivity extends Activity {
    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        LinearLayout b = Ui.page(this, "תרגום בלי אינטרנט", "מורידים לפני הטיסה, עם וויפיי");
        b.addView(Ui.text(this, "כל שפה שוקלת בערך 30 מגה. אחרי ההורדה, התרגום עובד גם כשאין אינטרנט – בוואטסאפ, בפנים אל פנים, בצילום ובכרטיס.\nבלי אינטרנט התרגום פחות מדויק, אבל עובד."));
        for (int i = 1; i < Api.LANGS.length; i++) {
            String code = Api.LANGS[i][0], name = Api.LANGS[i][1];
            if (Offline.code(code) == null) continue;
            boolean has = Offline.has(this, code);
            Button btn = Ui.button(this, has ? name + " – הורד ✓" : "הורד " + name, has ? Ui.GREEN : Ui.BRIGHT);
            btn.setOnClickListener(v -> {
                btn.setText("מוריד " + name + "…"); btn.setEnabled(false);
                Offline.download(this, code, ok -> {
                    btn.setEnabled(true);
                    btn.setText(ok ? name + " – הורד ✓" : "ההורדה נכשלה – נסה שוב");
                    if (ok) btn.setBackground(Ui.round(Ui.GREEN, Ui.dp(this, 14)));
                });
            });
            b.addView(btn);
        }
    }
}
