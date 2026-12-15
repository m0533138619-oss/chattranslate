package com.keter.whatstranslate;

import android.app.Activity;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.provider.MediaStore;
import android.widget.*;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/** מצלמים שלט/תפריט/פתק – ורואים בעברית (קריאת הטקסט נעשית במכשיר) */
public class PhotoActivity extends Activity {
    private Uri photo;
    private TextView orig, out;
    private ImageView img;

    @Override protected void onCreate(Bundle s) {
        super.onCreate(s);
        LinearLayout b = Ui.page(this, "צילום ותרגום", "שלט, תפריט, פתק, מסמך");
        Button cam = Ui.button(this, "📷  צלם עכשיו", Ui.GREEN);
        Button pick = Ui.button(this, "🖼  בחר תמונה מהגלריה", Ui.BRIGHT);
        cam.setOnClickListener(v -> shoot());
        pick.setOnClickListener(v -> { Intent i = new Intent(Intent.ACTION_GET_CONTENT); i.setType("image/*"); startActivityForResult(i, 2); });
        b.addView(cam); b.addView(pick);
        img = new ImageView(this); img.setAdjustViewBounds(true);
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, Ui.dp(this, 220)); p.topMargin = Ui.dp(this, 12);
        img.setLayoutParams(p); img.setScaleType(ImageView.ScaleType.FIT_CENTER); b.addView(img);
        b.addView(Ui.label(this, "בעברית"));
        out = Ui.result(this); b.addView(out);
        b.addView(Ui.label(this, "הטקסט המקורי"));
        orig = Ui.result(this); orig.setTextSize(15); b.addView(orig);
        b.addView(Ui.text(this, "\nעובד על אותיות לטיניות: פולנית, אנגלית, צרפתית, גרמנית ועוד."));
    }

    private void shoot() {
        try {
            ContentValues cv = new ContentValues();
            cv.put(MediaStore.Images.Media.DISPLAY_NAME, "wt_" + System.currentTimeMillis() + ".jpg");
            cv.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            photo = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
            Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            i.putExtra(MediaStore.EXTRA_OUTPUT, photo);
            startActivityForResult(i, 1);
        } catch (Exception e) { Ui.toast(this, "לא הצלחתי לפתוח את המצלמה. אפשר לצלם במצלמה ולבחור מהגלריה"); }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (res != RESULT_OK) return;
        Uri u = req == 1 ? photo : (data != null ? data.getData() : null);
        if (u == null) return;
        img.setImageURI(u);
        out.setText("קורא את הטקסט…"); orig.setText("");
        try {
            InputImage in = InputImage.fromFilePath(this, u);
            TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS).process(in)
                .addOnSuccessListener(r -> {
                    String t = r.getText().trim();
                    if (t.isEmpty()) { out.setText("לא נמצא טקסט בתמונה. נסה לצלם קרוב יותר ובאור טוב"); return; }
                    orig.setText(t); out.setText("מתרגם…");
                    Api.translate(this, t, Api.toolLang(this), "he", (tr, err) -> out.setText(tr != null ? tr : err));
                })
                .addOnFailureListener(e -> out.setText("קריאת הטקסט נכשלה. נסה שוב"));
        } catch (Exception e) { out.setText("לא הצלחתי לפתוח את התמונה"); }
    }
}
