package com.keter.whatstranslate;

import android.content.Context;
import com.google.mlkit.common.model.DownloadConditions;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.mlkit.nl.translate.TranslateLanguage;
import com.google.mlkit.nl.translate.TranslateRemoteModel;
import com.google.mlkit.nl.translate.Translation;
import com.google.mlkit.nl.translate.Translator;
import com.google.mlkit.nl.translate.TranslatorOptions;
import java.util.HashSet;
import java.util.Set;

/** תרגום בתוך המכשיר, בלי אינטרנט (Google ML Kit – חינמי) */
public class Offline {
    public interface Done { void ok(boolean success); }

    /** ממיר קוד שלנו לקוד של ML Kit (null = לא נתמך בלי אינטרנט) */
    public static String code(String l) {
        if (l == null || l.equals("auto") || l.equals("off") || l.equals("yi") || l.equals("am") || l.equals("tl")) return null;
        return TranslateLanguage.fromLanguageTag(l);
    }

    public static void download(Context c, String lang, Done d) {
        String l = code(lang);
        if (l == null) { d.ok(false); return; }
        // מורידים גם עברית וגם את השפה
        RemoteModelManager m = RemoteModelManager.getInstance();
        DownloadConditions any = new DownloadConditions.Builder().build();
        m.download(new TranslateRemoteModel.Builder(TranslateLanguage.HEBREW).build(), any)
         .continueWithTask(t -> m.download(new TranslateRemoteModel.Builder(l).build(), any))
         .addOnSuccessListener(v -> { mark(c, lang, true); d.ok(true); })
         .addOnFailureListener(e -> d.ok(false));
    }

    public static boolean has(Context c, String lang) { return Api.prefs(c).getStringSet("offline", new HashSet<>()).contains(lang); }

    private static void mark(Context c, String lang, boolean on) {
        Set<String> s = new HashSet<>(Api.prefs(c).getStringSet("offline", new HashSet<>()));
        if (on) s.add(lang); else s.remove(lang);
        Api.prefs(c).edit().putStringSet("offline", s).apply();
    }

    public static void translate(Context c, String text, String source, String target, Api.Cb cb) {
        String src = code(source), tgt = code(target);
        if (src == null || tgt == null) { cb.done(null, "x"); return; }
        Translator tr = Translation.getClient(new TranslatorOptions.Builder().setSourceLanguage(src).setTargetLanguage(tgt).build());
        // משתמשים רק במה שכבר הורד (בלי להוריד עכשיו)
        tr.translate(text)
          .addOnSuccessListener(t -> { cb.done(t, null); tr.close(); })
          .addOnFailureListener(e -> { cb.done(null, "x"); tr.close(); });
    }
}
