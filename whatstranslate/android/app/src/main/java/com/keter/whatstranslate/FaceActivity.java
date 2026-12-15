package com.keter.whatstranslate;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.widget.*;
import java.util.ArrayList;

/** פנים אל פנים: מדברים בעברית – הטלפון אומר בשפה השנייה, והפוך */
public class FaceActivity extends Activity {
    private TextToSpeech tts;
    private Spinner lang;
    private TextView heard, said;
    private boolean meSpeaking;

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        tts = new TextToSpeech(this, st -> {});
        LinearLayout b = Ui.page(this, "פנים אל פנים", "לנהג, לקבלה במלון, לחנות");
        b.addView(Ui.label(this, "השפה של האדם שמולך"));
        lang = Ui.langSpinner(this, Api.toolLang(this)); b.addView(lang);

        Button me = Ui.button(this, "🎤  אני מדבר (עברית)", Ui.GREEN);
        Button him = Ui.button(this, "🎤  הוא מדבר", Ui.BRIGHT);
        me.setOnClickListener(v -> listen(true));
        him.setOnClickListener(v -> listen(false));
        b.addView(me); b.addView(him);

        b.addView(Ui.label(this, "מה נאמר"));
        heard = Ui.result(this); heard.setTextSize(18); b.addView(heard);
        b.addView(Ui.label(this, "התרגום"));
        said = Ui.result(this); said.setTextSize(28); b.addView(said);
        Button again = Ui.button(this, "🔊  השמע שוב", Ui.GREEN);
        again.setOnClickListener(v -> Ui.speak(tts, said.getText().toString(), meSpeaking ? Ui.langAt(lang) : "he"));
        b.addView(again);
        b.addView(Ui.text(this, "\nאפשר גם להחזיק את הטלפון מול האדם ולתת לו ללחוץ על \"הוא מדבר\"."));
    }

    private void listen(boolean me) {
        meSpeaking = me;
        String l = me ? "he" : Ui.langAt(lang);
        Api.setToolLang(this, Ui.langAt(lang));
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, Ui.locale(l).toLanguageTag());
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, me ? "דבר עכשיו בעברית" : "Speak now");
        try { startActivityForResult(i, 1); }
        catch (Exception e) { Ui.toast(this, "לא נמצא זיהוי דיבור בטלפון. צריך להתקין את אפליקציית Google"); }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (res != RESULT_OK || data == null) return;
        ArrayList<String> r = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        if (r == null || r.isEmpty()) return;
        String text = r.get(0);
        heard.setText(text); said.setText("מתרגם…");
        String src = meSpeaking ? "he" : Ui.langAt(lang), tgt = meSpeaking ? Ui.langAt(lang) : "he";
        Api.translate(this, text, src, tgt, (t, err) -> {
            if (t == null) { said.setText(err); return; }
            said.setText(t); Ui.speak(tts, t, tgt);
        });
    }

    @Override protected void onDestroy() { if (tts != null) tts.shutdown(); super.onDestroy(); }
}
