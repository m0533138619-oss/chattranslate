package com.keter.whatstranslate;

import android.accessibilityservice.AccessibilityService;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.widget.*;
import java.util.*;

/**
 * השירות שעובד מעל הוואטסאפ:
 * 1. כפתור שפה בראש הצ'אט  2. תרגום מתחת לכל הודעה  3. כפתור "תרגם" ליד שדה הכתיבה
 */
public class TranslateService extends AccessibilityService {
    private static final String MY_LANG = "he";
    private WindowManager wm;
    private FrameLayout layer;        // שכבת התרגומים (לא נוגעים בה)
    private TextView langBtn;         // כפתור השפה למעלה
    private TextView trBtn;           // כפתור "תרגם"
    private LinearLayout picker, popup;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable refresh = this::refresh;
    private String pkg = "com.whatsapp", contact = "";
    private AccessibilityNodeInfo entryNode;
    private boolean inChat = false;

    @Override protected void onServiceConnected() {
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        layer = new FrameLayout(this);
        wm.addView(layer, lp(WindowManager.LayoutParams.MATCH_PARENT, WindowManager.LayoutParams.MATCH_PARENT, 0, 0,
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS));

        langBtn = chip("תרגום", Color.parseColor("#075E54"));
        langBtn.setOnClickListener(v -> togglePicker());
        trBtn = chip("תרגם", Color.parseColor("#25D366"));
        trBtn.setOnClickListener(v -> translateOutgoing());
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

    // ---------- רענון המסך ----------
    private void refresh() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null || root.getPackageName() == null || !root.getPackageName().toString().startsWith("com.whatsapp")) { hideAll(); return; }
        AccessibilityNodeInfo name = first(root, "conversation_contact_name");
        entryNode = first(root, "entry");
        if (name == null || entryNode == null) { hideAll(); return; }
        inChat = true;
        contact = String.valueOf(name.getText());
        String lang = Api.langFor(this, contact);
        // מספר פולני שלא שמור באנשי הקשר – פולנית אוטומטית
        if (lang.equals("off") && contact.replace(" ", "").startsWith("+48")) { lang = "pl"; Api.setLang(this, contact, "pl"); }
        final String srcLang = lang;

        // כפתור השפה – מעל שם איש הקשר
        Rect r = new Rect(); name.getBoundsInScreen(r);
        langBtn.setText(lang.equals("off") ? "תרגום: כבוי" : "תרגום: " + Api.langName(lang));
        place(langBtn, r.left, r.bottom + dp(2));

        // כפתור "תרגם" – מעל שדה הכתיבה
        Rect er = new Rect(); entryNode.getBoundsInScreen(er);
        place(trBtn, er.left, er.top - dp(40));

        // תרגומים מתחת להודעות
        layer.removeAllViews();
        if (lang.equals("off")) return;
        List<AccessibilityNodeInfo> msgs = root.findAccessibilityNodeInfosByViewId(pkg + ":id/message_text");
        for (AccessibilityNodeInfo m : msgs) {
            CharSequence cs = m.getText(); if (cs == null) continue;
            String text = cs.toString().trim();
            if (text.isEmpty() || Api.isHebrew(text)) continue;
            Rect mr = new Rect(); m.getBoundsInScreen(mr);
            if (mr.height() <= 0) continue;
            String hit = Api.cached(text, MY_LANG);
            if (hit != null) addLabel(hit, mr);
            else Api.translate(this, text, srcLang, MY_LANG, (t, err) -> { if (t != null) { h.removeCallbacks(refresh); h.postDelayed(refresh, 50); } });
        }
    }

    private void addLabel(String text, Rect under) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        tv.setTextColor(Color.parseColor("#0B4F45"));
        tv.setPadding(dp(8), dp(3), dp(8), dp(3));
        tv.setBackground(round(Color.parseColor("#E6F5C8"), 10));
        tv.setMaxWidth(Math.max(under.width(), dp(160)));
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(FrameLayout.LayoutParams.WRAP_CONTENT, FrameLayout.LayoutParams.WRAP_CONTENT);
        p.leftMargin = under.left; p.topMargin = under.bottom - statusBar() + dp(2);
        layer.addView(tv, p);
    }

    // ---------- בחירת שפה ----------
    private void togglePicker() {
        if (picker != null) { safeRemove(picker); picker = null; return; }
        picker = new LinearLayout(this); picker.setOrientation(LinearLayout.VERTICAL);
        picker.setBackground(round(Color.WHITE, 14)); picker.setPadding(dp(6), dp(6), dp(6), dp(6)); picker.setElevation(dp(8));
        ScrollView sv = new ScrollView(this); LinearLayout list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL); sv.addView(list);
        TextView title = new TextView(this); title.setText("שפה עבור " + contact); title.setTextSize(15); title.setTextColor(Color.BLACK); title.setPadding(dp(10), dp(8), dp(10), dp(8));
        picker.addView(title);
        for (String[] l : Api.LANGS) {
            TextView it = new TextView(this); it.setText(l[1]); it.setTextSize(16); it.setTextColor(Color.parseColor("#075E54"));
            it.setPadding(dp(14), dp(10), dp(14), dp(10));
            it.setOnClickListener(v -> { Api.setLang(this, contact, l[0]); safeRemove(picker); picker = null; refresh(); });
            list.addView(it);
        }
        picker.addView(sv, new LinearLayout.LayoutParams(dp(220), dp(360)));
        int[] loc = new int[2]; langBtn.getLocationOnScreen(loc);
        wm.addView(picker, lp(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, loc[0], loc[1] + dp(40),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH));
    }

    // ---------- תרגום ההודעה שאני כותב ----------
    private void translateOutgoing() {
        if (entryNode == null) return;
        String lang = Api.langFor(this, contact);
        if (lang.equals("off")) { toast("קודם בחר שפה בכפתור למעלה"); return; }
        CharSequence cs = entryNode.getText();
        if (cs == null || cs.toString().trim().isEmpty()) { toast("כתוב קודם הודעה"); return; }
        AccessibilityNodeInfo target = entryNode;
        trBtn.setText("מתרגם…");
        Api.translate(this, cs.toString().trim(), "he", lang, (t, err) -> {
            trBtn.setText("תרגם");
            if (t == null) { toast(err); return; }
            showPreview(t, () -> {
                Bundle b = new Bundle();
                b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, t);
                target.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, b);
            });
        });
    }

    private void showPreview(String text, Runnable ok) {
        if (popup != null) safeRemove(popup);
        popup = new LinearLayout(this); popup.setOrientation(LinearLayout.VERTICAL);
        popup.setBackground(round(Color.WHITE, 16)); popup.setPadding(dp(16), dp(14), dp(16), dp(14)); popup.setElevation(dp(10));
        TextView t = new TextView(this); t.setText(text); t.setTextSize(16); t.setTextColor(Color.BLACK);
        popup.addView(t);
        LinearLayout row = new LinearLayout(this); row.setPadding(0, dp(12), 0, 0);
        TextView yes = chip("אשר והכנס", Color.parseColor("#25D366"));
        TextView no = chip("ביטול", Color.GRAY);
        yes.setOnClickListener(v -> { ok.run(); safeRemove(popup); popup = null; });
        no.setOnClickListener(v -> { safeRemove(popup); popup = null; });
        row.addView(yes); row.addView(no);
        ((LinearLayout.LayoutParams) no.getLayoutParams()).setMarginStart(dp(10));
        popup.addView(row);
        WindowManager.LayoutParams p = lp(dp(300), WindowManager.LayoutParams.WRAP_CONTENT, 0, 0, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        p.gravity = Gravity.CENTER;
        wm.addView(popup, p);
    }

    // ---------- כלים ----------
    private AccessibilityNodeInfo first(AccessibilityNodeInfo root, String id) {
        List<AccessibilityNodeInfo> l = root.findAccessibilityNodeInfosByViewId(pkg + ":id/" + id);
        return l.isEmpty() ? null : l.get(0);
    }

    private TextView chip(String text, int color) {
        TextView v = new TextView(this);
        v.setText(text); v.setTextColor(Color.WHITE); v.setTextSize(14);
        v.setPadding(dp(14), dp(7), dp(14), dp(7));
        v.setBackground(round(color, 18)); v.setElevation(dp(4));
        v.setLayoutParams(new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT));
        return v;
    }

    private void place(View v, int x, int y) {
        WindowManager.LayoutParams p = lp(WindowManager.LayoutParams.WRAP_CONTENT, WindowManager.LayoutParams.WRAP_CONTENT, x, y - statusBar(),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        if (v.getParent() == null) wm.addView(v, p); else wm.updateViewLayout(v, p);
    }

    private void hideAll() {
        inChat = false;
        if (layer != null) layer.removeAllViews();
        safeRemove(langBtn); safeRemove(trBtn);
        if (picker != null) { safeRemove(picker); picker = null; }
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
