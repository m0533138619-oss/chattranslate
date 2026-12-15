package com.keter.whatstranslate;

import android.accessibilityservice.AccessibilityService;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.*;
import java.util.List;

/**
 * פשוט, הכול בתוך הוואטסאפ:
 * - הודעה שמגיעה בשפה אחרת → התרגום לעברית מופיע מתחתיה לבד. השפה של איש הקשר נקלטת לבד.
 * - כותבים בעברית → לוחצים על הכפתור הקטן "תרגם" שמעל שדה הכתיבה → הטקסט מתחלף לשפה שלו → שולחים.
 * - לחיצה ארוכה על "תרגם" → בחירת שפה ידנית.
 */
public class TranslateService extends AccessibilityService {
    private static final String MY_LANG = "he";
    private WindowManager wm;
    private FrameLayout layer;
    private TextView btn;
    private LinearLayout picker;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable refresh = this::refresh;
    private String pkg = "com.whatsapp", contact = "";
    private AccessibilityNodeInfo entryNode;
    private boolean busy;

    @Override protected void onServiceConnected() {
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        layer = new FrameLayout(this);
        wm.addView(layer, lp(-1, -1, 0, 0, WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS));
        btn = new TextView(this);
        btn.setTextColor(Color.WHITE); btn.setTextSize(14); btn.setTypeface(Typeface.DEFAULT_BOLD);
        btn.setPadding(dp(12), dp(6), dp(12), dp(6)); btn.setElevation(dp(4));
        btn.setBackground(round(Color.parseColor("#00A884"), 16));
        btn.setOnClickListener(v -> translateOutgoing());
        btn.setOnLongClickListener(v -> { showPicker(); return true; });
        hideAll();
    }

    @Override public void onAccessibilityEvent(AccessibilityEvent e) {
        if (e.getPackageName() != null) {
            String p = e.getPackageName().toString();
            if (p.startsWith("com.whatsapp")) pkg = p;
        }
        h.removeCallbacks(refresh);
        h.postDelayed(refresh, 250);
    }

    @Override public void onInterrupt() {}

    // ---------- רענון ----------
    private void refresh() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null || root.getPackageName() == null) return;
        if (!root.getPackageName().toString().startsWith("com.whatsapp")) { hideAll(); return; }
        AccessibilityNodeInfo name = first(root, "conversation_contact_name");
        entryNode = first(root, "entry");
        if (name == null || entryNode == null) { hideAll(); return; }
        contact = String.valueOf(name.getText());
        String lang = Api.langFor(this, contact);
        if (lang.equals("off") && contact.replace(" ", "").startsWith("+48")) { lang = "pl"; Api.setLang(this, contact, "pl"); }

        // הכפתור הקטן – מעל שדה הכתיבה, בצד
        Rect er = new Rect(); entryNode.getBoundsInScreen(er);
        btn.setText(busy ? "מתרגם…" : (lang.equals("off") ? "תרגם" : "תרגם ל" + Api.langName(lang)));
        place(btn, er.left + dp(4), er.top - dp(36));

        // תרגום ההודעות שמגיעות
        layer.removeAllViews();
        List<AccessibilityNodeInfo> msgs = root.findAccessibilityNodeInfosByViewId(pkg + ":id/message_text");
        String ctx = context(msgs);
        final String known = lang;
        for (AccessibilityNodeInfo m : msgs) {
            CharSequence cs = m.getText(); if (cs == null) continue;
            String text = cs.toString().trim();
            if (text.isEmpty() || Api.isHebrew(text)) continue;
            Rect mr = new Rect(); m.getBoundsInScreen(mr);
            if (mr.height() <= 0) continue;
            String hit = Api.cached(text, MY_LANG);
            if (hit != null) { addLabel(hit, mr); continue; }
            if (known.equals("off")) {
                // לא יודעים עדיין את השפה – מזהים לבד ושומרים לאיש הקשר
                String who = contact;
                Api.detectAndTranslate(this, text, (t, l) -> {
                    if (l != null && !l.equals("he") && Api.langFor(this, who).equals("off")) Api.setLang(this, who, l);
                    if (t != null) again();
                });
            } else Api.translate(this, text, known, MY_LANG, ctx, (t, err) -> { if (t != null) again(); });
        }
    }

    private void again() { h.removeCallbacks(refresh); h.postDelayed(refresh, 50); }

    private String context(List<AccessibilityNodeInfo> msgs) {
        StringBuilder sb = new StringBuilder();
        for (int i = Math.max(0, msgs.size() - 8); i < msgs.size(); i++) {
            CharSequence cs = msgs.get(i).getText();
            if (cs != null && cs.length() > 0) sb.append("- ").append(cs.length() > 300 ? cs.subSequence(0, 300) : cs).append('\n');
        }
        return sb.toString();
    }

    private void addLabel(String text, Rect under) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        tv.setTextColor(Color.parseColor("#0B4F45"));
        tv.setPadding(dp(8), dp(3), dp(8), dp(3));
        tv.setBackground(round(Color.parseColor("#E6F5C8"), 10));
        tv.setMaxWidth(Math.max(under.width(), dp(160)));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(-2, -2);
        p.leftMargin = under.left; p.topMargin = under.bottom - statusBar() + dp(2);
        layer.addView(tv, p);
    }

    // ---------- תרגום מה שכתבתי – מחליף מיד ----------
    private void translateOutgoing() {
        if (entryNode == null || busy) return;
        String lang = Api.langFor(this, contact);
        if (lang.equals("off")) { showPicker(); return; }
        entryNode.refresh();
        CharSequence cs = entryNode.getText();
        if (cs == null || cs.toString().trim().isEmpty()) { toast("כתוב קודם בעברית ואז לחץ תרגם"); return; }
        String text = cs.toString().trim();
        if (!Api.isHebrew(text)) { toast("כבר מתורגם – אפשר לשלוח"); return; }
        AccessibilityNodeInfo target = entryNode;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        String ctx = root != null ? context(root.findAccessibilityNodeInfosByViewId(pkg + ":id/message_text")) : "";
        busy = true; btn.setText("מתרגם…");
        Api.translate(this, text, "he", lang, ctx, (t, err) -> {
            busy = false; again();
            if (t == null) { toast(err); return; }
            Bundle b = new Bundle();
            b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, t);
            target.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, b);
        });
    }

    // ---------- בחירת שפה (לחיצה ארוכה) ----------
    private void showPicker() {
        closePicker();
        picker = new LinearLayout(this); picker.setOrientation(LinearLayout.VERTICAL);
        picker.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        picker.setBackground(round(Color.WHITE, 16)); picker.setPadding(dp(4), dp(4), dp(4), dp(8)); picker.setElevation(dp(10));
        picker.setOnTouchListener((v, e) -> { if (e.getAction() == MotionEvent.ACTION_OUTSIDE) { closePicker(); return true; } return false; });
        TextView title = new TextView(this); title.setText("לאיזו שפה לתרגם ל" + contact + "?");
        title.setTextSize(16); title.setTypeface(Typeface.DEFAULT_BOLD); title.setTextColor(Ui.GREEN);
        title.setPadding(dp(14), dp(10), dp(14), dp(8)); picker.addView(title);
        ScrollView sv = new ScrollView(this); LinearLayout list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL); sv.addView(list);
        String cur = Api.langFor(this, contact);
        for (int i = 1; i < Api.LANGS.length; i++) {
            String[] l = Api.LANGS[i];
            TextView it = new TextView(this); it.setText((l[0].equals(cur) ? "✓  " : "     ") + l[1]); it.setTextSize(17);
            it.setTextColor(l[0].equals(cur) ? Ui.GREEN : Ui.INK); it.setPadding(dp(14), dp(11), dp(14), dp(11));
            it.setOnClickListener(v -> { Api.setLang(this, contact, l[0]); closePicker(); again(); });
            list.addView(it);
        }
        picker.addView(sv, new LinearLayout.LayoutParams(-1, dp(400)));
        WindowManager.LayoutParams p = lp(dp(260), -2, 0, 0, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH);
        p.gravity = Gravity.CENTER;
        wm.addView(picker, p);
    }

    private void closePicker() { if (picker != null) { safeRemove(picker); picker = null; } }

    // ---------- כלים ----------
    private AccessibilityNodeInfo first(AccessibilityNodeInfo root, String id) {
        List<AccessibilityNodeInfo> l = root.findAccessibilityNodeInfosByViewId(pkg + ":id/" + id);
        return l.isEmpty() ? null : l.get(0);
    }

    private void place(View v, int x, int y) {
        WindowManager.LayoutParams p = lp(-2, -2, x, y - statusBar(), WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        try { if (v.getParent() == null) wm.addView(v, p); else wm.updateViewLayout(v, p); } catch (Exception ignored) {}
    }

    private void hideAll() {
        if (layer != null) layer.removeAllViews();
        safeRemove(btn); closePicker();
    }

    private void safeRemove(View v) { try { if (v != null && v.getParent() != null) wm.removeView(v); } catch (Exception ignored) {} }

    private WindowManager.LayoutParams lp(int w, int hgt, int x, int y, int flags) {
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(w, hgt,
                WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY, flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.START; p.x = x; p.y = y;
        return p;
    }

    private GradientDrawable round(int color, int r) { GradientDrawable g = new GradientDrawable(); g.setColor(color); g.setCornerRadius(dp(r)); return g; }
    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }
    private int statusBar() {
        int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
        return id > 0 ? getResources().getDimensionPixelSize(id) : 0;
    }
    private void toast(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }
}
