/* ChatTranslate — לוגיקת האפליקציה */
"use strict";
const CFG = window.CT_CONFIG || {};
const DEMO = !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY;
const APP_URL = location.origin + location.pathname.replace(/index\.html$/, "");
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
             set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2));

/* ---------- שפה וטקסטים ---------- */
let UI = S.en, uiLang = "en";
function T(k, v) { let s = (UI && UI[k]) ?? S.en[k] ?? k; if (v) for (const x in v) s = String(s).replaceAll("{" + x + "}", v[x]); return s; }
async function setUiLang(lang) {
  uiLang = lang;
  document.documentElement.lang = lang;
  document.documentElement.dir = RTL.includes(lang) ? "rtl" : "ltr";
  if (S[lang]) { UI = S[lang]; return; }
  const cached = ls.get("ui_" + lang);
  if (cached) { UI = { ...S.en, ...cached }; return; }
  UI = S.en;
  if (DEMO || !me) return;
  try { const r = await B.ai("ui", { lang, strings: S.en }); if (r && r.app) { ls.set("ui_" + lang, r); UI = { ...S.en, ...r }; rerender(); } } catch {}
}
const deviceLang = () => { const l = (navigator.language || "en").slice(0, 2).toLowerCase(); return LANGS.some(x => x[0] === l) ? l : "en"; };

/* ---------- הגדרות מקומיות ---------- */
const prefs = Object.assign({ back: true, culture: true }, ls.get("prefs", {}));
const savePrefs = () => ls.set("prefs", prefs);

/* ---------- שרת אמיתי (Supabase) ---------- */
function RealBackend() {
  const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  let uid = null, typingCh = null;
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async user() { const { data } = await sb.auth.getSession(); uid = data.session?.user?.id || null; return data.session?.user || null; },
    async sendCode(email) { ok(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: APP_URL } })); },
    async verify(email, token) { const d = ok(await sb.auth.verifyOtp({ email, token, type: "email" })); uid = d.user.id; return d.user; },
    async signOut() { await sb.auth.signOut(); },
    async getProfile() { return ok(await sb.from("profiles").select("*").eq("id", uid).maybeSingle()); },
    async saveProfile(p) { return ok(await sb.from("profiles").upsert({ ...p, id: uid }).select().single()); },
    async findUser(q) { return (ok(await sb.rpc("find_user", { q })) || [])[0] || null; },
    async openDirect(other, ctx) { return ok(await sb.rpc("open_direct", { other, ctx: ctx || "" })); },
    async openGroup(title, members, ctx) { return ok(await sb.rpc("open_group", { title, members, ctx: ctx || "" })); },
    async openSelf() { return ok(await sb.rpc("open_self")); },
    async listChats() {
      const mine = ok(await sb.from("chat_members").select("chat_id,last_read_at,chats(*)").eq("user_id", uid));
      const ids = mine.map(m => m.chat_id);
      if (!ids.length) return [];
      const all = ok(await sb.from("chat_members").select("chat_id,user_id,last_read_at,profiles(id,name,lang,phone,email)").in("chat_id", ids));
      return Promise.all(mine.map(async m => {
        const last = ok(await sb.from("messages").select("*").eq("chat_id", m.chat_id).order("created_at", { ascending: false }).limit(1))[0] || null;
        const { count } = await sb.from("messages").select("id", { count: "exact", head: true })
          .eq("chat_id", m.chat_id).neq("sender_id", uid).gt("created_at", m.last_read_at);
        return { ...m.chats, my_last_read: m.last_read_at, last, unread: count || 0,
          members: all.filter(x => x.chat_id === m.chat_id).map(x => ({ user_id: x.user_id, last_read_at: x.last_read_at, ...x.profiles })) };
      }));
    },
    async updateChat(id, patch) { ok(await sb.from("chats").update(patch).eq("id", id)); },
    async listMessages(chatId) { return ok(await sb.from("messages").select("*").eq("chat_id", chatId).order("created_at", { ascending: true }).limit(500)); },
    async sendMessage(row) { return ok(await sb.from("messages").insert({ ...row, sender_id: uid }).select().single()); },
    async updateMessage(id, patch) { ok(await sb.from("messages").update(patch).eq("id", id)); },
    async markRead(chatId) { ok(await sb.from("chat_members").update({ last_read_at: new Date().toISOString() }).eq("chat_id", chatId).eq("user_id", uid)); },
    async upload(blob, ext) {
      const path = `${uid}/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
      ok(await sb.storage.from("media").upload(path, blob, { contentType: blob.type || undefined }));
      return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    },
    subscribe(h) {
      sb.channel("db-" + uid)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, p => h.msg(p.new, "INSERT"))
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, p => h.msg(p.new, "UPDATE"))
        .on("postgres_changes", { event: "*", schema: "public", table: "chat_members" }, p => h.member(p.new, p.eventType))
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chats" }, p => h.chat(p.new))
        .subscribe();
    },
    joinTyping(chatId, cb) {
      if (typingCh) sb.removeChannel(typingCh);
      typingCh = sb.channel("typing-" + chatId).on("broadcast", { event: "t" }, p => { if (p.payload.u !== uid) cb(p.payload.u); }).subscribe();
    },
    leaveTyping() { if (typingCh) sb.removeChannel(typingCh); typingCh = null; },
    sendTyping() { typingCh?.send({ type: "broadcast", event: "t", payload: { u: uid } }); },
    async ai(action, body) {
      const { data, error } = await sb.functions.invoke("ai", { body: { action, ...body } });
      if (error) throw error; if (data?.error) throw new Error(data.error); return data;
    },
    async searchAll(q, lang) {
      const s = q.replace(/[%,()*]/g, " ");
      return ok(await sb.from("messages").select("*").or(`text.ilike.*${s}*,translations->>${lang}.ilike.*${s}*`).order("created_at", { ascending: false }).limit(40));
    },
    async savePush(sub) { ok(await sb.from("push_subs").upsert({ user_id: uid, endpoint: sub.endpoint, sub })); },
  };
}

/* ---------- מצב הדגמה (בלי שרת) ---------- */
function DemoBackend() {
  const myId = "me";
  const db = ls.get("demo_db", null) || {
    profiles: { me: null, u2: { id: "u2", name: "Somchai", lang: "th", phone: "0500000000", email: "somchai@example.com" },
                u3: { id: "u3", name: "Olga", lang: "ru", phone: "0511111111", email: "olga@example.com" } },
    chats: [], members: [], messages: [],
  };
  const save = () => ls.set("demo_db", db);
  let H = null, typingCb = null;
  const now = () => new Date().toISOString();
  const mkChat = (kind, extra, ids) => { const c = { id: rid(), kind, context: "", glossary: [], pinned_message_id: null, last_message_at: now(), ...extra };
    db.chats.push(c); ids.forEach(u => db.members.push({ chat_id: c.id, user_id: u, last_read_at: "1970-01-01T00:00:00Z" })); save(); return c.id; };
  const fake = (text, lang) => `⟨${langName(lang)}⟩ ${text}`;
  const autoReply = (chatId) => {
    const c = db.chats.find(x => x.id === chatId); if (!c || c.kind === "self") return;
    const other = db.members.find(m => m.chat_id === chatId && m.user_id !== myId); if (!other) return;
    setTimeout(() => { other.last_read_at = now(); save(); H?.member(other, "UPDATE"); typingCb?.(other.user_id); }, 700);
    setTimeout(() => {
      const myLang = db.profiles.me?.lang || "he";
      const m = { id: rid(), chat_id: chatId, sender_id: other.user_id, kind: "text", text: other.user_id === "u2" ? "ได้ครับ เข้าใจแล้ว" : "Хорошо, понял",
        src_lang: db.profiles[other.user_id].lang, translations: { [myLang]: myLang === "he" ? "בסדר, הבנתי (תרגום לדוגמה)" : "OK, got it (sample translation)" }, meta: {}, created_at: now() };
      db.messages.push(m); c.last_message_at = m.created_at; save(); H?.msg(m, "INSERT");
    }, 2200);
  };
  return {
    async user() { return db.profiles.me ? { id: myId, email: db.profiles.me.email } : (ls.get("demo_in", false) ? { id: myId } : null); },
    async sendCode() { await sleep(300); },
    async verify() { ls.set("demo_in", true); return { id: myId }; },
    async signOut() { localStorage.removeItem("demo_db"); localStorage.removeItem("demo_in"); },
    async getProfile() { return db.profiles.me; },
    async saveProfile(p) { db.profiles.me = { ...(db.profiles.me || {}), ...p, id: myId };
      if (!db.chats.length) { const c = mkChat("direct", {}, [myId, "u2"]);
        db.messages.push({ id: rid(), chat_id: c, sender_id: "u2", kind: "text", text: "สวัสดีครับ พรุ่งนี้เริ่มงานกี่โมง", src_lang: "th",
          translations: { [p.lang]: p.lang === "he" ? "שלום, מחר מתחילים לעבוד באיזו שעה? (תרגום לדוגמה)" : "Hello, what time do we start work tomorrow? (sample)" }, meta: {}, created_at: now() }); }
      save(); return db.profiles.me; },
    async findUser(q) { const d = q.replace(/\D/g, ""); return Object.values(db.profiles).find(p => p && p.id !== myId &&
      ((p.email || "").toLowerCase() === q.trim().toLowerCase() || (d.length >= 9 && (p.phone || "").replace(/\D/g, "").endsWith(d.slice(-9))))) || null; },
    async openDirect(other, ctx) { const ex = db.chats.find(c => c.kind === "direct" && db.members.some(m => m.chat_id === c.id && m.user_id === other));
      return ex ? ex.id : mkChat("direct", { context: ctx || "" }, [myId, other]); },
    async openGroup(title, ids, ctx) { return mkChat("group", { title, context: ctx || "" }, [myId, ...ids]); },
    async openSelf() { const ex = db.chats.find(c => c.kind === "self"); return ex ? ex.id : mkChat("self", { self_target_lang: "en" }, [myId]); },
    async listChats() {
      return db.chats.filter(c => db.members.some(m => m.chat_id === c.id && m.user_id === myId)).map(c => {
        const mine = db.members.find(m => m.chat_id === c.id && m.user_id === myId);
        const msgs = db.messages.filter(m => m.chat_id === c.id);
        return { ...c, my_last_read: mine.last_read_at, last: msgs[msgs.length - 1] || null,
          unread: msgs.filter(m => m.sender_id !== myId && m.created_at > mine.last_read_at).length,
          members: db.members.filter(m => m.chat_id === c.id).map(m => ({ user_id: m.user_id, last_read_at: m.last_read_at, ...db.profiles[m.user_id] })) };
      });
    },
    async updateChat(id, patch) { const c = db.chats.find(x => x.id === id); Object.assign(c, patch); save(); H?.chat(c); },
    async listMessages(chatId) { return db.messages.filter(m => m.chat_id === chatId); },
    async sendMessage(row) { const m = { id: rid(), created_at: now(), meta: {}, translations: {}, ...row, sender_id: myId };
      db.messages.push(m); const c = db.chats.find(x => x.id === m.chat_id); c.last_message_at = m.created_at; save(); setTimeout(() => H?.msg(m, "INSERT")); autoReply(m.chat_id); return m; },
    async updateMessage(id, patch) { const m = db.messages.find(x => x.id === id); Object.assign(m, patch); save(); H?.msg(m, "UPDATE"); },
    async markRead(chatId) { const m = db.members.find(x => x.chat_id === chatId && x.user_id === myId); if (m) { m.last_read_at = now(); save(); } },
    async upload(blob) { return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }); },
    subscribe(h) { H = h; },
    joinTyping(_, cb) { typingCb = cb; }, leaveTyping() { typingCb = null; }, sendTyping() {},
    async ai(action, b) {
      await sleep(450);
      if (action === "translate") { const tr = {}; (b.targets || []).forEach(l => tr[l] = l === b.src_hint ? b.text : fake(b.text, l));
        return { src_lang: b.src_hint, translations: tr, back: b.back_lang ? b.text : undefined, warning: /!!!/.test(b.text) ? "(הדגמה) כך תיראה אזהרת תרבות." : "" }; }
      if (action === "voice") { const t = "(הקלטה לדוגמה — במצב הדגמה אין תמלול אמיתי)"; const tr = {}; (b.targets || []).forEach(l => tr[l] = fake(t, l)); return { src_lang: b.src_hint, transcript: t, translations: tr }; }
      if (action === "rephrase") return { text: "(הדגמה) כאן יופיע הסבר במילים פשוטות." };
      if (action === "ocr") return { original: "DEMO TEXT", translation: "(הדגמה) כאן יופיע תרגום הטקסט שבתמונה", items: [{ o: "EXIT", t: "(הדגמה) יציאה" }, { o: "NO PARKING", t: "(הדגמה) אין חניה" }] };
      if (action === "summary") return { text: "• (הדגמה) כאן יופיע סיכום השיחה\n• מה סוכם\n• משימות פתוחות" };
      if (action === "doc") return { title: "Demo", html: "<h2>(הדגמה)</h2><p>כאן יופיע המסמך המתורגם, עם כותרות, פסקאות וטבלאות.</p>" };
      return {};
    },
    async searchAll(q) { return db.messages.filter(m => (m.text + JSON.stringify(m.translations)).toLowerCase().includes(q.toLowerCase())); },
    async savePush() {},
  };
}

const B = DEMO ? DemoBackend() : RealBackend();

/* ---------- מצב ---------- */
let me = null, chats = [], cur = null, msgs = [], view = "home";
const st = { showOrig: new Set(), open: null, simple: {}, typing: null, search: "", homeSearch: "", busy: false, aiQ: new Set() };
let installEvt = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });

/* ---------- עזרים לממשק ---------- */
function toast(msg, ms = 2200) { const d = document.createElement("div"); d.className = "toast"; d.textContent = msg; $("#app").appendChild(d); setTimeout(() => d.remove(), ms); }
function sheet(html, onMount) { closeSheet(); const o = document.createElement("div"); o.className = "ov"; o.id = "ov";
  o.innerHTML = `<div class="sheet">${html}</div>`; o.addEventListener("click", e => { if (e.target === o) closeSheet(); }); $("#app").appendChild(o); onMount && onMount(o); return o; }
function closeSheet() { $("#ov")?.remove(); }
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  search: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 9.5 16a6.5 6.5 0 0 0 4.2-1.6l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M2 21 23 12 2 3v7l15 2-15 2z"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z"/></svg>',
  clip: '<svg viewBox="0 0 24 24"><path d="M16.5 6v11.5a4 4 0 0 1-8 0V5a2.5 2.5 0 0 1 5 0v10.5a1 1 0 0 1-2 0V6H10v9.5a2.5 2.5 0 0 0 5 0V5a4 4 0 0 0-8 0v12.5a5.5 5.5 0 0 0 11 0V6h-1.5z"/></svg>',
};
const demoBar = () => DEMO ? `<div class="demo">${esc(T("demo"))}</div>` : "";
const initial = n => (n || "?").trim().charAt(0).toUpperCase();
const fmtTime = iso => new Date(iso).toLocaleTimeString(uiLang, { hour: "2-digit", minute: "2-digit" });
const fmtDay = iso => { const d = new Date(iso), t = new Date(); if (d.toDateString() === t.toDateString()) return "";
  return d.toLocaleDateString(uiLang, { day: "numeric", month: "short" }); };
const langSelect = (id, val) => `<select class="in" id="${id}">${LANGS.map(([c, n]) => `<option value="${c}" ${c === val ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
const blobB64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
function speak(text, lang) {
  if (!("speechSynthesis" in window) || !text) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang;
  const v = speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(lang)); if (v) u.voice = v;
  speechSynthesis.speak(u);
}
function nav(v, push = true) { view = v; if (push) history.pushState({ v, c: cur?.id }, ""); rerender(); }
addEventListener("popstate", e => {
  if ($("#ov")) { closeSheet(); history.pushState({ v: view, c: cur?.id }, ""); return; }
  stopMedia(); B.leaveTyping();
  const s = e.state; if (!s || s.v === "home") { cur = null; view = "home"; loadChats().then(rerender); return; }
  view = s.v; rerender();
});

/* ---------- שיחות ---------- */
const others = c => (c.members || []).filter(m => m.user_id !== me.id);
const chatTitle = c => c.kind === "self" ? T("selfChat") : c.kind === "group" ? (c.title || T("newGroup")) : (others(c)[0]?.name || "?");
const targetLangs = c => c.kind === "self" ? [c.self_target_lang || "en"] : [...new Set(others(c).map(m => m.lang).filter(Boolean))];
function msgText(m, c, lang = me.lang) {
  if (m.sender_id === me.id && c.kind !== "self") return m.text;
  if (c.kind === "self") { const tl = m.src_lang && m.src_lang !== me.lang ? me.lang : (c.self_target_lang || "en"); return m.translations?.[tl] ?? null; }
  if (m.src_lang === lang) return m.text;
  return m.translations?.[lang] ?? null;
}
const previewText = (m, c) => { if (!m) return ""; const ic = { voice: "🎤 ", image: "📷 ", location: "📍 ", task: "✅ " }[m.kind] || "";
  return ic + (m.sender_id === me.id ? m.text : (msgText(m, c) ?? m.text)); };
async function loadChats() { try { chats = await B.listChats(); } catch (e) { console.error(e); } }
async function openChat(id, highlight) {
  await loadChats(); cur = chats.find(c => c.id === id); if (!cur) return;
  msgs = await B.listMessages(id); st.open = null; st.search = ""; st.highlight = highlight || null;
  B.joinTyping(id, u => { st.typing = u; renderHeaderSub(); clearTimeout(st.tt); st.tt = setTimeout(() => { st.typing = null; renderHeaderSub(); }, 3000); });
  B.markRead(id).catch(() => {});
  nav("chat");
}
function historyFor(c, n = 8) {
  return msgs.slice(-n).map(m => ({ who: m.sender_id === me.id ? me.name : (c.members.find(x => x.user_id === m.sender_id)?.name || "?"), text: m.text }));
}
// השלמת תרגום חסר (הודעה שהגיעה בלי תרגום לשפה שלי / שינוי שפת יעד)
async function ensureTr(m, c, lang) {
  const key = m.id + lang; if (st.aiQ.has(key) || !m.text) return; st.aiQ.add(key);
  try {
    const r = await B.ai("translate", { text: m.text, src_hint: m.src_lang, targets: [lang], context: c.context, glossary: c.glossary, history: historyFor(c) });
    const tr = { ...(m.translations || {}), ...(r.translations || {}) };
    m.translations = tr; await B.updateMessage(m.id, { translations: tr }); renderMsgs();
  } catch (e) { console.error(e); }
}

/* ---------- כניסה ---------- */
function renderLogin(step = 1, email = "") {
  $("#app").innerHTML = `${demoBar()}<div class="center hero">
    <img class="logo" src="icon-192.png" alt=""><h1>${esc(T("app"))}</h1><p>${esc(T("loginSub"))}</p>
    ${step === 1 ? `<div class="f"><label>${esc(T("email"))}</label><input class="in" id="em" type="email" inputmode="email" autocomplete="email" dir="ltr" value="${esc(email)}"></div>
      <button class="btn" id="go">${esc(T("sendCode"))}</button>`
    : `<div class="warnbox">${esc(T("linkSent", { email }))}</div><div class="f"><label>${esc(T("code"))}</label><input class="in" id="cd" inputmode="numeric" autocomplete="one-time-code" dir="ltr" maxlength="10"></div>
      <button class="btn" id="go">${esc(T("verify"))}</button><button class="btn alt" id="bk">${esc(T("back"))}</button>`}
  </div>`;
  const go = $("#go");
  if (step === 1) go.onclick = async () => { const e = $("#em").value.trim(); if (!/\S+@\S+\.\S+/.test(e)) return toast(T("email"));
    go.disabled = true; try { await B.sendCode(e); renderLogin(2, e); } catch (x) { toast(x.message || T("error")); go.disabled = false; } };
  else { $("#bk").onclick = () => renderLogin(1, email);
    const chk = async () => { if (me) return; const u = await B.user().catch(() => null); if (u) { removeEventListener("focus", chk); await afterLogin(u.email); } };
    addEventListener("focus", chk);
    go.onclick = async () => { go.disabled = true; try { await B.verify(email, $("#cd").value.trim()); await afterLogin(email); } catch (x) { toast(x.message || T("error")); go.disabled = false; } }; }
}
function renderProfile(email) {
  const p = me || { name: "", phone: "", lang: deviceLang(), email };
  $("#app").innerHTML = `${demoBar()}<div class="top"><h1>${esc(T("profileTitle"))}</h1></div><div class="scroll" style="padding:16px">
    <div class="f"><label>${esc(T("name"))}</label><input class="in" id="nm" value="${esc(p.name)}"></div>
    <div class="f"><label>${esc(T("phone"))}</label><input class="in" id="ph" type="tel" inputmode="tel" dir="ltr" value="${esc(p.phone || "")}"></div>
    <div class="f"><label>${esc(T("myLang"))}</label>${langSelect("lg", p.lang)}</div>
    <button class="btn" id="sv">${esc(T("continue"))}</button></div>`;
  $("#lg").onchange = async e => { await setUiLang(e.target.value); };
  $("#sv").onclick = async () => {
    const name = $("#nm").value.trim(); if (!name) return toast(T("name"));
    try { me = await B.saveProfile({ name, phone: $("#ph").value.trim() || null, lang: $("#lg").value, email: p.email || email || null });
      await setUiLang(me.lang); await startApp(); } catch (x) { toast(x.message || T("error")); }
  };
}
async function afterLogin(email) {
  me = await B.getProfile();
  if (!me || !me.name) return renderProfile(email);
  await setUiLang(me.lang); await startApp();
}

/* ---------- מסך ראשי ---------- */
async function startApp() {
  B.subscribe({ msg: onMsg, member: onMember, chat: onChat });
  await loadChats();
  history.replaceState({ v: "home" }, ""); view = "home"; rerender();
  // פרמטרים בכתובת: הוספה מ-QR/הזמנה, פתיחת שיחה מהתראה, שיתוף מאפליקציה אחרת
  const q = new URLSearchParams(location.search); const pend = ls.get("pending_add", null);
  const add = q.get("add") || pend; if (add && add !== me.id) { ls.set("pending_add", null); askContext(async ctx => openChat(await B.openDirect(add, ctx))); }
  if (q.get("chat")) openChat(q.get("chat"));
  const sh = q.get("text") || q.get("title"); if (sh) showShared([q.get("title"), q.get("text"), q.get("url")].filter(Boolean).join("\n"));
  if (q.toString()) history.replaceState({ v: "home" }, "", location.pathname);
}
function renderHome() {
  const list = chats.filter(c => c.kind !== "self").sort((a, b) => (b.last_message_at || "").localeCompare(a.last_message_at || ""));
  const self = chats.find(c => c.kind === "self");
  const q = st.homeSearch.toLowerCase();
  const shown = q ? list.filter(c => chatTitle(c).toLowerCase().includes(q)) : list;
  $("#app").innerHTML = `${demoBar()}<div class="top"><h1>${esc(T("app"))}</h1>
    <button class="ib" id="hs" title="${esc(T("search"))}">${ICON.search}</button>
    <button class="ib" id="hc" title="${esc(T("liveCam"))}">${ICON.cam}</button>
    <button class="ib" id="hm">${ICON.menu}</button></div>
    ${st.homeSearchOpen ? `<div class="searchbar"><input class="in" id="hq" placeholder="${esc(T("search"))}" value="${esc(st.homeSearch)}"></div>` : ""}
    <div class="scroll" id="hl">
      <div class="row" data-self="1"><div class="av self">文</div><div class="grow"><div class="t1">${esc(T("selfChat"))}</div>
        <div class="t2"><span>${esc(self?.last ? previewText(self.last, self) : T("selfSub"))}</span></div></div></div>
      ${shown.map(c => `<div class="row" data-c="${c.id}"><div class="av">${c.kind === "group" ? "👥" : esc(initial(chatTitle(c)))}</div><div class="grow">
        <div class="t1"><span>${esc(chatTitle(c))} ${c.kind === "direct" ? `<span class="lang">${esc(langName(others(c)[0]?.lang))}</span>` : ""}</span><small>${c.last ? fmtTime(c.last.created_at) : ""}</small></div>
        <div class="t2"><span style="overflow:hidden;text-overflow:ellipsis">${esc(previewText(c.last, c))}</span>${c.unread ? `<span class="badge">${c.unread}</span>` : ""}</div></div></div>`).join("")}
      ${!list.length ? `<div class="empty">${esc(T("noChats"))}</div>` : ""}
      <div id="sres"></div>
    </div><button class="fab" id="fab">+</button>`;
  $("#hs").onclick = () => { st.homeSearchOpen = !st.homeSearchOpen; st.homeSearch = ""; rerender(); $("#hq")?.focus(); };
  $("#hc").onclick = () => nav("cam");
  $("#hm").onclick = homeMenu;
  $("#fab").onclick = newChatSheet;
  $("#hl").onclick = async e => { const r = e.target.closest("[data-c],[data-self],[data-m]"); if (!r) return;
    if (r.dataset.self) return openChat(await B.openSelf());
    if (r.dataset.m) return openChat(r.dataset.mc, r.dataset.m);
    openChat(r.dataset.c); };
  const hq = $("#hq"); if (hq) { hq.oninput = () => { st.homeSearch = hq.value; clearTimeout(st.hst); st.hst = setTimeout(homeSearch, 400);
      const pos = hq.selectionStart; rerender(); const n = $("#hq"); n.focus(); n.setSelectionRange(pos, pos); }; }
  if (st.homeSearch.length > 1) homeSearch(true);
}
async function homeSearch(cachedOnly) {
  const q = st.homeSearch.trim(); const box = $("#sres"); if (!box || q.length < 2) return;
  if (!cachedOnly || !st.sres) st.sres = await B.searchAll(q, me.lang).catch(() => []);
  box.innerHTML = (st.sres || []).map(m => { const c = chats.find(x => x.id === m.chat_id); if (!c) return "";
    return `<div class="row" data-m="${m.id}" data-mc="${c.id}"><div class="grow"><div class="t1"><span>${esc(chatTitle(c))}</span><small>${fmtTime(m.created_at)}</small></div>
      <div class="t2">${esc(previewText(m, c))}</div></div></div>`; }).join("");
}
function homeMenu() {
  sheet(`<div class="menu">
    <button data-v="broadcast"><span class="e">📣</span>${esc(T("broadcast"))}</button>
    <button data-v="docs"><span class="e">📄</span>${esc(T("docs"))}</button>
    <button data-v="cam"><span class="e">📷</span>${esc(T("liveCam"))}</button>
    <button data-v="phrases"><span class="e">⭐</span>${esc(T("phrases"))}</button>
    <button data-v="settings"><span class="e">⚙️</span>${esc(T("settings"))}</button>
    <button data-v="help"><span class="e">❓</span>${esc(T("help"))}</button></div>`,
    o => o.onclick = e => { const b = e.target.closest("[data-v]"); if (b) { closeSheet(); nav(b.dataset.v); } });
}

/* ---------- שיחה חדשה / QR / קבוצה ---------- */
function askContext(cb) {
  sheet(`<h2>${esc(T("ctxTitle"))}</h2><p class="s">${esc(T("ctxSub"))}</p>
    <textarea class="in" id="cx" placeholder="${esc(T("ctxPh"))}"></textarea>
    <div class="chips">${(UI.ctxEx || S.en.ctxEx).map(x => `<button data-x="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    <button class="btn" id="cs">${esc(T("save"))}</button><button class="btn alt" id="ck">${esc(T("skip"))}</button>`, o => {
    o.querySelector(".chips").onclick = e => { const b = e.target.closest("[data-x]"); if (b) $("#cx").value = b.dataset.x; };
    $("#cs").onclick = () => { const v = $("#cx").value.trim(); closeSheet(); cb(v); };
    $("#ck").onclick = () => { closeSheet(); cb(""); };
  });
}
function newChatSheet() {
  sheet(`<h2>${esc(T("newChat"))}</h2>
    <div class="f"><label>${esc(T("byPhone"))}</label><div style="display:flex;gap:6px"><input class="in" id="fq" dir="ltr"><button class="btn" style="width:auto;margin:0" id="fg">${esc(T("find"))}</button></div></div>
    <div id="fr"></div>
    <div class="menu"><button id="sq"><span class="e">📷</span>${esc(T("scanQr"))}</button>
    <button id="mq"><span class="e">🔳</span>${esc(T("myQr"))}</button>
    <button id="ng"><span class="e">👥</span>${esc(T("newGroup"))}</button></div>`, () => {
    $("#fg").onclick = async () => {
      const q = $("#fq").value.trim(); if (!q) return; const fr = $("#fr"); fr.innerHTML = `<span class="spin"></span>`;
      const u = await B.findUser(q).catch(() => null);
      if (u) { closeSheet(); askContext(async ctx => openChat(await B.openDirect(u.id, ctx))); return; }
      const link = `${APP_URL}?add=${me.id}`, txt = T("inviteText", { link });
      const ph = q.replace(/\D/g, "").replace(/^0/, "972");
      fr.innerHTML = `<div class="warnbox">${esc(T("notFound", { q }))}</div>
        ${/@/.test(q) ? `<a class="btn" style="display:block;text-align:center;text-decoration:none" href="mailto:${esc(q)}?subject=ChatTranslate&body=${encodeURIComponent(txt)}">${esc(T("inviteMail"))}</a>`
          : `<a class="btn green" style="display:block;text-align:center;text-decoration:none" target="_blank" href="https://wa.me/${ph}?text=${encodeURIComponent(txt)}">${esc(T("inviteWa"))}</a>`}`;
    };
    $("#sq").onclick = () => { closeSheet(); nav("scan"); };
    $("#mq").onclick = showMyQr;
    $("#ng").onclick = newGroupSheet;
  });
}
function showMyQr() {
  const link = `${APP_URL}?add=${me.id}`; let img = "";
  try { const q = qrcode(0, "M"); q.addData(link); q.make(); img = q.createDataURL(8, 8); } catch {}
  sheet(`<h2>${esc(T("myQr"))}</h2><div class="qr"><img src="${img}" alt="QR"></div><p class="s" style="text-align:center">${esc(me.name)}</p>
    <button class="btn" id="shl">${esc(T("invite"))}</button>`, () => {
    $("#shl").onclick = async () => { const txt = T("inviteText", { link });
      if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else { await navigator.clipboard.writeText(txt).catch(() => {}); toast(T("copied")); } };
  });
}
function contactsList() { const m = new Map(); chats.filter(c => c.kind === "direct").forEach(c => others(c).forEach(o => m.set(o.user_id, o))); return [...m.values()]; }
function newGroupSheet() {
  const cs = contactsList();
  sheet(`<h2>${esc(T("newGroup"))}</h2><div class="f"><label>${esc(T("groupName"))}</label><input class="in" id="gn"></div>
    <p class="s">${esc(T("pickPeople"))}</p>${cs.map(c => `<label class="pick"><input type="checkbox" value="${c.user_id}"> ${esc(c.name)} <span class="lang">${esc(langName(c.lang))}</span></label>`).join("") || `<p class="s">${esc(T("noChats"))}</p>`}
    <button class="btn" id="gc">${esc(T("create"))}</button>`, o => {
    $("#gc").onclick = () => { const ids = [...o.querySelectorAll("input:checked")].map(i => i.value), t = $("#gn").value.trim();
      if (!t || !ids.length) return toast(T("pickPeople")); closeSheet(); askContext(async ctx => openChat(await B.openGroup(t, ids, ctx))); };
  });
}

/* ---------- מסך שיחה ---------- */
function renderChat() {
  const c = cur, self = c.kind === "self";
  $("#app").innerHTML = `${demoBar()}<div class="top">
    <button class="ib" id="cb">${ICON.back}</button>
    <div class="av ${self ? "self" : ""}" style="width:38px;height:38px;font-size:16px">${self ? "文" : c.kind === "group" ? "👥" : esc(initial(chatTitle(c)))}</div>
    <div class="grow"><h1 style="font-size:17px">${esc(chatTitle(c))}</h1><div class="sub" id="csub"></div></div>
    <button class="ib" id="cm">${ICON.menu}</button></div>
    ${st.searchOpen ? `<div class="searchbar"><input class="in" id="cq" placeholder="${esc(T("searchIn"))}" value="${esc(st.search)}"><button class="ib" id="cqx" style="color:var(--mut)">✕</button></div>` : ""}
    <div id="pin"></div><div class="msgs" id="ms"></div>
    <div class="comp"><button class="ib" id="att">${ICON.clip}</button>
      <div class="box"><textarea id="tx" rows="1" placeholder="${esc(T("typeMsg"))}"></textarea></div>
      <button class="send" id="sd">${ICON.mic}</button></div>
    <input type="file" id="fimg" accept="image/*" hidden><input type="file" id="fcam" accept="image/*" capture="environment" hidden>`;
  renderHeaderSub(); renderPin(); renderMsgs(true);
  $("#cb").onclick = () => history.back();
  $("#cm").onclick = chatMenu;
  const tx = $("#tx"), sd = $("#sd");
  tx.oninput = () => { tx.style.height = "auto"; tx.style.height = Math.min(tx.scrollHeight, 120) + "px";
    sd.innerHTML = tx.value.trim() ? ICON.send : ICON.mic;
    if (!self && Date.now() - (st.lastTyping || 0) > 2000) { st.lastTyping = Date.now(); B.sendTyping(c.id); } };
  tx.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(pointer:fine)").matches) { e.preventDefault(); doSend(); } };
  sd.onclick = () => { if (tx.value.trim()) doSend(); };
  sd.onpointerdown = e => { if (!tx.value.trim()) { e.preventDefault(); startRec(); } };
  sd.onpointerup = sd.onpointerleave = () => { if (st.rec) stopRec(); };
  $("#att").onclick = attachSheet;
  $("#fimg").onchange = e => sendImage(e.target.files[0], false);
  $("#fcam").onchange = e => sendImage(e.target.files[0], true);
  $("#ms").onclick = msgClick;
  const cq = $("#cq"); if (cq) { cq.focus(); cq.oninput = () => { st.search = cq.value; renderMsgs(); }; $("#cqx").onclick = () => { st.searchOpen = false; st.search = ""; renderChat(); }; }
}
function renderHeaderSub() {
  const el = $("#csub"); if (!el || !cur) return;
  if (st.typing && cur.kind !== "self") { const n = cur.kind === "group" ? (cur.members.find(m => m.user_id === st.typing)?.name + " ") : "";
    el.innerHTML = `<span class="typing">${esc(n + T("typing"))}</span>`; return; }
  if (cur.kind === "self") { el.innerHTML = `<span class="selbar">${esc(T("targetLang"))} <select id="tl">${LANGS.map(([c, n]) => `<option value="${c}" ${c === cur.self_target_lang ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></span>`;
    $("#tl").onchange = async e => { cur.self_target_lang = e.target.value; await B.updateChat(cur.id, { self_target_lang: e.target.value }); renderMsgs(); }; return; }
  if (cur.kind === "group") { el.textContent = T("members", { n: cur.members.length }); return; }
  const o = others(cur)[0]; el.textContent = langName(o?.lang);
}
function renderPin() {
  const el = $("#pin"); if (!el) return; const m = msgs.find(x => x.id === cur.pinned_message_id);
  el.innerHTML = m ? `<div class="pinbar">📌<div class="grow" data-goto="${m.id}"><b>${esc(T("pinned"))}:</b> ${esc(msgText(m, cur) ?? m.text)}</div><button data-unpin="1">✕</button></div>` : "";
  el.onclick = e => { if (e.target.closest("[data-unpin]")) return pinMsg(null); const g = e.target.closest("[data-goto]");
    if (g) { st.highlight = g.dataset.goto; renderMsgs(); } };
}
function isRead(m) { const o = others(cur); return o.length && o.every(x => (x.last_read_at || "") >= m.created_at); }
function bubble(m) {
  const c = cur, mine = m.sender_id === me.id, self = c.kind === "self";
  const who = !mine && c.kind === "group" ? `<div class="who">${esc(c.members.find(x => x.user_id === m.sender_id)?.name || "")}</div>` : "";
  let main = msgText(m, c);
  const needLang = self ? (m.src_lang && m.src_lang !== me.lang ? me.lang : (c.self_target_lang || "en")) : me.lang;
  if (main == null) { main = null; if (m.text) ensureTr(m, c, needLang); }
  const showOrig = self || (!mine && st.showOrig.has(m.id));
  let body = "";
  if (m.kind === "image") body += `<img src="${esc(m.media_url)}" loading="lazy" alt="">`;
  if (m.kind === "voice") body += `<audio controls preload="none" src="${esc(m.media_url)}"></audio>`;
  if (m.kind === "location") { const { lat, lng } = m.meta || {};
    body += `<a href="https://www.google.com/maps?q=${lat},${lng}" target="_blank" rel="noopener">📍 ${esc(T("openMap"))}</a><div class="orig" style="border:0">${(+lat).toFixed(5)}, ${(+lng).toFixed(5)}</div>`; }
  if (m.kind === "task") { const d = m.meta?.done;
    body += `<div class="task"><div class="box ${d ? "on" : ""}" data-task="${m.id}">${d ? "✓" : ""}</div><div class="main">${main == null ? `<span class="spin"></span>` : esc(main)}
      <div class="orig" style="border:0;margin:0">${d ? esc(T("doneBy", { name: d })) : esc(T("notDone"))}</div></div></div>`; }
  else if (m.text) body += `<div class="main">${main == null ? `<span class="spin"></span> ${esc(T("translating"))}` : hl(main)}</div>`;
  if (showOrig && m.text) body += `<div class="orig">${self ? "" : esc(T("original")) + " · "}${hl(m.text)}</div>`;
  if (mine && !self && prefs.back && m.meta?.back) body += `<div class="backtr">↩ ${esc(T("backTr"))}: ${esc(m.meta.back)}</div>`;
  const ocr = m.meta?.ocr?.[me.lang]; if (ocr) body += `<div class="simple">🔤 ${esc(ocr)}</div>`;
  if (st.simple[m.id]) body += `<div class="simple">💡 ${esc(st.simple[m.id])}</div>`;
  if (st.open === m.id) {
    const a = [];
    if (!mine && !self && m.text) a.push(["orig", st.showOrig.has(m.id) ? T("hideOriginal") : T("showOriginal")], ["simple", T("notUnderstood")]);
    if (main || m.text) a.push(["listen", "🔊 " + T("listen")]);
    if (m.kind === "image" && !ocr) a.push(["ocr", T("trImage")]);
    if (m.text) a.push(["star", "⭐ " + T("star")]);
    if (!self) a.push(["pin", "📌 " + (c.pinned_message_id === m.id ? T("unpin") : T("pin"))]);
    a.push(["copy", T("copy")]);
    body += `<div class="acts">${a.map(([k, l]) => `<button data-act="${k}" data-id="${m.id}">${esc(l)}</button>`).join("")}</div>`;
  }
  const ticks = mine && !self ? `<span class="ticks ${isRead(m) ? "read" : ""}">${isRead(m) ? "✓✓" : "✓"}</span>` : "";
  return `<div class="b ${mine ? "me" : "them"} ${st.highlight === m.id ? "hl" : ""}" data-mid="${m.id}" id="m-${m.id}">${who}${body}<div class="meta">${fmtTime(m.created_at)} ${ticks}</div></div>`;
}
function hl(s) { const t = esc(s); if (!st.search) return t; const q = esc(st.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return t.replace(new RegExp(q, "gi"), x => `<span class="hl-txt">${x}</span>`); }
function renderMsgs(toBottom) {
  const box = $("#ms"); if (!box) return; const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  let list = msgs; if (st.search) { const q = st.search.toLowerCase(); list = msgs.filter(m => (m.text + " " + Object.values(m.translations || {}).join(" ")).toLowerCase().includes(q)); }
  let lastDay = ""; box.innerHTML = list.map(m => { const d = new Date(m.created_at).toDateString(); let sep = "";
    if (d !== lastDay) { lastDay = d; const lab = fmtDay(m.created_at); if (lab) sep = `<div class="day">${esc(lab)}</div>`; } return sep + bubble(m); }).join("");
  if (st.highlight) { $("#m-" + st.highlight)?.scrollIntoView({ block: "center" }); setTimeout(() => { st.highlight = null; }, 2500); }
  else if (toBottom || atBottom) box.scrollTop = box.scrollHeight;
}
async function msgClick(e) {
  const tb = e.target.closest("[data-task]"); if (tb) { const m = msgs.find(x => x.id === tb.dataset.task);
    const meta = { ...(m.meta || {}), done: m.meta?.done ? null : me.name }; m.meta = meta; renderMsgs(); await B.updateMessage(m.id, { meta }); return; }
  const act = e.target.closest("[data-act]");
  if (act) { const m = msgs.find(x => x.id === act.dataset.id); const k = act.dataset.act; const txt = msgText(m, cur) ?? m.text;
    if (k === "orig") { st.showOrig.has(m.id) ? st.showOrig.delete(m.id) : st.showOrig.add(m.id); renderMsgs(); }
    if (k === "listen") { const self = cur.kind === "self"; const mine = m.sender_id === me.id;
      const lang = self ? (m.src_lang && m.src_lang !== me.lang ? me.lang : cur.self_target_lang) : mine ? (m.src_lang || me.lang) : me.lang; speak(mine && !self ? m.text : txt, lang); }
    if (k === "simple") { act.innerHTML = `<span class="spin"></span>`;
      try { const r = await B.ai("rephrase", { text: m.text, src_lang: m.src_lang, lang: me.lang, context: cur.context, history: historyFor(cur) }); st.simple[m.id] = r.text; } catch { toast(T("error")); } renderMsgs(); }
    if (k === "ocr") { act.innerHTML = `<span class="spin"></span>`; await ocrMessage(m); }
    if (k === "star") { const ph = ls.get("phrases", []); const self = cur.kind === "self";
      const tl = self ? (cur.self_target_lang) : (m.sender_id === me.id ? targetLangs(cur)[0] : me.lang);
      ph.unshift({ id: rid(), a: m.text, al: m.src_lang || me.lang, b: m.sender_id === me.id && !self ? (m.translations?.[tl] || "") : txt, bl: m.sender_id === me.id && !self ? tl : (self ? tl : me.lang) });
      ls.set("phrases", ph.slice(0, 300)); toast(T("starred")); }
    if (k === "pin") pinMsg(cur.pinned_message_id === m.id ? null : m.id);
    if (k === "copy") { await navigator.clipboard?.writeText(txt).catch(() => {}); toast(T("copied")); }
    return; }
  if (e.target.closest("audio,a,img")) return;
  const b = e.target.closest("[data-mid]"); if (b) { st.open = st.open === b.dataset.mid ? null : b.dataset.mid; renderMsgs(); }
}
async function pinMsg(id) { cur.pinned_message_id = id; renderPin(); renderMsgs(); await B.updateChat(cur.id, { pinned_message_id: id }); }
async function ocrMessage(m) {
  try { const blob = await (await fetch(m.media_url)).blob(); const r = await B.ai("ocr", { mime: blob.type || "image/jpeg", data: await blobB64(blob), target: me.lang });
    const meta = { ...(m.meta || {}), ocr: { ...(m.meta?.ocr || {}), [me.lang]: r.translation || T("noText") } }; m.meta = meta; renderMsgs(); await B.updateMessage(m.id, { meta });
  } catch (e) { console.error(e); toast(T("error")); renderMsgs(); }
}
function chatMenu() {
  sheet(`<div class="menu">
    <button data-k="sum"><span class="e">📝</span>${esc(T("summary"))}</button>
    <button data-k="find"><span class="e">🔍</span>${esc(T("searchIn"))}</button>
    ${cur.kind !== "self" ? `<button data-k="set"><span class="e">⚙️</span>${esc(T("chatSettings"))}</button>` : ""}
    <button data-k="f2f"><span class="e">🗣️</span>${esc(T("faceToFace"))}</button></div>`, o => o.onclick = e => {
    const b = e.target.closest("[data-k]"); if (!b) return; closeSheet(); const k = b.dataset.k;
    if (k === "sum") showSummary(); if (k === "find") { st.searchOpen = true; renderChat(); } if (k === "set") chatSettings(); if (k === "f2f") nav("f2f"); });
}
async function showSummary() {
  sheet(`<h2>${esc(T("summaryTitle"))}</h2><div id="sm"><span class="spin"></span></div>`);
  try { const r = await B.ai("summary", { history: historyFor(cur, 120), lang: me.lang }); $("#sm") && ($("#sm").innerHTML = `<div style="white-space:pre-wrap;line-height:1.6">${esc(r.text)}</div>`); }
  catch { $("#sm") && ($("#sm").textContent = T("error")); }
}
function chatSettings() {
  const g = [...(cur.glossary || [])];
  const draw = () => g.map((x, i) => `<div style="display:flex;gap:6px;align-items:center;margin:4px 0"><span class="grow">${esc(x.term)} → ${esc(x.as || x.term)}</span><button data-del="${i}">✕</button></div>`).join("");
  sheet(`<h2>${esc(T("chatSettings"))}</h2><div class="f"><label>${esc(T("ctxTitle"))}</label><textarea class="in" id="cx">${esc(cur.context || "")}</textarea></div>
    <h3 style="margin:14px 0 2px">${esc(T("glossary"))}</h3><p class="s">${esc(T("glossarySub"))}</p><div id="gl">${draw()}</div>
    <div style="display:flex;gap:6px"><input class="in" id="gt" placeholder="${esc(T("term"))}"><input class="in" id="ga" placeholder="${esc(T("always"))}"><button class="btn" style="width:auto;margin:0" id="gadd">${esc(T("add"))}</button></div>
    <button class="btn" id="gs">${esc(T("save"))}</button>`, () => {
    $("#gadd").onclick = () => { const t = $("#gt").value.trim(); if (!t) return; g.push({ term: t, as: $("#ga").value.trim() || t }); $("#gt").value = $("#ga").value = ""; $("#gl").innerHTML = draw(); };
    $("#gl").onclick = e => { const d = e.target.closest("[data-del]"); if (d) { g.splice(+d.dataset.del, 1); $("#gl").innerHTML = draw(); } };
    $("#gs").onclick = async () => { cur.context = $("#cx").value.trim(); cur.glossary = g; await B.updateChat(cur.id, { context: cur.context, glossary: g }); closeSheet(); toast(T("save") + " ✓"); };
  });
}
function attachSheet() {
  sheet(`<div class="menu">
    <button data-k="img"><span class="e">🖼️</span>${esc(T("photo"))}</button>
    <button data-k="cam"><span class="e">🔤</span>${esc(T("photoTr"))}</button>
    <button data-k="loc"><span class="e">📍</span>${esc(T("location"))}</button>
    ${cur.kind !== "self" ? `<button data-k="task"><span class="e">✅</span>${esc(T("task"))}</button>` : ""}</div>`, o => o.onclick = e => {
    const b = e.target.closest("[data-k]"); if (!b) return; closeSheet(); const k = b.dataset.k;
    if (k === "img") $("#fimg").click(); if (k === "cam") $("#fcam").click(); if (k === "loc") sendLocation(); if (k === "task") taskSheet(); });
}
function taskSheet() {
  sheet(`<h2>✅ ${esc(T("task"))}</h2><textarea class="in" id="tk" placeholder="${esc(T("taskPh"))}"></textarea><button class="btn" id="tks">${esc(T("send"))}</button>`, () => {
    $("#tk").focus(); $("#tks").onclick = () => { const v = $("#tk").value.trim(); if (!v) return; closeSheet(); doSend(v, "task"); }; });
}

/* ---------- שליחה ---------- */
async function translateOut(text, c) {
  const targets = c.kind === "self" ? [...new Set([...targetLangs(c), me.lang])] : targetLangs(c);
  if (!targets.length || (c.kind !== "self" && targets.every(l => l === me.lang))) return { src_lang: me.lang, translations: {} };
  return await B.ai("translate", { text, src_hint: me.lang, targets, context: c.context, glossary: c.glossary, history: historyFor(c),
    back_lang: c.kind !== "self" && prefs.back ? me.lang : null, back_target: targets[0], check_culture: c.kind !== "self" && prefs.culture });
}
async function doSend(text, kind = "text") {
  const tx = $("#tx"); text = text ?? tx.value.trim(); if (!text || st.busy) return;
  const c = cur; st.busy = true; const sd = $("#sd"); if (kind === "text") { sd.innerHTML = `<span class="spin"></span>`; }
  let r = { src_lang: me.lang, translations: {} };
  try { r = await translateOut(text, c); } catch (e) { console.error(e); }
  if (r.warning) {
    st.busy = false; sd.innerHTML = ICON.send;
    sheet(`<h2>⚠️ ${esc(T("warnTitle"))}</h2><div class="warnbox">${esc(r.warning)}</div>
      <button class="btn" id="wsend">${esc(T("sendAnyway"))}</button><button class="btn alt" id="wedit">${esc(T("edit"))}</button>`, () => {
      $("#wedit").onclick = () => { closeSheet(); if (kind === "text") { tx.value = text; tx.focus(); } };
      $("#wsend").onclick = () => { closeSheet(); commit(); };
    });
    if (kind === "text") tx.value = "";
    return;
  }
  if (kind === "text") { tx.value = ""; tx.style.height = "auto"; }
  await commit();
  async function commit() {
    try { const m = await B.sendMessage({ chat_id: c.id, kind, text, src_lang: r.src_lang || me.lang, translations: r.translations || {}, meta: r.back ? { back: r.back } : {} });
      addMsg(m); } catch (e) { console.error(e); toast(T("error")); if (kind === "text") tx.value = text; }
    st.busy = false; const s = $("#sd"); if (s) s.innerHTML = $("#tx")?.value.trim() ? ICON.send : ICON.mic;
  }
}
function addMsg(m) { if (!cur || m.chat_id !== cur.id) return; const i = msgs.findIndex(x => x.id === m.id); if (i >= 0) msgs[i] = m; else msgs.push(m); renderMsgs(true); }
async function sendImage(file, translate) {
  if (!file) return; toast(T("loading"));
  try { const img = await shrinkImage(file); const url = await B.upload(img, "jpg");
    const m = await B.sendMessage({ chat_id: cur.id, kind: "image", text: "", media_url: url, meta: {} }); addMsg(m);
    if (translate) await ocrMessage(msgs.find(x => x.id === m.id) || m);
  } catch (e) { console.error(e); toast(T("error")); }
  $("#fimg").value = $("#fcam").value = "";
}
function shrinkImage(file, max = 1600) {
  return new Promise(res => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height));
    const cv = document.createElement("canvas"); cv.width = im.width * s; cv.height = im.height * s; cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    cv.toBlob(b => res(b), "image/jpeg", .82); }; im.onerror = () => res(file); im.src = URL.createObjectURL(file); });
}
function sendLocation() {
  if (!navigator.geolocation) return toast(T("error"));
  navigator.geolocation.getCurrentPosition(async p => {
    const m = await B.sendMessage({ chat_id: cur.id, kind: "location", text: "", meta: { lat: p.coords.latitude, lng: p.coords.longitude } }); addMsg(m);
  }, () => toast(T("error")), { enableHighAccuracy: true, timeout: 15000 });
}
/* הקלטה קולית */
let mediaStream = null;
async function getRecorder() {
  const s = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";
  const r = new MediaRecorder(s, mime ? { mimeType: mime } : {}); const chunks = []; r.ondataavailable = e => chunks.push(e.data);
  return { r, s, chunks, mime: (mime || "audio/webm").split(";")[0] };
}
async function startRec() {
  try { st.rec = await getRecorder(); st.rec.t0 = Date.now(); st.rec.r.start();
    $("#sd")?.classList.add("rec"); const d = document.createElement("div"); d.className = "recbar"; d.id = "recbar"; d.innerHTML = `<span>● ${esc(T("recording"))}</span>`; $("#app").appendChild(d);
  } catch (e) { st.rec = null; toast(T("error")); }
}
async function stopRec() {
  const R = st.rec; st.rec = null; $("#sd")?.classList.remove("rec"); $("#recbar")?.remove(); if (!R) return;
  await new Promise(res => { R.r.onstop = res; R.r.stop(); }); R.s.getTracks().forEach(t => t.stop());
  if (Date.now() - R.t0 < 700) return toast(T("record"));
  const blob = new Blob(R.chunks, { type: R.mime }); const c = cur; const sd = $("#sd"); if (sd) sd.innerHTML = `<span class="spin"></span>`;
  try {
    const [url, data] = await Promise.all([B.upload(blob, R.mime.includes("mp4") ? "m4a" : R.mime.includes("ogg") ? "ogg" : "webm"), blobB64(blob)]);
    const targets = c.kind === "self" ? [...new Set([...targetLangs(c), me.lang])] : targetLangs(c);
    let r = {}; try { r = await B.ai("voice", { mime: R.mime, data, targets, src_hint: me.lang, context: c.context, glossary: c.glossary, history: historyFor(c),
      back_lang: c.kind !== "self" && prefs.back ? me.lang : null, back_target: targets[0] }); } catch (e) { console.error(e); }
    const m = await B.sendMessage({ chat_id: c.id, kind: "voice", text: r.transcript || "", src_lang: r.src_lang || me.lang, translations: r.translations || {}, media_url: url, meta: r.back ? { back: r.back } : {} });
    addMsg(m);
  } catch (e) { console.error(e); toast(T("error")); }
  const s = $("#sd"); if (s) s.innerHTML = ICON.mic;
}

/* ---------- זמן אמת ---------- */
function onMsg(m, ev) {
  if (cur && m.chat_id === cur.id) { if (ev === "INSERT" && m.sender_id === me.id && msgs.some(x => x.id === m.id)) return;
    addMsg(m); if (m.sender_id !== me.id && ev === "INSERT") { B.markRead(cur.id).catch(() => {}); st.typing = null; renderHeaderSub(); if (cur.pinned_message_id) renderPin(); } }
  if (ev === "INSERT" && m.sender_id !== me.id && (document.hidden || !cur || m.chat_id !== cur.id)) notifyLocal(m);
  if (view === "home") loadChats().then(() => view === "home" && rerender());
}
function onMember(row, ev) {
  if (ev === "INSERT" && row.user_id === me.id) { loadChats().then(() => view === "home" && rerender()); return; }
  if (cur && row.chat_id === cur.id) { const x = cur.members.find(m => m.user_id === row.user_id); if (x) { x.last_read_at = row.last_read_at; renderMsgs(); } }
}
function onChat(c) { if (cur && c.id === cur.id) { Object.assign(cur, c); renderPin(); renderHeaderSub(); } }
async function notifyLocal(m) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  await loadChats(); const c = chats.find(x => x.id === m.chat_id); if (!c) return;
  const body = previewText(m, c); const reg = await navigator.serviceWorker?.getRegistration();
  if (reg && document.hidden) return; // כשהאפליקציה ברקע — ההתראה מגיעה מהשרת (push)
  try { reg ? reg.showNotification(chatTitle(c), { body, icon: "icon-192.png", tag: c.id, data: { chat: c.id } }) : new Notification(chatTitle(c), { body }); } catch {}
}

/* ---------- מסכים נוספים ---------- */
function topBar(title) { return `${demoBar()}<div class="top"><button class="ib" id="bk">${ICON.back}</button><h1>${esc(title)}</h1></div>`; }
function bindBack() { $("#bk") && ($("#bk").onclick = () => history.back()); }

function renderSettings() {
  $("#app").innerHTML = topBar(T("settings")) + `<div class="scroll" style="padding:14px 16px;background:#fff">
    <div class="f"><label>${esc(T("name"))}</label><input class="in" id="nm" value="${esc(me.name)}"></div>
    <div class="f"><label>${esc(T("phone"))}</label><input class="in" id="ph" dir="ltr" type="tel" value="${esc(me.phone || "")}"></div>
    <div class="f"><label>${esc(T("myLang"))}</label>${langSelect("lg", me.lang)}</div>
    <button class="btn" id="sv">${esc(T("save"))}</button>
    <label class="chk"><input type="checkbox" id="pb" ${prefs.back ? "checked" : ""}><span>${esc(T("backCheck"))}</span></label>
    <label class="chk"><input type="checkbox" id="pc" ${prefs.culture ? "checked" : ""}><span>${esc(T("culture"))}</span></label>
    <div class="chk"><span class="grow">🔔 ${esc(T("notify"))}</span><button class="btn alt" style="width:auto;margin:0" id="nt">${esc(T("enable"))}</button></div>
    ${installEvt ? `<div class="chk"><span class="grow">📲 ${esc(T("install"))}<br><small style="color:var(--mut)">${esc(T("installSub"))}</small></span><button class="btn alt" style="width:auto;margin:0" id="ins">${esc(T("install"))}</button></div>` : ""}
    <button class="btn alt" id="hp">❓ ${esc(T("help"))}</button>
    <button class="btn alt" id="lo" style="color:#c62828">${esc(T("logout"))}</button>
    <p class="s" style="text-align:center;margin-top:16px">${esc(me.email || "")}</p></div>`;
  bindBack();
  $("#sv").onclick = async () => { try { me = await B.saveProfile({ name: $("#nm").value.trim() || me.name, phone: $("#ph").value.trim() || null, lang: $("#lg").value, email: me.email });
    await setUiLang(me.lang); toast(T("save") + " ✓"); rerender(); } catch (x) { toast(x.message || T("error")); } };
  $("#pb").onchange = e => { prefs.back = e.target.checked; savePrefs(); };
  $("#pc").onchange = e => { prefs.culture = e.target.checked; savePrefs(); };
  $("#nt").onclick = enablePush;
  $("#ins") && ($("#ins").onclick = async () => { installEvt.prompt(); installEvt = null; });
  $("#hp").onclick = () => nav("help");
  $("#lo").onclick = async () => { await B.signOut(); location.reload(); };
}
async function enablePush() {
  if (!("Notification" in window)) return toast(T("error"));
  const p = await Notification.requestPermission(); if (p !== "granted") return;
  try { const reg = await navigator.serviceWorker.ready;
    if (CFG.VAPID_PUBLIC_KEY && reg.pushManager) {
      const key = Uint8Array.from(atob(CFG.VAPID_PUBLIC_KEY.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((CFG.VAPID_PUBLIC_KEY.length + 3) % 4)), c => c.charCodeAt(0));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      await B.savePush(sub.toJSON()); }
    toast("🔔 ✓");
  } catch (e) { console.error(e); toast("🔔 ✓"); }
}
function renderHelp() { $("#app").innerHTML = topBar(T("help")) + `<div class="scroll help" style="padding:6px 16px 30px;background:#fff">${UI.helpHtml || S.en.helpHtml}</div>`; bindBack(); }

function renderPhrases() {
  const ph = ls.get("phrases", []);
  $("#app").innerHTML = topBar(T("phrases")) + `<div class="scroll"><p class="s" style="padding:8px 14px;margin:0;color:var(--mut)">${esc(T("phrasesSub"))}</p>
    ${ph.map(p => `<div class="row"><div class="grow"><div class="t1" style="font-weight:600">${esc(p.b)}</div><div class="t2" style="white-space:normal">${esc(p.a)}</div></div>
      <button class="ib" style="color:var(--brand)" data-say="${p.id}">🔊</button><button class="ib" style="color:var(--mut)" data-del="${p.id}">✕</button></div>`).join("") || `<div class="empty">${esc(T("noPhrases"))}</div>`}</div>`;
  bindBack();
  $(".scroll").onclick = e => { const s = e.target.closest("[data-say]"), d = e.target.closest("[data-del]");
    if (s) { const p = ph.find(x => x.id === s.dataset.say); speak(p.b, p.bl); }
    if (d) { ls.set("phrases", ph.filter(x => x.id !== d.dataset.del)); renderPhrases(); } };
}

function renderBroadcast() {
  const cs = contactsList();
  $("#app").innerHTML = topBar(T("broadcast")) + `<div class="scroll" style="padding:12px 16px;background:#fff"><p class="s" style="color:var(--mut)">${esc(T("broadcastSub"))}</p>
    ${cs.map(c => `<label class="pick"><input type="checkbox" value="${c.user_id}" data-l="${c.lang}"> ${esc(c.name)} <span class="lang">${esc(langName(c.lang))}</span></label>`).join("") || `<div class="empty">${esc(T("noChats"))}</div>`}
    <textarea class="in" id="bt" style="margin-top:12px" placeholder="${esc(T("typeMsg"))}"></textarea><button class="btn" id="bs">${esc(T("send"))}</button></div>`;
  bindBack();
  $("#bs").onclick = async () => {
    const sel = [...document.querySelectorAll(".pick input:checked")]; const text = $("#bt").value.trim(); if (!sel.length || !text) return;
    const btn = $("#bs"); btn.disabled = true; btn.innerHTML = `<span class="spin"></span>`;
    let r = { translations: {}, src_lang: me.lang };
    try { r = await B.ai("translate", { text, src_hint: me.lang, targets: [...new Set(sel.map(i => i.dataset.l))] }); } catch {}
    let n = 0; for (const i of sel) { try { const cid = await B.openDirect(i.value, ""); await B.sendMessage({ chat_id: cid, kind: "text", text, src_lang: r.src_lang || me.lang, translations: r.translations || {}, meta: {} }); n++; } catch (e) { console.error(e); } }
    toast(T("sentTo", { n })); btn.disabled = false; btn.textContent = T("send"); $("#bt").value = "";
  };
}

function renderDocs() {
  $("#app").innerHTML = topBar(T("docs")) + `<div class="scroll" style="padding:12px 16px;background:#fff"><p class="s" style="color:var(--mut)">${esc(T("docsSub"))}</p>
    <div class="f"><label>${esc(T("targetLang"))}</label>${langSelect("dl", me.lang)}</div>
    <input type="file" id="df" accept=".pdf,.docx,.txt,.md,image/*" hidden><button class="btn" id="dp">${esc(T("pickFile"))}</button><div id="dr"></div></div>`;
  bindBack();
  $("#dp").onclick = () => $("#df").click();
  $("#df").onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const dr = $("#dr"); dr.innerHTML = `<p><span class="spin"></span> ${esc(f.name)}</p>`;
    try { let body = { target: $("#dl").value };
      if (/\.docx$/i.test(f.name)) { await loadScript("https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js");
        const x = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() }); body.text = x.value; }
      else if (/^text\//.test(f.type) || /\.(txt|md)$/i.test(f.name)) body.text = await f.text();
      else { body.mime = f.type || "application/pdf"; body.data = await blobB64(f); }
      const r = await B.ai("doc", body);
      const html = `<!DOCTYPE html><html dir="${RTL.includes(body.target) ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${esc(r.title || f.name)}</title></head><body>${r.html}</body></html>`;
      const url = URL.createObjectURL(new Blob([html], { type: "application/msword" }));
      dr.innerHTML = `<div class="doc" dir="${RTL.includes(body.target) ? "rtl" : "ltr"}">${r.html}</div>
        <a class="btn" style="display:block;text-align:center;text-decoration:none" download="${esc(f.name.replace(/\.[^.]+$/, ""))}-${body.target}.doc" href="${url}">${esc(T("download"))}</a>`;
    } catch (x) { console.error(x); dr.innerHTML = `<div class="warnbox">${esc(T("error"))}</div>`; }
    e.target.value = "";
  };
}
const loadScript = src => new Promise((res, rej) => { if ([...document.scripts].some(s => s.src === src)) return res(); const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });

/* מצלמה חיה */
let camStream = null, camTimer = null;
function stopMedia() { clearInterval(camTimer); camTimer = null; camStream?.getTracks().forEach(t => t.stop()); camStream = null; if (st.rec) { st.rec.s.getTracks().forEach(t => t.stop()); st.rec = null; } }
async function startCam(video) { camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false }); video.srcObject = camStream; await video.play(); }
function renderCam() {
  $("#app").innerHTML = topBar(T("liveCam")) + `<div class="camwrap"><video class="cam" id="vd" playsinline muted></video><div class="camov" id="co" hidden></div></div>
    <div class="camctl"><select class="in" id="cl" style="flex:1">${LANGS.map(([c, n]) => `<option value="${c}" ${c === me.lang ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
    <button class="btn" style="width:auto;margin:0" id="cg">${esc(T("liveOff"))}</button></div>`;
  bindBack(); const vd = $("#vd"), co = $("#co"), cg = $("#cg"); let busy = false;
  startCam(vd).catch(() => toast(T("error")));
  const tick = async () => { if (busy || !camStream) return; busy = true;
    try { const cv = document.createElement("canvas"); const s = Math.min(1, 1024 / vd.videoWidth); cv.width = vd.videoWidth * s; cv.height = vd.videoHeight * s;
      cv.getContext("2d").drawImage(vd, 0, 0, cv.width, cv.height); const data = cv.toDataURL("image/jpeg", .7).split(",")[1];
      const r = await B.ai("ocr", { mime: "image/jpeg", data, target: $("#cl").value }); co.hidden = false;
      co.innerHTML = (r.items && r.items.length ? r.items.map(i => `<div>${esc(i.t)}<div class="o">${esc(i.o)}</div></div>`).join("") : esc(r.translation || T("noText")));
    } catch (e) { console.error(e); } busy = false; };
  cg.onclick = () => { if (camTimer) { clearInterval(camTimer); camTimer = null; cg.textContent = T("liveOff"); } else { tick(); camTimer = setInterval(tick, 3500); cg.textContent = T("freeze"); } };
}
/* סריקת QR */
function renderScan() {
  $("#app").innerHTML = topBar(T("scanQr")) + `<div class="camwrap"><video class="cam" id="vd" playsinline muted></video></div>`;
  bindBack(); const vd = $("#vd");
  startCam(vd).then(async () => {
    let det = null; if ("BarcodeDetector" in window) det = new BarcodeDetector({ formats: ["qr_code"] }); else await loadScript("https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js");
    camTimer = setInterval(async () => { let val = null;
      if (det) { const r = await det.detect(vd).catch(() => []); val = r[0]?.rawValue; }
      else { const cv = document.createElement("canvas"); cv.width = vd.videoWidth; cv.height = vd.videoHeight; const x = cv.getContext("2d"); x.drawImage(vd, 0, 0);
        const d = x.getImageData(0, 0, cv.width, cv.height); val = window.jsQR?.(d.data, d.width, d.height)?.data; }
      if (!val) return; const id = (val.match(/[?&]add=([\w-]+)/) || [])[1]; if (!id) return;
      stopMedia(); history.back(); setTimeout(() => askContext(async ctx => openChat(await B.openDirect(id, ctx))), 300);
    }, 600);
  }).catch(() => toast(T("error")));
}
/* פנים מול פנים */
function renderF2F() {
  const otherLang = cur && cur.kind !== "self" ? (others(cur)[0]?.lang || "en") : (cur?.self_target_lang || "en");
  $("#app").innerHTML = topBar(T("faceToFace")) + `<div class="f2f">
    <div class="half top" data-side="a">${langSelect("la", otherLang)}<div class="said" id="sa"></div><div class="heard" id="ha">${esc(T("f2fSub"))}</div><button class="mic" data-mic="a">🎤</button></div>
    <div class="half" data-side="b">${langSelect("lb", me.lang)}<div class="said" id="sb"></div><div class="heard" id="hb">${esc(T("tapSpeak"))}</div><button class="mic" data-mic="b">🎤</button></div></div>`;
  bindBack(); let R = null, side = null;
  $(".f2f").onclick = async e => { const b = e.target.closest("[data-mic]"); if (!b) return;
    if (R) { const s = side; const rr = R; R = null; b.classList.remove("rec");
      await new Promise(res => { rr.r.onstop = res; rr.r.stop(); }); rr.s.getTracks().forEach(t => t.stop());
      const from = $("#l" + s).value, to = $("#l" + (s === "a" ? "b" : "a")).value, o = s === "a" ? "b" : "a";
      $("#s" + s).innerHTML = `<span class="spin"></span>`;
      try { const blob = new Blob(rr.chunks, { type: rr.mime });
        const r = await B.ai("voice", { mime: rr.mime, data: await blobB64(blob), targets: [to], src_hint: from, context: cur?.context });
        $("#s" + s).textContent = r.transcript || ""; const tr = r.translations?.[to] || ""; $("#s" + o).textContent = tr; $("#h" + o).textContent = "🔊"; speak(tr, to);
      } catch { $("#s" + s).textContent = T("error"); }
      return; }
    side = b.dataset.mic; try { R = await getRecorder(); st.rec = R; R.r.start(); b.classList.add("rec"); } catch { toast(T("error")); } };
}
/* שיתוף מאפליקציה אחרת */
async function showShared(text) {
  sheet(`<h2>${esc(T("sharedTitle"))}</h2><div class="orig" style="color:var(--mut);white-space:pre-wrap">${esc(text)}</div><div id="shr" style="font-size:18px;margin:12px 0;white-space:pre-wrap"><span class="spin"></span></div>
    <button class="btn alt" id="shs">🔊 ${esc(T("listen"))}</button><button class="btn" id="shk">${esc(T("sendToSelf"))}</button>`);
  let r = {}; try { r = await B.ai("translate", { text, src_hint: "", targets: [me.lang] }); } catch {}
  const tr = r.translations?.[me.lang] || text; $("#shr") && ($("#shr").textContent = tr);
  $("#shs") && ($("#shs").onclick = () => speak(tr, me.lang));
  $("#shk") && ($("#shk").onclick = async () => { closeSheet(); const id = await B.openSelf();
    await B.sendMessage({ chat_id: id, kind: "text", text, src_lang: r.src_lang || "", translations: r.translations || {}, meta: {} }); openChat(id); });
}

/* ---------- הפעלה ---------- */
function rerender() {
  if (!me) return;
  if (view !== "chat" && view !== "f2f") B.leaveTyping();
  ({ home: renderHome, chat: () => cur ? renderChat() : renderHome(), settings: renderSettings, help: renderHelp, phrases: renderPhrases,
     broadcast: renderBroadcast, docs: renderDocs, cam: renderCam, scan: renderScan, f2f: renderF2F }[view] || renderHome)();
}
(async function boot() {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
  navigator.serviceWorker?.addEventListener("message", e => { if (e.data?.chat && me) openChat(e.data.chat); });
  speechSynthesis?.getVoices?.();
  const q = new URLSearchParams(location.search); if (q.get("add")) ls.set("pending_add", q.get("add"));
  await setUiLang(deviceLang());
  $("#app").innerHTML = `<div class="center"><div style="text-align:center"><span class="spin"></span></div></div>`;
  try { const u = await B.user(); if (!u) return renderLogin(); await afterLogin(u.email); }
  catch (e) { console.error(e); renderLogin(); }
})();
