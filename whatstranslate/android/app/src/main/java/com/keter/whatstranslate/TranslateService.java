package com.keter.whatstranslate;

import android.accessibilityservice.AccessibilityService;
import android.content.Intent;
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
 * השירות שעובד מעל הוואטסאפ:
 * כפתור עגול אחד בצד המסך (אפשר לגרור אותו) – לחיצה פותחת תפריט עם כל הכלים.
 * התרגומים של ההודעות שמגיעות מופיעים מתחתיהן.
 */
public class TranslateService extends AccessibilityService {
    private static final String MY_LANG = "he";
    private WindowManager wm;
    private FrameLayout layer;            // שכבת התרגומים (לא נוגעים בה)
    private ImageView fab;                // הכפתור העגול
    private WindowManager.LayoutParams fabLp;
    private LinearLayout menu, picker, popup;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable refresh = this::refresh;
    private String pkg = "com.whatsapp", contact = "";
    private AccessibilityNodeInfo entryNode;

    @Override protected void onServiceConnected() {
        wm = (WindowManager) getSystemService(WINDOW_SERVICE);
        layer = new FrameLayout(this);
        wm.addView(layer, lp(-1, -1, 0, 0, WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS));
        buildFab();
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

    // ---------- הכפתור העגול ----------
    private void buildFab() {
        int size = dp(54);
        fab = new ImageView(this);
        fab.setImageResource(R.mipmap.ic_launcher);
        fab.setPadding(dp(3), dp(3), dp(3), dp(3));
        GradientDrawable bg = new GradientDrawable(); bg.setShape(GradientDrawable.OVAL); bg.setColor(Color.WHITE);
        fab.setBackground(bg); fab.setElevation(dp(6));
        int sw = getResources().getDisplayMetrics().widthPixels, sh = getResources().getDisplayMetrics().heightPixels;
        fabLp = lp(size, size, Api.prefs(this).getInt("fabX", sw - size - dp(6)), Api.prefs(this).getInt("fabY", sh / 4),
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
        fab.setOnTouchListener(new View.OnTouchListener() {
            int sx, sy; float tx, ty; boolean moved;
            @Override public boolean onTouch(View v, MotionEvent e) {
                switch (e.getAction()) {
                    case MotionEvent.ACTION_DOWN: sx = fabLp.x; sy = fabLp.y; tx = e.getRawX(); ty = e.getRawY(); moved = false; return true;
                    case MotionEvent.ACTION_MOVE:
                        int dx = (int) (e.getRawX() - tx), dy = (int) (e.getRawY() - ty);
                        if (Math.abs(dx) + Math.abs(dy) > dp(8)) moved = true;
                        if (moved) { fabLp.x = sx + dx; fabLp.y = sy + dy; try { wm.updateViewLayout(fab, fabLp); } catch (Exception ignored) {} }
                        return true;
                    case MotionEvent.ACTION_UP:
                        if (moved) Api.prefs(TranslateService.this).edit().putInt("fabX", fabLp.x).putInt("fabY", fabLp.y).apply();
                        else toggleMenu();
                        return true;
                }
                return false;
            }
        });
    }

    // ---------- התפריט ----------
    private void toggleMenu() {
        if (menu != null) { closeMenus(); return; }
        closeMenus();
        String lang = Api.langFor(this, contact);
        boolean show = Api.prefs(this).getBoolean("showTr", true);
        menu = card();
        TextView title = new TextView(this);
        title.setText(contact.isEmpty() ? "WhatsTranslate" : contact);
        title.setTextSize(16); title.setTypeface(Typeface.DEFAULT_BOLD); title.setTextColor(Ui.GREEN);
        title.setPadding(dp(14), dp(10), dp(14), dp(6)); menu.addView(title);

        item("🌐  שפה: " + (lang.equals("off") ? "בחר שפה" : Api.langName(lang)), v -> { closeMenus(); showPicker(); });
        item("✍️  תרגם את מה שכתבתי", v -> { closeMenus(); translateOutgoing(); });
        item(show ? "👁  הסתר תרגומים בצ'אט" : "👁  הצג תרגומים בצ'אט", v -> {
            Api.prefs(this).edit().putBoolean("showTr", !show).apply(); closeMenus(); refresh(); });
        divider();
        item("🎙  הודעה קולית בשפה שלו", v -> { closeMenus(); Intent i = new Intent(this, VoiceActivity.class);
            i.putExtra("lang", Api.langFor(this, contact)); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(i); });
        item("🗣  פנים אל פנים", v -> open(FaceActivity.class));
        item("📷  צילום ותרגום", v -> open(PhotoActivity.class));
        item("📍  כרטיס כתובת לנהג", v -> open(CardActivity.class));
        item("💱  ממיר מטבעות", v -> open(CurrencyActivity.class));
        item("📶  תרגום בלי אינטרנט", v -> open(OfflineActivity.class));
        showCard(menu, dp(260));
    }

    private void item(String text, View.OnClickListener l) {
        TextView it = new TextView(this); it.setText(text); it.setTextSize(16); it.setTextColor(Ui.INK);
        it.setPadding(dp(14), dp(11), dp(14), dp(11)); it.setOnClickListener(l);
        menu.addView(it);
    }
    private void divider() {
        View d = new View(this); d.setBackgroundColor(Color.parseColor("#DFE8E5"));
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(1)); p.setMargins(dp(10), dp(4), dp(10), dp(4));
        menu.addView(d, p);
    }

    private void open(Class<?> cls) {
        closeMenus();
        Intent i = new Intent(this, cls); i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        startActivity(i);
    }

    private void showPicker() {
        picker = card();
        TextView title = new TextView(this); title.setText("השפה של " + contact);
        title.setTextSize(16); title.setTypeface(Typeface.DEFAULT_BOLD); title.setTextColor(Ui.GREEN);
        title.setPadding(dp(14), dp(10), dp(14), dp(8)); picker.addView(title);
        ScrollView sv = new ScrollView(this); LinearLayout list = new LinearLayout(this); list.setOrientation(LinearLayout.VERTICAL); sv.addView(list);
        String cur = Api.langFor(this, contact);
        for (String[] l : Api.LANGS) {
            TextView it = new TextView(this); it.setText((l[0].equals(cur) ? "✓  " : "     ") + l[1]); it.setTextSize(16);
            it.setTextColor(l[0].equals(cur) ? Ui.GREEN : Ui.INK); it.setPadding(dp(14), dp(10), dp(14), dp(10));
            it.setOnClickListener(v -> { Api.setLang(this, contact, l[0]); closeMenus(); refresh(); });
            list.addView(it);
        }
        picker.addView(sv, new LinearLayout.LayoutParams(-1, dp(380)));
        showCard(picker, dp(240));
    }

    private LinearLayout card() {
        LinearLayout c = new LinearLayout(this); c.setOrientation(LinearLayout.VERTICAL);
        c.setBackground(round(Color.WHITE, 16)); c.setPadding(dp(4), dp(4), dp(4), dp(8)); c.setElevation(dp(10));
        c.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        c.setOnTouchListener((v, e) -> { if (e.getAction() == MotionEvent.ACTION_OUTSIDE) { closeMenus(); return true; } return false; });
        return c;
    }

    /** מציג כרטיס ליד הכפתור, בתוך גבולות המסך */
    private void showCard(LinearLayout c, int width) {
        int sw = getResources().getDisplayMetrics().widthPixels, sh = getResources().getDisplayMetrics().heightPixels;
        int x = fabLp.x > sw / 2 ? fabLp.x - width - dp(6) : fabLp.x + dp(60);
        x = Math.max(dp(6), Math.min(x, sw - width - dp(6)));
        int y = Math.max(dp(30), Math.min(fabLp.y, sh - dp(520)));
        wm.addView(c, lp(width, -2, x, y, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH));
    }

    private void closeMenus() {
        if (menu != null) { safeRemove(menu); menu = null; }
        if (picker != null) { safeRemove(picker); picker = null; }
    }

    // ---------- רענון המסך ----------
    private void refresh() {
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null || root.getPackageName() == null) return;
        String rp = root.getPackageName().toString();
        if (rp.equals(getPackageName())) return;               // התפריט שלנו פתוח – לא נוגעים
        if (!rp.startsWith("com.whatsapp")) { hideAll(); return; }
        AccessibilityNodeInfo name = first(root, "conversation_contact_name");
        entryNode = first(root, "entry");
        if (name == null || entryNode == null) { hideAll(); return; }
        contact = String.valueOf(name.getText());
        String lang = Api.langFor(this, contact);
        // מספר פולני שלא שמור באנשי הקשר – פולנית אוטומטית
        if (lang.equals("off") && contact.replace(" ", "").startsWith("+48")) { lang = "pl"; Api.setLang(this, contact, "pl"); }
        final String srcLang = lang;

        if (fab.getParent() == null) wm.addView(fab, fabLp);

        layer.removeAllViews();
        if (lang.equals("off") || !Api.prefs(this).getBoolean("showTr", true)) return;
        List<AccessibilityNodeInfo> msgs = root.findAccessibilityNodeInfosByViewId(pkg + ":id/message_text");
        String ctx = context(msgs);
        for (AccessibilityNodeInfo m : msgs) {
            CharSequence cs = m.getText(); if (cs == null) continue;
            String text = cs.toString().trim();
            if (text.isEmpty() || Api.isHebrew(text)) continue;
            Rect mr = new Rect(); m.getBoundsInScreen(mr);
            if (mr.height() <= 0) continue;
            String hit = Api.cached(text, MY_LANG);
            if (hit != null) addLabel(hit, mr);
            else Api.translate(this, text, srcLang, MY_LANG, ctx, (t, err) -> { if (t != null) { h.removeCallbacks(refresh); h.postDelayed(refresh, 50); } });
        }
    }

    /** ההודעות האחרונות שעל המסך – כדי שה-AI יבין על מה מדברים */
    private String context(List<AccessibilityNodeInfo> msgs) {
        StringBuilder sb = new StringBuilder();
        int from = Math.max(0, msgs.size() - 8);
        for (int i = from; i < msgs.size(); i++) {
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

    // ---------- תרגום ההודעה שאני כותב ----------
    private void translateOutgoing() {
        if (entryNode == null) return;
        String lang = Api.langFor(this, contact);
        if (lang.equals("off")) { toast("קודם בחר שפה בתפריט"); showPicker(); return; }
        entryNode.refresh();
        CharSequence cs = entryNode.getText();
        if (cs == null || cs.toString().trim().isEmpty()) { toast("כתוב קודם הודעה בעברית"); return; }
        AccessibilityNodeInfo target = entryNode;
        toast("מתרגם…");
        String ctx = "";
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root != null) ctx = context(root.findAccessibilityNodeInfosByViewId(pkg + ":id/message_text"));
        Api.translate(this, cs.toString().trim(), "he", lang, ctx, (t, err) -> {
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
        popup = new LinearLayout(this); popup.setOrientation(LinearLayout.VERTICAL); popup.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        popup.setBackground(round(Color.WHITE, 16)); popup.setPadding(dp(16), dp(14), dp(16), dp(14)); popup.setElevation(dp(10));
        TextView head = new TextView(this); head.setText("כך זה יישלח:"); head.setTextSize(14); head.setTextColor(Ui.GREY);
        TextView t = new TextView(this); t.setText(text); t.setTextSize(17); t.setTextColor(Color.BLACK); t.setTextDirection(View.TEXT_DIRECTION_FIRST_STRONG);
        popup.addView(head); popup.addView(t);
        LinearLayout row = new LinearLayout(this); row.setPadding(0, dp(12), 0, 0);
        TextView yes = chip("אשר והכנס", Ui.BRIGHT), no = chip("ביטול", Color.GRAY);
        yes.setOnClickListener(v -> { ok.run(); safeRemove(popup); popup = null; });
        no.setOnClickListener(v -> { safeRemove(popup); popup = null; });
        row.addView(yes); row.addView(no);
        ((LinearLayout.LayoutParams) no.getLayoutParams()).setMarginStart(dp(10));
        popup.addView(row);
        WindowManager.LayoutParams p = lp(dp(300), -2, 0, 0, WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE);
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
        v.setText(text); v.setTextColor(Color.WHITE); v.setTextSize(15);
        v.setPadding(dp(16), dp(9), dp(16), dp(9));
        v.setBackground(round(color, 18));
        v.setLayoutParams(new LinearLayout.LayoutParams(-2, -2));
        return v;
    }

    private void hideAll() {
        if (layer != null) layer.removeAllViews();
        safeRemove(fab);
        closeMenus();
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
