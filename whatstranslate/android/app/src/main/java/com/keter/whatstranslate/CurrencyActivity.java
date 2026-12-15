package com.keter.whatstranslate;

import android.app.Activity;
import android.os.Bundle;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.widget.*;
import org.json.JSONObject;
import java.text.DecimalFormat;
import java.text.SimpleDateFormat;
import java.util.*;

/** ממיר מטבעות – כל המטבעות. השערים נשמרים, אז עובד גם בלי אינטרנט */
public class CurrencyActivity extends Activity {
    // שמות בעברית למטבעות הנפוצים; השאר מוצגים בקוד שלהם
    private static final Map<String,String> NAMES = new HashMap<>();
    static {
        String[][] n = {{"ILS","שקל"},{"PLN","זלוטי פולני"},{"USD","דולר אמריקאי"},{"EUR","יורו"},{"GBP","לירה שטרלינג"},
            {"UAH","הריבנה אוקראינית"},{"CZK","קורונה צ'כית"},{"HUF","פורינט הונגרי"},{"RON","לאו רומני"},{"CHF","פרנק שוויצרי"},
            {"RUB","רובל"},{"TRY","לירה טורקית"},{"THB","באט תאילנדי"},{"JPY","ין יפני"},{"CNY","יואן סיני"},{"CAD","דולר קנדי"},
            {"AUD","דולר אוסטרלי"},{"AED","דירהם"},{"GEL","לארי גאורגי"},{"BGN","לב בולגרי"},{"SEK","כתר שוודי"},{"NOK","כתר נורווגי"},
            {"DKK","כתר דני"},{"INR","רופי הודי"},{"ZAR","ראנד"},{"MXN","פסו מקסיקני"},{"BRL","ריאל ברזילאי"},{"EGP","לירה מצרית"},{"JOD","דינר ירדני"},{"MAD","דירהם מרוקאי"}};
        for (String[] x : n) NAMES.put(x[0], x[1]);
    }
    private JSONObject rates;      // כמה יחידות מכל מטבע = 1 שקל
    private final List<String> codes = new ArrayList<>();
    private Spinner from, to;
    private EditText amount;
    private TextView out, info;

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        LinearLayout b = Ui.page(this, "ממיר מטבעות", "כל המטבעות בעולם");
        b.addView(Ui.label(this, "סכום"));
        amount = new EditText(this); amount.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        amount.setTextSize(26); amount.setText("100"); b.addView(amount);
        b.addView(Ui.label(this, "ממטבע")); from = new Spinner(this); b.addView(from);
        Button swap = Ui.button(this, "⇅  החלף כיוון", Ui.BRIGHT); b.addView(swap);
        b.addView(Ui.label(this, "למטבע")); to = new Spinner(this); b.addView(to);
        out = Ui.result(this); out.setTextSize(30); b.addView(out);
        info = Ui.text(this, ""); b.addView(info);

        swap.setOnClickListener(v -> { int a = from.getSelectedItemPosition(); from.setSelection(to.getSelectedItemPosition()); to.setSelection(a); calc(); });
        amount.addTextChangedListener(new TextWatcher() {
            public void beforeTextChanged(CharSequence c, int a, int b2, int d) {} public void onTextChanged(CharSequence c, int a, int b2, int d) {}
            public void afterTextChanged(Editable e) { calc(); } });
        AdapterView.OnItemSelectedListener l = new AdapterView.OnItemSelectedListener() {
            public void onItemSelected(AdapterView<?> p, android.view.View v, int i, long id) { calc(); save(); }
            public void onNothingSelected(AdapterView<?> p) {} };
        from.setOnItemSelectedListener(l); to.setOnItemSelectedListener(l);

        String cached = Api.prefs(this).getString("rates", null);
        if (cached != null) load(cached, Api.prefs(this).getLong("ratesTime", 0));
        fetch();
    }

    private void fetch() {
        info.setText(rates == null ? "מוריד שערים…" : info.getText());
        Api.pool.execute(() -> {
            try {
                String j = Api.get("https://open.er-api.com/v6/latest/ILS");
                if (!"success".equals(new JSONObject(j).optString("result"))) throw new Exception();
                long now = System.currentTimeMillis();
                Api.prefs(this).edit().putString("rates", j).putLong("ratesTime", now).apply();
                Api.main.post(() -> load(j, now));
            } catch (Exception e) {
                Api.main.post(() -> { if (rates == null) info.setText("אין אינטרנט ועדיין לא נשמרו שערים. צריך להיכנס פעם אחת עם אינטרנט."); });
            }
        });
    }

    private void load(String json, long time) {
        try {
            rates = new JSONObject(json).getJSONObject("rates");
            codes.clear();
            Iterator<String> it = rates.keys(); while (it.hasNext()) codes.add(it.next());
            // הנפוצים קודם, אחר כך כל השאר לפי א-ב
            List<String> top = Arrays.asList("ILS","PLN","USD","EUR","GBP","UAH","CZK","HUF");
            codes.sort((a, c) -> { int ia = top.indexOf(a), ic = top.indexOf(c);
                if (ia >= 0 || ic >= 0) return (ia < 0 ? 99 : ia) - (ic < 0 ? 99 : ic); return a.compareTo(c); });
            List<String> labels = new ArrayList<>();
            for (String c : codes) labels.add(NAMES.containsKey(c) ? NAMES.get(c) + " (" + c + ")" : c);
            String f = Api.prefs(this).getString("curFrom", "PLN"), t = Api.prefs(this).getString("curTo", "ILS");
            ArrayAdapter<String> ad = new ArrayAdapter<>(this, android.R.layout.simple_spinner_dropdown_item, labels);
            from.setAdapter(ad); to.setAdapter(ad);
            from.setSelection(Math.max(0, codes.indexOf(f))); to.setSelection(Math.max(0, codes.indexOf(t)));
            info.setText("שערים מעודכנים ל-" + new SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault()).format(new Date(time))
                    + "\nהשערים נשמרים בטלפון, אז הממיר עובד גם בלי אינטרנט. מקור: open.er-api.com");
            calc();
        } catch (Exception e) { info.setText("שגיאה בקריאת השערים"); }
    }

    private void save() {
        if (codes.isEmpty()) return;
        Api.prefs(this).edit().putString("curFrom", codes.get(from.getSelectedItemPosition())).putString("curTo", codes.get(to.getSelectedItemPosition())).apply();
    }

    private void calc() {
        if (rates == null || codes.isEmpty() || from.getSelectedItemPosition() < 0) return;
        try {
            double a = Double.parseDouble(amount.getText().toString().replace(',', '.'));
            String f = codes.get(from.getSelectedItemPosition()), t = codes.get(to.getSelectedItemPosition());
            double r = a / rates.getDouble(f) * rates.getDouble(t);
            out.setText(new DecimalFormat("#,##0.00").format(r) + " " + t);
        } catch (Exception e) { out.setText(""); }
    }
}
