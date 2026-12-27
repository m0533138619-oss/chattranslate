/* ChatTranslate — לוגיקת האפליקציה */
"use strict";
const CFG = window.CT_CONFIG || {};
const DEMO = !CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY;
const APP_URL = location.origin + location.pathname.replace(/index\.html$/, "");
const $ = (s, r = document) => r.querySelector(s);
const safeUrl = u => /^(https?:|blob:|data:(image|audio|video)\/)/i.test(String(u || "").trim()) ? String(u).trim() : "";
// מסמך מתורגם מוצג בלי קוד: רק עיצוב, כותרות וטבלאות
function cleanHtml(h) { const d = new DOMParser().parseFromString(String(h || ""), "text/html"); d.querySelectorAll("script,style,iframe,object,embed,form,input,button,link,meta,base,svg,math,template,video,audio").forEach(x => x.remove());
  d.querySelectorAll("*").forEach(x => { for (const a of [...x.attributes]) if (/^on/i.test(a.name) || a.name === "srcdoc" || (["href", "src", "action", "formaction", "xlink:href"].includes(a.name) && !safeUrl(a.value)) || (a.name === "style" && /url\s*\(|expression|position\s*:/i.test(a.value))) x.removeAttribute(a.name); }); return d.body.innerHTML; }
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
             set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2));

/* ---------- שפה וטקסטים ---------- */
let UI = S.en, uiLang = "en";
function T(k, v) { let s = (UI && UI[k]) ?? S.en[k] ?? k; if (v) for (const x in v) s = String(s).replaceAll("{" + x + "}", v[x]); return s; }
async function setUiLang(lang) {
  uiLang = lang; if (me) ls.set("ui_pick", lang); // גם כשהטעינה נכשלת, ההודעה תופיע בשפה שלו
  document.documentElement.lang = lang;
  document.documentElement.dir = RTL.includes(lang) ? "rtl" : "ltr";
  if (S[lang]) { UI = S[lang]; return; }
  const cached = ls.get("ui_" + lang);
  const pre = window.PRE?.[lang] || {}; UI = { ...S.en, ...pre, ...(cached || {}) };
  if (cached?._v === UIV() || DEMO || !me) return;
  translateUi(lang, cached || {});
}
// גרסת הטקסטים — כשמוסיפים טקסטים חדשים, השפות האחרות מתורגמות מחדש (גם ההוראות)
const uiEn = () => { const { helpHtml, ...o } = S.en; return o; }, UIV = () => Object.keys(uiEn()).length + ":" + JSON.stringify(uiEn()).length;
async function translateUi(lang, have) {
  if (st.uiBusy === lang) return; st.uiBusy = lang;
  const pre = window.PRE?.[lang] || {}, src = uiEn(), chunks = []; let curC = {}, n = 0;
  for (const [k, v] of Object.entries(src)) { if (pre[k] !== undefined || (have._v && have[k] !== undefined && have._en?.[k] === v)) continue; const l = JSON.stringify(v).length;
    if (n + l > 2800 && n) { chunks.push(curC); curC = {}; n = 0; } curC[k] = v; n += l; }
  if (n) chunks.push(curC);
  const out = { ...have }; let ok = true, i = 0;
  const work = async () => { while (i < chunks.length) { const ch = chunks[i++];
    try { const r = await B.ai("ui", { lang, strings: ch }); Object.keys(ch).forEach(k => { if (r?.[k] !== undefined && typeof r[k] === typeof ch[k]) out[k] = r[k]; }); } catch (e) { ok = false; } } };
  await Promise.all([work(), work(), work()]);
  if (ok) { out._v = UIV(); out._en = Object.fromEntries(Object.entries(src).filter(([, v]) => typeof v === "string")); }
  ls.set("ui_" + lang, out); st.uiBusy = null; if (uiLang === lang) { UI = { ...S.en, ...pre, ...out }; rerender(); }
}
// ההוראות ארוכות: מתורגמות רק כשפותחים אותן, וכל פרק נשמר ומתורגם פעם אחת
async function translateHelp() {
  const lang = uiLang; if (S[lang] || DEMO || !me || st.helpBusy) return; const parts = String(S.en.helpHtml || "").split(/(?=<h3>)/).filter(Boolean), have = ls.get("help_" + lang, {});
  const put = () => { if (uiLang === lang) UI = { ...UI, helpHtml: parts.map(p => have[p.slice(0, 60) + p.length] || p).join("") }; }; put();
  const todo = parts.filter(p => !have[p.slice(0, 60) + p.length]); if (!todo.length) return; st.helpBusy = true; let i = 0;
  const work = async () => { while (i < todo.length && view === "help") { const p = todo[i++]; try { const r = await B.ai("ui", { lang, strings: { h: p } }); if (typeof r?.h === "string") have[p.slice(0, 60) + p.length] = r.h; } catch (e) { console.warn(e); } } };
  await Promise.all([work(), work()]); ls.set("help_" + lang, have); st.helpBusy = false; put(); if (view === "help" && uiLang === lang) { const y = $(".help")?.scrollTop || 0; drawHelp(); if ($(".help")) $(".help").scrollTop = y; }
}
const deviceLang = () => { const l = (navigator.language || "en").slice(0, 2).toLowerCase(); return LANGS.some(x => x[0] === l) ? l : "en"; };

/* ---------- הגדרות מקומיות ---------- */
const prefs = Object.assign({ back: true, culture: true, never: [], theme: "purple", dark: false, f2fSize: 22, f2fAuto: true }, ls.get("prefs", {}));
const chatPref = id => Object.assign({ mode: "tr", auto: true, rate: 1, voice: "" }, ls.get("cp_" + id, {}));
const setChatPref = (id, p) => ls.set("cp_" + id, { ...chatPref(id), ...p });
const savePrefs = () => ls.set("prefs", prefs);
// מהירות ההשמעה שנבחרה חלה על כל הודעה קולית שמתחילים לנגן
document.addEventListener("play", e => { if (e.target.tagName === "AUDIO" && e.target.closest("#ms,.info")) e.target.playbackRate = prefs.speed || 1; }, true);

// הודעת שגיאה בשפת המשתמש. הודעות טכניות באנגלית נשארות ביומן בלבד
const isNetErr = x => navigator.onLine === false || /AuthRetryable|failed to fetch|fetch failed|networkerror|load failed|network|timeout|timed out/i.test(`${x?.name || ""} ${x?.message || x || ""}`) || x?.status >= 500;
function errT(x) { const m = String(x?.message || x || ""); console.error(x);
  if (/invalid login|invalid_credentials/i.test(m)) return T("badLogin"); if (/not confirmed/i.test(m)) return T("mailConfirm");
  if (/already registered|already exists/i.test(m)) return T("userExists"); if (/different from the old/i.test(m)) return T("pwSame");
  if (/password/i.test(m) && /6|short|weak|least/i.test(m)) return T("pwMin"); if (/rate|limit|too many/i.test(m)) return T("tryLater");
  if (isNetErr(x)) return T("netErr"); return /[\u0590-\u05ff]/.test(m) && uiLang === "he" ? m : T("error"); }

/* ---------- שרת אמיתי (Supabase) ---------- */
function RealBackend() {
  const sb = supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  let uid = null, typingCh = null;
  const ok = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async user() { const { data, error } = await sb.auth.getSession(); if (!data.session && error && isNetErr(error)) throw error; uid = data.session?.user?.id || null; return data.session?.user || null; },
    async signUp(email, password) { const d = ok(await sb.auth.signUp({ email, password, options: { emailRedirectTo: APP_URL } })); uid = d.user?.id; return d; },
    async signIn(email, password) { const d = ok(await sb.auth.signInWithPassword({ email, password })); uid = d.user.id; return d.user; },
    async resetPw(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: APP_URL })); },
    async setPassword(password) { ok(await sb.auth.updateUser({ password })); },
    async sendCode(email) { ok(await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: APP_URL } })); },
    async verify(email, token) { const d = ok(await sb.auth.verifyOtp({ email, token, type: "email" })); uid = d.user.id; return d.user; },
    async signOut() { await sb.auth.signOut({ scope: "local" }); },
    async getProfile() { return ok(await sb.rpc("my_profile"))[0] || null; },
    async saveProfile(p) { if (!ok(await sb.from("profiles").update(p).eq("id", uid).select("id")).length) ok(await sb.from("profiles").insert({ ...p, id: uid })); return ok(await sb.rpc("my_profile"))[0]; },
    async findUser(q) { return (ok(await sb.rpc("find_user", { q })) || [])[0] || null; },
    async openDirect(other, ctx) { return ok(await sb.rpc("open_direct", { other, ctx: ctx || "" })); },
    async openGroup(title, members, ctx) { return ok(await sb.rpc("open_group", { title, members, ctx: ctx || "" })); },
    async openSelf() { return ok(await sb.rpc("open_self")); },
    async listChats() {
      const mine = ok(await sb.from("chat_members").select("chat_id,last_read_at,pinned,cleared_at,chats(*)").eq("user_id", uid));
      const ids = mine.map(m => m.chat_id);
      if (!ids.length) return [];
      const [all, ph] = await Promise.all([sb.from("chat_members").select("chat_id,user_id,last_read_at,profiles(id,name,lang,avatar,last_seen,timezone)").in("chat_id", ids).then(ok), sb.rpc("chat_phones").then(r => Object.fromEntries((r.data || []).map(x => [x.user_id, x.phone])))]);
      all.forEach(a => { if (a.profiles) a.profiles.phone = ph[a.user_id] || null; });
      return Promise.all(mine.map(async m => {
        const last = ok(await sb.from("messages").select("*").eq("chat_id", m.chat_id).order("created_at", { ascending: false }).limit(1))[0] || null;
        const { count } = await sb.from("messages").select("id", { count: "exact", head: true })
          .eq("chat_id", m.chat_id).neq("sender_id", uid).gt("created_at", m.last_read_at);
        return { ...m.chats, my_last_read: m.last_read_at, my_pinned: m.pinned, my_cleared: m.cleared_at, last, unread: count || 0,
          members: all.filter(x => x.chat_id === m.chat_id).map(x => ({ user_id: x.user_id, last_read_at: x.last_read_at, ...x.profiles })) };
      }));
    },
    async updateChat(id, patch) { ok(await sb.from("chats").update(patch).eq("id", id)); },
    async listMessages(chatId, before) { let q = sb.from("messages").select("*").eq("chat_id", chatId); if (before) q = q.lt("created_at", before); return ok(await q.order("created_at", { ascending: false }).limit(PAGE)).reverse(); },
    async sendMessage(row) { return ok(await sb.from("messages").insert({ ...row, sender_id: uid }).select().single()); },
    async updateMessage(id, patch) { ok(await sb.from("messages").update(patch).eq("id", id)); },
    async markRead(chatId) { ok(await sb.from("chat_members").update({ last_read_at: new Date().toISOString() }).eq("chat_id", chatId).eq("user_id", uid)); },
    async upload(blob, ext) {
      const path = `${uid}/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
      ok(await sb.storage.from("media").upload(path, blob, { contentType: blob.type || undefined }));
      return sb.storage.from("media").getPublicUrl(path).data.publicUrl;
    },
    // מוחק את הקובץ עצמו, רק אם הוא שלי ואין הודעה אחרת (למשל הודעה שהועברה) שמשתמשת בו
    async removeMedia(url) { try { const path = decodeURIComponent(String(url).split("/media/")[1] || "").split("?")[0]; if (!path.startsWith(uid + "/")) return;
      const { count, error } = await sb.from("messages").select("id", { count: "exact", head: true }).eq("media_url", url); if (error || count) return; ok(await sb.storage.from("media").remove([path])); } catch (e) { console.warn("removeMedia", e); } },
    subscribe(h) {
      sb.channel("db-" + uid)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, p => h.msg(p.new, "INSERT"))
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages" }, p => h.msg(p.new, "UPDATE"))
        .on("postgres_changes", { event: "*", schema: "public", table: "chat_members" }, p => h.member(p.new, p.eventType))
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "chats" }, p => h.chat(p.new))
        .subscribe(s => { if (s === "SUBSCRIBED") h.up?.(); });
    },
    joinTyping(chatId, cb) {
      if (typingCh) sb.removeChannel(typingCh);
      typingCh = sb.channel("typing-" + chatId).on("broadcast", { event: "t" }, p => { if (p.payload.u !== uid) cb(p.payload.u); }).subscribe();
    },
    leaveTyping() { if (typingCh) sb.removeChannel(typingCh); typingCh = null; },
    callCh(name, cb) { let ready = false; const q = []; const ch = sb.channel(name, { config: { broadcast: { self: false } } });
      ch.on("broadcast", { event: "m" }, p => cb(p.payload)).subscribe(s => { if (s === "SUBSCRIBED") { ready = true; q.splice(0).forEach(d => ch.send({ type: "broadcast", event: "m", payload: d })); } });
      return { send: d => ready ? ch.send({ type: "broadcast", event: "m", payload: d }) : q.push(d), close: () => sb.removeChannel(ch) }; },
    sendTyping() { typingCh?.send({ type: "broadcast", event: "t", payload: { u: uid } }); },
    async token() { return (await sb.auth.getSession()).data.session?.access_token || CFG.SUPABASE_ANON_KEY; },
    async liveEnd(id, tok) { const r = await fetch(CFG.SUPABASE_URL + "/functions/v1/ai", { method: "POST", keepalive: true, headers: { "content-type": "application/json", apikey: CFG.SUPABASE_ANON_KEY, authorization: "Bearer " + tok }, body: JSON.stringify({ action: "livetoken", call: id, end: true }) }); if (!r.ok) throw new Error("live end " + r.status); },
    async ai(action, body) {
      const call = sb.functions.invoke("ai", { body: { action, ...body } });
      const to = new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ["ocr", "voice", "doc"].includes(action) ? 60000 : 35000));
      const { data, error } = await Promise.race([call, to]);
      if (error) throw error; if (data?.error) throw new Error(data.error); return data;
    },
    async react(mid, e) { return ok(await sb.rpc("react", { mid, e })); },
    async schedule(row) { return ok(await sb.from("scheduled_messages").insert(row).select().single()); },
    async listSched(chatId) { return ok(await sb.from("scheduled_messages").select("*").eq("chat_id", chatId).order("send_at")); },
    async delSched(id) { ok(await sb.from("scheduled_messages").delete().eq("id", id)); },
    presence(cb) {
      const ch = sb.channel("online", { config: { presence: { key: uid } } });
      ch.on("presence", { event: "sync" }, () => cb(new Set(Object.keys(ch.presenceState())))).subscribe(async st => { if (st === "SUBSCRIBED") await ch.track({ at: Date.now() }); });
    },
    async lastSeen(id) { const { data } = await sb.from("profiles").select("last_seen").eq("id", id).maybeSingle(); return data?.last_seen; },
    async purge(c) { await sb.rpc("purge_expired", { c }); },
    async setMember(chatId, patch) { ok(await sb.from("chat_members").update(patch).eq("chat_id", chatId).eq("user_id", uid)); },
    async listContacts() { return ok(await sb.from("contacts").select("*").eq("owner", uid).order("name")); },
    async saveContact(c) { return ok(await sb.from("contacts").upsert({ ...c, owner: uid }).select().single()); },
    async deleteContact(phone) { ok(await sb.from("contacts").delete().eq("owner", uid).eq("phone", phone)); },
    async searchAll(q, lang) {
      const s = q.replace(/[%,()*]/g, " ");
      return ok(await sb.from("messages").select("*").or(`text.ilike.*${s}*,translations->>${lang}.ilike.*${s}*`).order("created_at", { ascending: false }).limit(40));
    },
    async savePush(sub) { ok(await sb.from("push_subs").upsert({ user_id: uid, endpoint: sub.endpoint, sub })); },
    async touch(info) { await sb.from("profiles").update({ ...info, last_seen: new Date().toISOString() }).eq("id", uid); },
    async isAdmin() { const { data } = await sb.rpc("is_admin"); return !!data; },
    async adminStats() { return ok(await sb.rpc("admin_stats")); },
    async adminUsers() { return ok(await sb.rpc("admin_users")); },
    async setBlocked(id, b) { ok(await sb.rpc("admin_set_blocked", { uid: id, b })); },
    async getSettings() { const { data } = await sb.from("app_settings").select("*"); return Object.fromEntries((data || []).map(r => [r.key, r.value])); },
    async setSetting(k, v) { ok(await sb.rpc("admin_set_setting", { k, v: v || "" })); },
    async setAvatar(id, url) { ok(await sb.rpc("admin_set_avatar", { uid: id, url: url || "" })); },
    async report(other, cid, why, txt) { ok(await sb.rpc("report_user", { other, cid, why, txt })); },
    async adminReports() { return ok(await sb.rpc("admin_reports")); },
    async adminFiles() { return ok(await sb.rpc("admin_files")).map(f => ({ ...f, url: sb.storage.from(f.bucket).getPublicUrl(f.name).data.publicUrl })); },
    async reportDone(rid) { ok(await sb.rpc("admin_report_done", { rid })); },
    // קודם בודקים שמותר, אחר כך הקבצים, ורק אז החשבון. אם הקבצים לא נמחקו, החשבון נשאר
    async deleteAccount() { const can = ok(await sb.rpc("delete_account", { dry: true })); if (can !== "ok") return can; const box = sb.storage.from("media");
      for (let i = 0; i < 200; i++) { const L = ok(await box.list(uid, { limit: 100 })); if (!L.length) break; if (!ok(await box.remove(L.map(f => uid + "/" + f.name))).length) throw new Error("files"); }
      return ok(await sb.rpc("delete_account", { dry: false })); },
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
      db.messages.push(m); c.last_message_at = m.created_at; save(); H?.msg({ ...m }, "INSERT");
    }, 2200);
  };
  return {
    async user() { return db.profiles.me ? { id: myId, email: db.profiles.me.email } : (ls.get("demo_in", false) ? { id: myId } : null); },
    async sendCode() { await sleep(300); },
    async signUp() { ls.set("demo_in", true); return { session: true, user: { id: myId } }; }, async signIn() { ls.set("demo_in", true); return { id: myId }; },
    async resetPw() {}, async setPassword() {},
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
        return { ...c, my_last_read: mine.last_read_at, my_pinned: !!mine.pinned, my_cleared: mine.cleared_at || null, last: msgs[msgs.length - 1] || null,
          unread: msgs.filter(m => m.sender_id !== myId && m.created_at > mine.last_read_at).length,
          members: db.members.filter(m => m.chat_id === c.id).map(m => ({ user_id: m.user_id, last_read_at: m.last_read_at, ...db.profiles[m.user_id] })) };
      });
    },
    async updateChat(id, patch) { const c = db.chats.find(x => x.id === id); Object.assign(c, patch); save(); H?.chat(c); },
    async listMessages(chatId, before) { return db.messages.filter(m => m.chat_id === chatId && (!before || m.created_at < before)).sort((a, b) => a.created_at.localeCompare(b.created_at)).slice(-PAGE).map(m => ({ ...m })); },
    async sendMessage(row) { const m = { id: rid(), created_at: now(), meta: {}, translations: {}, ...row, sender_id: myId };
      db.messages.push(m); const c = db.chats.find(x => x.id === m.chat_id); c.last_message_at = m.created_at; save(); setTimeout(() => H?.msg({ ...m }, "INSERT")); autoReply(m.chat_id); return m; },
    async updateMessage(id, patch) { const m = db.messages.find(x => x.id === id); Object.assign(m, patch); save(); H?.msg({ ...m }, "UPDATE"); },
    async markRead(chatId) { const m = db.members.find(x => x.chat_id === chatId && x.user_id === myId); if (m) { m.last_read_at = now(); save(); } },
    async upload(blob) { return new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }); },
    subscribe(h) { H = h; },
    joinTyping(_, cb) { typingCb = cb; }, leaveTyping() { typingCb = null; }, sendTyping() {}, callCh() { return { send() {}, close() {} }; },
    async schedule(row) { const x = { id: rid(), ...row }; (db.sched ||= []).push(x); save(); setTimeout(async () => { if (!(db.sched || []).some(y => y.id === x.id)) return; db.sched = db.sched.filter(y => y.id !== x.id); save();
      const m = await this.sendMessage({ chat_id: x.chat_id, kind: "text", text: x.text, src_lang: x.src_lang, translations: x.translations, meta: { sched: true } }); H?.msg(m, "INSERT"); }, Math.max(1000, new Date(x.send_at) - Date.now())); return x; },
    async listSched(chatId) { return (db.sched || []).filter(x => x.chat_id === chatId); }, async delSched(id) { db.sched = (db.sched || []).filter(x => x.id !== id); save(); },
    async ai(action, b) {
      await sleep(450);
      if (action === "translate") { const tr = {}; (b.targets || []).forEach(l => tr[l] = l === b.src_hint ? b.text : fake(b.text, l));
        return { src_lang: b.src_hint, translations: tr, back: b.back_lang ? b.text : undefined, warning: /!!!/.test(b.text) ? "(הדגמה) כך תיראה אזהרת תרבות." : "" }; }
      if (action === "voice") { const t = "(הקלטה לדוגמה — במצב הדגמה אין תמלול אמיתי)"; const tr = {}; (b.targets || []).forEach(l => tr[l] = fake(t, l)); return { src_lang: b.src_hint, transcript: t, translations: tr }; }
      if (action === "rephrase") return { text: "(הדגמה) כאן יופיע הסבר במילים פשוטות." };
      if (action === "ocr") return { original: "DEMO TEXT", translation: "(הדגמה) כאן יופיע תרגום הטקסט שבתמונה", items: [{ o: "EXIT", t: "(הדגמה) יציאה" }, { o: "NO PARKING", t: "(הדגמה) אין חניה" }] };
      if (action === "summary") return { text: "• (הדגמה) כאן יופיע סיכום השיחה\n• מה סוכם\n• משימות פתוחות" };
      if (action === "improve") return { text: "(הדגמה) " + b.text };
      if (action === "word") return { meaning: "(הדגמה) פירוש המילה", alternatives: ["alt1", "alt2"], translit: "(הגייה)", example: "Example sentence" };
      if (action === "translit") return { text: "(הדגמה) סוואדי קראפ" };
      if (action === "object") return { items: [{ name: "כוס", translation: "cup", translit: "קאפ" }] };
      if (action === "link") return { title: "Demo page", summary: "(הדגמה) סיכום הדף" };
      if (action === "replies") return { replies: ["בסדר, תודה 👍", "באיזו שעה?", "אני בדרך"] };
      if (action === "names") return { items: [{ lang: "en", text: b.name }, { lang: "ar", text: "موشيه" }, { lang: "ru", text: "Моше" }, { lang: "th", text: "โมเช่" }, { lang: "ja", text: "モシェ" }] };
      if (action === "mindmap") return { center: "(הדגמה) עבודה מחר", branches: [{ title: "שעות", items: ["מתחילים בשמונה", "הפסקה בעשר"] }, { title: "מקום", items: ["האתר בצפון"] }, { title: "משימות", items: ["להביא כלים", "לאשר תשלום"] }] };
      if (action === "subs") return { lines: [{ s: 0.5, e: 3, o: "Hello and welcome", t: "(הדגמה) שלום וברוכים הבאים" }, { s: 4, e: 7.5, o: "Today we will learn", t: "(הדגמה) היום נלמד" }] };
      if (action === "doc") return { title: "Demo", html: "<h2>(הדגמה)</h2><p>כאן יופיע המסמך המתורגם, עם כותרות, פסקאות וטבלאות.</p>" };
      return {};
    },
    async searchAll(q) { return db.messages.filter(m => (m.text + JSON.stringify(m.translations)).toLowerCase().includes(q.toLowerCase())); },
    async savePush() {},
    async touch() {}, async isAdmin() { return true; },
    async listContacts() { return db.contacts || []; },
    async react(mid, e) { const m = db.messages.find(x => x.id === mid); m.reactions = { ...(m.reactions || {}) }; if (!e) delete m.reactions[myId]; else m.reactions[myId] = e; save(); H?.msg({ ...m }, "UPDATE"); return m.reactions; },
    async purge() {}, presence(cb) { cb(new Set(["u2"])); }, async lastSeen() { return new Date(Date.now() - 3600e3).toISOString(); },
    async setMember(chatId, patch) { const m = db.members.find(x => x.chat_id === chatId && x.user_id === myId); Object.assign(m, patch); save(); },
    async saveContact(c) { db.contacts = (db.contacts || []).filter(x => x.phone !== c.phone); db.contacts.push(c); save(); return c; },
    async deleteContact(phone) { db.contacts = (db.contacts || []).filter(x => x.phone !== phone); save(); },
    async adminStats() { return { users: 3, users_today: 1, active_today: 2, active_week: 3, blocked: 0, chats: db.chats.filter(c => c.kind !== "self").length, groups: 0,
      messages: db.messages.length, messages_today: db.messages.length, voice: 0, images: 0,
      by_lang: [{ k: "he", n: 1 }, { k: "th", n: 1 }, { k: "ru", n: 1 }], by_country: [{ k: "IL", n: 1 }, { k: "TH", n: 1 }, { k: "RU", n: 1 }],
      per_day: [{ d: new Date().toISOString().slice(0, 10), n: db.messages.length }] }; },
    async adminUsers() { return Object.values(db.profiles).filter(Boolean).map(p => ({ ...p, country: { he: "IL", th: "TH", ru: "RU" }[p.lang] || "?",
      created_at: new Date().toISOString(), last_seen: new Date().toISOString(), blocked: !!p.blocked, msgs: db.messages.filter(m => m.sender_id === p.id).length, chats: 1 })); },
    async getSettings() { return ls.get("demo_settings", {}); }, async setSetting(k, v) { const x = ls.get("demo_settings", {}); x[k] = v || null; ls.set("demo_settings", x); },
    async setAvatar(id, url) { const p = db.profiles[id]; if (p) { p.avatar = url || null; save(); } },
    async report(other, cid, why, txt) { (db.reports ||= []).push({ id: rid(), reported: other, reported_name: db.profiles[other]?.name, reporter_name: me.name, reason: why, note: txt, created_at: new Date().toISOString() }); save(); },
    async adminReports() { return db.reports || []; }, async adminFiles() { return []; }, async reportDone(x) { db.reports = (db.reports || []).filter(r => r.id !== x); save(); }, async deleteAccount() { return "deleted"; },
    async setBlocked(id, b) { const p = db.profiles[id] || (id === "me" && db.profiles.me); if (p) p.blocked = b; save(); },
  };
}

const B = DEMO ? DemoBackend() : RealBackend();

/* ---------- מצב ---------- */
let me = null, chats = [], cur = null, msgs = [], view = "home";
const st = { online: new Set(), seg: "direct", showOrig: new Set(), open: null, simple: {}, typing: null, search: "", homeSearch: "", busy: false, aiQ: new Set(), trFail: new Set(), blobs: {}, tl: {}, lk: {} };
let installEvt = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });

/* ---------- עזרים לממשק ---------- */
addEventListener("unhandledrejection", e => { const m = String(e.reason?.message || e.reason || ""); if (/AbortError|NotAllowed|play\(\)|ResizeObserver/i.test(m + (e.reason?.name || "")) || !me || Date.now() - (st.errAt || 0) < 5000) return; st.errAt = Date.now(); toast(navigator.onLine === false || /fetch|network|timeout/i.test(m) ? T("netErr") : T("error"), 3500); });
// שמות לכפתורי סמל ולתיבות, בשביל הקראת מסך
const NAMES = () => ({ bk: T("back"), cb: T("back"), cm: T("more"), cqx: T("close"), srx: T("close"), pdx: T("close"), sbx: T("close"), rbx: T("cancel"), att: T("attach"), emb: T("emoji"), sd: T("send"), cmute: T("mute"), ccam: T("camera"), cflip: T("flipCam"), csp: T("listen"), fsz: T("textSize"), lsz: T("textSize"), vsz: T("textSize"), lmic: T("mute"), lend: T("callHang"), pwe: T("password") });
function nameAll() { const N = NAMES(); document.querySelectorAll("button,a,input,select,textarea").forEach(e => { if (e.dataset.named || e.title || e.getAttribute("aria-label")) return; e.dataset.named = 1;
  const own = (e.innerText || "").replace(/[^\p{L}\p{N}]+/gu, ""); if (own && e.tagName !== "SELECT") return; let n = N[e.id] || (e.hasAttribute("data-say") || e.hasAttribute("data-ps") ? T("listen") : e.hasAttribute("data-del") || e.hasAttribute("data-sdel") || e.hasAttribute("data-unpin") ? T("remove") : e.hasAttribute("data-pk") ? T("star") : e.hasAttribute("data-mic") ? T("tapSpeak") : e.hasAttribute("data-th") ? T("theme") + " " + e.dataset.th : "");
  if (!n && /INPUT|SELECT|TEXTAREA/.test(e.tagName)) n = e.closest(".f")?.querySelector("label")?.innerText || e.closest("label,.selbar,.irow")?.innerText?.split("\n")[0] || e.placeholder; if (n) e.setAttribute("aria-label", n.trim()); }); }
{ let nt = 0; new MutationObserver(() => { if (!nt) nt = setTimeout(() => { nt = 0; nameAll(); }, 150); }).observe(document.documentElement, { childList: true, subtree: true }); }
function toast(msg, ms = 2200) { const d = document.createElement("div"); d.className = "toast"; d.textContent = msg; $("#app").appendChild(d); setTimeout(() => d.remove(), ms); }
// שדה חסר: אומרים מה חסר ומסמנים אותו, במקום כפתור שלא קורה בו כלום
function need(sel, msg) { const e = $(sel); e?.focus(); e?.scrollIntoView?.({ block: "nearest" }); toast(msg); }
function sheet(html, onMount) { closeSheet(); const o = document.createElement("div"); o.className = "ov"; o.id = "ov";
  o.innerHTML = `<div class="sheet">${html}</div>`; o.addEventListener("click", e => { if (e.target === o) closeSheet(); }); $("#app").appendChild(o); onMount && onMount(o); return o; }
function closeSheet() { $("#ov")?.remove(); }
const ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  search: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 9.5 16a6.5 6.5 0 0 0 4.2-1.6l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"/></svg>',
  cam: '<svg viewBox="0 0 24 24"><path d="M9 3 7.2 5H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 15a5 5 0 1 1 0-10 5 5 0 0 1 0 10z"/></svg>',
  send: '<svg viewBox="0 0 24 24"><path d="M2 21 23 12 2 3v7l15 2-15 2z"/></svg>',
  dict: '<svg viewBox="0 0 24 24"><path d="M9 12a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v4a3 3 0 0 0 3 3zm4.5-3H15a6 6 0 0 1-5.25 5.95V17h-1.5v-2.05A6 6 0 0 1 3 9h1.5a4.5 4.5 0 0 0 9 0zM14 18h8v1.6h-8zm0-3.2h8v1.6h-8zM3 18h9v1.6H3z"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-3.1A7 7 0 0 0 19 11h-2z"/></svg>',
  clip: '<svg viewBox="0 0 24 24"><path d="M16.5 6v11.5a4 4 0 0 1-8 0V5a2.5 2.5 0 0 1 5 0v10.5a1 1 0 0 1-2 0V6H10v9.5a2.5 2.5 0 0 0 5 0V5a4 4 0 0 0-8 0v12.5a5.5 5.5 0 0 0 11 0V6h-1.5z"/></svg>',
};
async function copyText(t) { try { await navigator.clipboard.writeText(t); return; } catch {}
  const ta = document.createElement("textarea"); ta.value = t; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch {} ta.remove(); }
let APP_LOGO = ls.get("app_logo", null);
const logoSrc = () => APP_LOGO || "icon-192.png";
function applyLogo() { document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(l => l.href = logoSrc()); }
const demoBar = () => DEMO ? `<div class="demo">${esc(T("demo"))}</div>` : "";
const initial = n => (n || "?").trim().charAt(0).toUpperCase();
const fmtTime = iso => new Date(iso).toLocaleTimeString(uiLang, { hour: "2-digit", minute: "2-digit" });
const fmtDay = iso => { const d = new Date(iso), t = new Date(); if (d.toDateString() === t.toDateString()) return T("today");
  const y = new Date(t); y.setDate(t.getDate() - 1); if (d.toDateString() === y.toDateString()) return T("yesterday");
  return d.toLocaleDateString(uiLang, { weekday: "long", day: "numeric", month: "long", year: d.getFullYear() === t.getFullYear() ? undefined : "numeric" }); };
const langSelect = (id, val) => `<select class="in" id="${id}">${LANGS.map(([c, n]) => `<option value="${c}" ${c === val ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
const blobB64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
function nav(v, push = true) { view = v; if (push) history.pushState({ v, c: cur?.id }, ""); rerender(); }
addEventListener("popstate", e => {
  if ($("#ov")) { closeSheet(); history.pushState({ v: view, c: cur?.id }, ""); return; }
  stopMedia(); B.leaveTyping();
  const s = e.state; if (!s || s.v === "home") { cur = null; view = "home"; loadChats().then(rerender); return; }
  view = s.v; rerender();
});

/* ---------- שיחות ---------- */
const others = c => (c.members || []).filter(m => m.user_id !== me.id);
let contacts = [];
const normPhone = p => String(p || "").replace(/\D/g, "").slice(-9);
const nameOf = u => { if (!u) return "?"; const k = contacts.find(x => (x.user_id && x.user_id === (u.user_id || u.id)) || (u.phone && normPhone(x.phone) === normPhone(u.phone)));
  return k?.name || u.name || "?"; };
const chatTitle = c => c.kind === "self" ? T("selfChat") : c.kind === "group" ? (c.title || T("newGroup")) : nameOf(others(c)[0]);
const AVC = [["#7c3aed", "#db2777"], ["#2563eb", "#06b6d4"], ["#059669", "#84cc16"], ["#ea580c", "#facc15"], ["#db2777", "#f97316"], ["#0891b2", "#6366f1"], ["#4f46e5", "#a855f7"]];
const avatarOf = c => c.kind === "direct" ? others(c)[0]?.avatar : c.kind === "self" ? null : c.avatar;
function avHtml(c, cls = "av", extra = "") { const t = chatTitle(c), src = avatarOf(c);
  if (src) return `<div class="${cls}" style="padding:0;overflow:hidden;${extra}"><img src="${esc(src)}" alt="" style="width:100%;height:100%;object-fit:cover"></div>`;
  if (c.kind === "self") return `<div class="${cls} self" style="${extra}">文</div>`;
  if (c.kind === "group") return `<div class="${cls}" style="background:linear-gradient(135deg,#0ea5e9,#22c55e);${extra}">👥</div>`;
  return `<div class="${cls}" style="${avStyle(t)};${extra}">${esc(initial(t))}</div>`; }
const avStyle = n => { let h = 0; for (const ch of String(n || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; const [a, b] = AVC[h % AVC.length]; return `background:linear-gradient(135deg,${a},${b})`; };
const targetLangs = c => c.kind === "self" ? [c.self_target_lang || "en"] : [...new Set(others(c).map(m => m.lang).filter(Boolean))];
function msgText(m, c, lang = me.lang) {
  if (m.meta?.call) return callLabel(m);
  const others0 = m.sender_id !== me.id && c.kind !== "self";
  if (others0 && m.meta?.fix?.[lang]) return m.meta.fix[lang];
  if (others0 && m.text && (!chatPref(c.id).auto || (prefs.never || []).includes(m.src_lang))) return m.text;
  if (m.sender_id === me.id && c.kind !== "self") { if (!m.src_lang || m.src_lang === lang) return m.text; return m.translations?.[lang] ?? null; }
  if (c.kind === "self") { const tl = m.src_lang && m.src_lang !== me.lang ? me.lang : (c.self_target_lang || "en"); return m.translations?.[tl] ?? null; }
  if (m.src_lang === lang) return m.text;
  return m.translations?.[lang] ?? null;
}
const previewText = (m, c) => { if (!m) return ""; if (m.meta?.deleted) return "🚫 " + T("msgDeleted"); if (m.meta?.call) return callLabel(m); const ic = { voice: "🎤 ", image: "📷 ", location: "📍 ", task: "✅ " }[m.kind] || "";
  return ic + (m.sender_id === me.id ? m.text : (msgText(m, c) ?? m.text)); };
async function loadChats() { try { [chats, contacts] = await Promise.all([B.listChats(), B.listContacts().catch(() => contacts)]); } catch (e) { console.error(e); } }
const PAGE = 500;
async function openChat(id, highlight) {
  const tk = st.openTk = (st.openTk || 0) + 1; const [, list] = await Promise.all([loadChats(), B.purge(id).catch(() => {}).then(() => B.listMessages(id))]); if (st.openTk !== tk) return; const c = chats.find(x => x.id === id); if (!c) return; st.more500 = list.length >= PAGE;
  cur = c; st.sumBan = (cur.unread || 0) >= 15 ? cur.unread : 0;
  msgs = list.filter(m => !cur.my_cleared || m.created_at > cur.my_cleared); st.open = null; st.reply = null; st.search = ""; st.highlight = highlight || null;
  B.joinTyping(id, u => { st.typing = u; renderHeaderSub(); clearTimeout(st.tt); st.tt = setTimeout(() => { st.typing = null; renderHeaderSub(); }, 3000); });
  B.markRead(id).catch(() => {});
  nav("chat");
}
function historyFor(c, n = 8) {
  return msgs.slice(-n).map(m => ({ who: m.sender_id === me.id ? me.name : nameOf(c.members.find(x => x.user_id === m.sender_id)), text: m.text }));
}
// השלמת תרגום חסר (הודעה שהגיעה בלי תרגום לשפה שלי / שינוי שפת יעד)
async function aiTranslate(body) {
  const want = [...new Set((body.targets || []).filter(Boolean))], res = await B.ai("translate", body); if (!want.length) return res; const src = String(body.text || ""), long = src.split(/\s+/).length >= 3 && !/https?:/.test(src);
  const wrong = tr => want.filter(l => { const t = tr?.[l]; return t && !inScript(t, l) && (!sameTxt(t, src) || long); });
  const w = wrong(res?.translations); if (!w.length) return res; const tr = { ...res.translations };
  try { const r2 = await B.ai("translate", { text: src, src_hint: res.src_lang || body.src_hint, targets: w, context: ((body.context || "") + ` Write each translation only in its target language (${w.join(", ")}), in its own script.`).trim(), glossary: body.glossary }); w.forEach(l => { tr[l] = r2?.translations?.[l]; }); } catch { w.forEach(l => delete tr[l]); }
  wrong(tr).forEach(l => delete tr[l]); return { ...res, translations: tr };
}
async function ensureTr(m, c, lang) {
  const key = m.id + lang; if (st.aiQ.has(key) || !m.text) return; st.aiQ.add(key); st.trFail.delete(key);
  try {
    const r = await aiTranslate({ text: m.text, src_hint: m.src_lang, targets: [lang], context: c.context, glossary: c.glossary, history: historyFor(c) });
    if (!r?.translations?.[lang]) throw new Error("empty");
    const tr = { ...(m.translations || {}), ...(r.translations || {}) };
    m.translations = tr; renderMsgs(); B.updateMessage(m.id, { translations: tr }).catch(() => {});
  } catch (e) { console.error(e); st.trFail.add(key); st.aiQ.delete(key); renderMsgs(); }
}

/* ---------- כניסה ---------- */
function renderLogin(mode = "in", email = "") {
  if (!ls.get("introSeen", false)) return showIntro(() => renderLogin(mode, email));
  const titles = { in: T("signIn"), up: T("signUp"), reset: T("forgotPw") };
  $("#app").innerHTML = `${demoBar()}<div class="login">
    <div class="orbs"><span>שלום</span><span>Hello</span><span>สวัสดี</span><span>Привет</span><span>مرحبا</span><span>你好</span><span>Hola</span><span>नमस्ते</span></div>
    <div class="lcard">
      <img class="logo" src="${logoSrc()}" alt=""><h1>ChatTranslate</h1><p class="lsub">${esc(T("loginSub"))}</p>
      ${mode !== "reset" ? `<div class="ltabs"><button data-m="in" class="${mode === "in" ? "on" : ""}">${esc(T("signIn"))}</button><button data-m="up" class="${mode === "up" ? "on" : ""}">${esc(T("signUp"))}</button></div>` : `<h3 style="margin:4px 0 8px">${esc(titles.reset)}</h3>`}
      <div class="f"><label>${esc(T("email"))}</label><input class="in" id="em" type="email" inputmode="email" autocomplete="email" dir="ltr" value="${esc(email)}" placeholder="name@gmail.com"></div>
      ${mode !== "reset" ? `<div class="f"><label>${esc(T("password"))}</label><div class="pwrap"><input class="in" id="pw" type="password" autocomplete="${mode === "up" ? "new-password" : "current-password"}" dir="ltr" placeholder="${esc(mode === "up" ? T("pwMin") : "")}"><button type="button" class="pwe" id="pwe">👁</button></div></div>` : ""}
      ${mode === "up" ? `<div class="f"><label>${esc(T("password2"))}</label><input class="in" id="pw2" type="password" autocomplete="new-password" dir="ltr"></div>` : ""}
      <button class="btn grad" id="go">${esc(mode === "in" ? T("signIn") : mode === "up" ? T("createAccount") : T("sendReset"))} →</button>
      ${mode === "in" ? `<button class="linkbtn" id="fp">${esc(T("forgotPw"))}</button>` : ""}
      ${mode === "reset" ? `<button class="linkbtn" id="bk">${esc(T("back"))}</button>` : ""}
      <div id="lmsg"></div>
      <button class="pill dark" id="ll" style="margin-top:12px">🌐 ${esc(langName(uiLang))}</button>
    </div></div>`;
  document.querySelectorAll(".ltabs [data-m]").forEach(b => b.onclick = () => renderLogin(b.dataset.m, $("#em").value.trim()));
  $("#fp") && ($("#fp").onclick = () => renderLogin("reset", $("#em").value.trim()));
  $("#bk") && ($("#bk").onclick = () => renderLogin("in", $("#em").value.trim()));
  $("#pwe") && ($("#pwe").onclick = () => { const p = $("#pw"); p.type = p.type === "password" ? "text" : "password"; });
  const msg = (t, ok) => { $("#lmsg").innerHTML = `<div class="warnbox" style="${ok ? "background:#dcfce7" : ""}">${esc(t)}</div>`; };
  const go = $("#go");
  go.onclick = async () => {
    const e = $("#em").value.trim(); if (!/\S+@\S+\.\S+/.test(e)) return msg(T("badEmail"));
    go.disabled = true;
    try {
      if (mode === "reset") { await B.resetPw(e); msg(T("resetSent"), true); go.disabled = false; return; }
      const pw = $("#pw").value; if (pw.length < 6) { go.disabled = false; return msg(T("pwMin")); }
      if (mode === "up") { if (pw !== $("#pw2").value) { go.disabled = false; return msg(T("pwMismatch")); }
        const d = await B.signUp(e, pw); if (!d.session) { go.disabled = false; return msg(T("confirmNeeded"), true); } }
      else await B.signIn(e, pw);
      await afterLogin(e);
    } catch (x) { msg(errT(x)); go.disabled = false; }
  };
  $("#ll").onclick = () => sheet(`<div class="langgrid" id="lgd">${LANGS.map(([c, n]) => `<button data-l="${c}">${esc(n)}</button>`).join("")}</div>`,
    o => o.onclick = async e => { const b = e.target.closest("[data-l]"); if (!b) return; closeSheet(); await setUiLang(b.dataset.l); ls.set("ui_pick", b.dataset.l); renderLogin(mode, $("#em")?.value || ""); });
}
function renderProfile(email) {
  const p = me || { name: "", phone: "", lang: ls.get("ui_pick", null) || deviceLang(), email };
  $("#app").innerHTML = `${demoBar()}<div class="onb"><div class="onbhero"><img src="${logoSrc()}" alt=""><h1>${esc(T("welcomeTitle"))}</h1><p>${esc(T("welcomeSub"))}</p>
    <div class="onbsteps"><span>✍️ ${esc(T("onbStep1"))}</span><span>🌐 ${esc(T("onbStep2"))}</span><span>💬 ${esc(T("onbStep3"))}</span></div></div>
    <div class="onbcard"><h2>${esc(T("profileTitle"))}</h2>
    <div class="f"><label>${esc(T("name"))}</label><input class="in" id="nm" value="${esc(p.name)}" placeholder="${esc(T("namePh"))}" autocomplete="name"></div>
    <div class="f"><label>${esc(T("phone"))}</label><input class="in" id="ph" type="tel" inputmode="tel" dir="ltr" value="${esc(p.phone || "")}"></div>
    <div class="f"><label>${esc(T("myLang"))}</label>${langSelect("lg", p.lang)}</div>
    <button class="btn grad" id="sv">${esc(T("continue"))}</button></div></div>`;
  $("#lg").onchange = async e => { await setUiLang(e.target.value); };
  $("#sv").onclick = async () => {
    const name = $("#nm").value.trim(); if (!name) return toast(T("name"));
    try { me = await B.saveProfile({ name, phone: $("#ph").value.trim() || null, lang: $("#lg").value, email: p.email || email || null });
      await setUiLang(me.lang); await startApp(); } catch (x) { toast(errT(x)); }
  };
}
async function afterLogin(email) {
  me = await B.getProfile();
  if (!me || !me.name) return renderProfile(email);
  await setUiLang(me.lang); await startApp();
}

/* ---------- מסך ראשי ---------- */
function deviceInfo() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  const reg = (navigator.languages || []).map(l => l.split("-")[1]).find(Boolean);
  const TZ = { "Asia/Jerusalem": "IL", "Asia/Tel_Aviv": "IL", "Asia/Bangkok": "TH", "Europe/Moscow": "RU", "Europe/Kiev": "UA", "Europe/Kyiv": "UA",
    "America/New_York": "US", "America/Chicago": "US", "America/Los_Angeles": "US", "Europe/London": "GB", "Europe/Paris": "FR", "Europe/Berlin": "DE",
    "Asia/Kolkata": "IN", "Asia/Manila": "PH", "Asia/Shanghai": "CN", "Africa/Addis_Ababa": "ET", "Africa/Asmara": "ER", "Asia/Colombo": "LK", "Asia/Kathmandu": "NP" };
  const ua = navigator.userAgent; const dev = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iPhone" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "Other";
  return { timezone: tz, country: (TZ[tz] || reg || "").toUpperCase() || null, device: dev };
}
async function startApp() {
  B.subscribe({ msg: onMsg, member: onMember, chat: onChat, up: () => syncNow() }); listenRings();
  B.touch(deviceInfo()).catch(() => {});
  B.presence(set => { st.online = set; if (view === "chat") renderHeaderSub(); if (view === "home") document.querySelectorAll("[data-c]").forEach(r => { const c = chats.find(x => x.id === r.dataset.c);
    r.querySelector(".av")?.classList.toggle("on", !!(c && c.kind === "direct" && set.has(others(c)[0]?.user_id))); }); });
  setInterval(() => { if (!document.hidden) B.touch({}).catch(() => {}); }, 60000);
  subscribePush(true);
  document.addEventListener("visibilitychange", () => { B.touch({}).catch(() => {}); if (!document.hidden) syncNow(); }); addEventListener("online", () => syncNow());
  me.isAdmin = await B.isAdmin().catch(() => false);
  await loadChats();
  history.replaceState({ v: "home" }, ""); view = "home"; rerender();
  if (ls.get("pw_recovery", false)) { ls.set("pw_recovery", false); nav("settings"); setTimeout(() => { toast(T("setNewPw"), 5000); $("#npw")?.focus(); }, 300); }
  // פרמטרים בכתובת: הוספה מ-QR/הזמנה, פתיחת שיחה מהתראה, שיתוף מאפליקציה אחרת
  const q = new URLSearchParams(location.search); const pend = ls.get("pending_add", null);
  const add = q.get("add") || pend; if (add && add !== me.id) { ls.set("pending_add", null); askContext(async ctx => openChat(await B.openDirect(add, ctx))); }
  const lec = q.get("lecture") || ls.get("pending_lecture", null); if (lec) { ls.set("pending_lecture", null); st.lect = null; st.lectJoin = lec; nav("lecture"); }
  if (q.get("chat")) openChat(q.get("chat"));
  const go = q.get("go"); if (go === "self") B.openSelf().then(openChat).catch(() => {}); else if (["cam", "f2f", "scan", "lecture", "vsub"].includes(go)) nav(go);
  const sh = q.get("text") || q.get("title"); if (sh) showShared([q.get("title"), q.get("text"), q.get("url")].filter(Boolean).join("\n"));
  if (q.toString()) history.replaceState({ v: "home" }, "", location.pathname);
}
function bottomNav(active) {
  const it = [["chats", "💬", T("tabChats")], ["self", "文", T("selfChat")], ["tools", "✨", T("tabTools")], ["settings", "⚙️", T("settings")]];
  return `<nav class="bnav">${it.map(([k, i, l]) => `<button data-tab="${k}" class="${active === k ? "on" : ""}"><span class="bi">${i}</span><span>${esc(l)}</span></button>`).join("")}</nav>`;
}
function bindNav() {
  $(".bnav")?.addEventListener("click", async e => { const b = e.target.closest("[data-tab]"); if (!b) return; const k = b.dataset.tab;
    if (k === "self") return openChat(await B.openSelf());
    if (k === "settings") return nav("settings");
    st.tab = k; if (view !== "home") nav("home"); else rerender(); });
}
function renderHome() {
  if (st.tab === "tools") return renderTools();
  const arch = new Set(ls.get("archived", [])); const nArch = chats.filter(c => c.kind !== "self" && arch.has(c.id)).length; if (!nArch) st.showArch = false;
  const list = chats.filter(c => c.kind !== "self" && (st.showArch ? arch.has(c.id) : !arch.has(c.id))).sort((a, b) => (b.my_pinned - a.my_pinned) || (b.last_message_at || "").localeCompare(a.last_message_at || ""));
  const q = st.homeSearch.toLowerCase();
  const seg = st.seg || "direct";
  const segList = st.showArch ? list : list.filter(c => seg === "group" ? c.kind === "group" : seg === "req" ? isRequest(c) : c.kind !== "group" && !isRequest(c));
  const nReq = list.filter(isRequest).length;
  const shown = q ? segList.filter(c => chatTitle(c).toLowerCase().includes(q)) : segList;
  const unreadOf = k => list.filter(c => k === "req" ? isRequest(c) : k === "group" ? c.kind === "group" : c.kind !== "group" && !isRequest(c)).reduce((n, c) => n + (c.unread || 0), 0);
  $("#app").innerHTML = `${demoBar()}${me.blocked ? `<div class="demo" style="background:#ffd6d6;color:#8a0000">${esc(T("blockedMsg"))}</div>` : ""}
    <header class="hero2">
      <div class="hrow"><div class="logo2"><img src="${logoSrc()}" alt=""></div>
        <div class="grow"><div class="hi">${esc(T("hello", { name: me.name }))}</div><div class="brand">ChatTranslate</div></div>
        <button class="pill" id="hl1">🌐 ${esc(langName(me.lang))}</button></div>
      <div class="sbox">${ICON.search}<input id="hq" placeholder="${esc(T("searchChats"))}" value="${esc(st.homeSearch)}"></div>
      <div class="seg">${[["direct", "💬 " + T("tabChats")], ["group", "👥 " + T("groupsTab")], ...(nReq ? [["req", "📥 " + T("requests")]] : [])].map(([k, l]) => `<button data-seg="${k}" class="${seg === k ? "on" : ""}">${esc(l)}${unreadOf(k) ? ` <b>${unreadOf(k)}</b>` : ""}</button>`).join("")}</div>
    </header>
    <div class="scroll list" id="hl">
      ${wordOfDay()}
      ${st.showArch ? `<button class="row card archrow" id="arb"><span class="e">←</span><div class="grow"><b>📦 ${esc(T("archive"))}</b><small>${esc(T("archiveSub"))}</small></div></button>` : nArch && !q ? `<button class="row card archrow" id="arb"><span class="e">📦</span><div class="grow"><b>${esc(T("archive"))}</b></div><span class="badge alt">${nArch}</span></button>` : ""}
      ${seg === "req" ? `<p class="s" style="margin:0 4px 8px;color:var(--mut)">${esc(T("requestsSub"))}</p>` : ""}
      ${!DEMO && pushSupported() && Notification.permission === "default" && !ls.get("pushDismiss", false) ? `<div class="pushcard"><span class="pi">🔔</span><div class="grow"><b>${esc(T("pushTitle"))}</b><small>${esc(T("pushSub"))}</small></div>
        <button class="btn grad" id="pon" style="width:auto;margin:0;padding:9px 14px">${esc(T("enable"))}</button><button id="pdx" class="pdx">✕</button></div>` : ""}
      ${shown.map((c, i) => `<div class="row card" data-c="${c.id}" style="animation-delay:${Math.min(i, 12) * 35}ms">
        <div class="avw">${avHtml(c, "av" + (c.kind === "direct" && st.online.has(others(c)[0]?.user_id) ? " on" : ""))}${c.kind === "direct" && others(c)[0]?.lang && others(c)[0].lang !== me.lang ? `<span class="lbadge">${esc(others(c)[0].lang.slice(0, 2).toUpperCase())}</span>` : ""}</div><div class="grow">
        <div class="t1"><span class="nm">${esc(chatTitle(c))}</span><small>${c.my_pinned ? "📌 " : ""}${c.last ? (fmtDay(c.last.created_at) === T("today") ? fmtTime(c.last.created_at) : fmtDay(c.last.created_at)) : ""}</small></div>
        <div class="t2"><span class="pv" dir="auto">${esc(previewText(c.last, c)) || `<i>${esc(T("noMsgs"))}</i>`}</span>${c.unread ? `<span class="badge">${c.unread}</span>` : c.kind === "direct" ? `<span class="lang">${esc(langName(others(c)[0]?.lang))}</span>` : ""}</div></div></div>`).join("")}
      ${!shown.length && !st.showArch && seg === "direct" && list.length && !q ? `<div class="emptybig"><div class="eico">💬</div><h3>${esc(T("noActive"))}</h3><p>${esc(nReq ? T("noActiveReq") : T("noChats"))}</p><button class="btn grad" id="e3">＋ ${esc(T("newChat"))}</button></div>` : ""}
      ${!shown.length && !st.showArch && seg === "group" && !q ? `<div class="emptybig"><h3>👥 ${esc(T("noGroups"))}</h3><button class="btn grad" id="e2">＋ ${esc(T("newGroup"))}</button></div>` : ""}
      ${!list.length && !nArch ? `<div class="emptybig"><div class="bubbles"><span>שלום</span><span>Hello</span><span>สวัสดี</span><span>Привет</span><span>مرحبا</span><span>你好</span></div>
        <h3>${esc(T("emptyTitle"))}</h3><p>${esc(T("noChats"))}</p><button class="btn grad" id="e1">＋ ${esc(T("newChat"))}</button></div>` : ""}
      <div id="sres"></div><div style="height:90px"></div>
    </div><button class="fab" id="fab" aria-label="${esc(T("newChat"))}">＋</button>${bottomNav("chats")}`;
  bindNav();
  $("#hl1").onclick = langSheet; $("#arb") && ($("#arb").onclick = () => { st.showArch = !st.showArch; rerender(); });
  $("#pon") && ($("#pon").onclick = enablePush); $("#pdx") && ($("#pdx").onclick = () => { ls.set("pushDismiss", true); rerender(); });
  document.querySelector(".seg").onclick = e => { const b = e.target.closest("[data-seg]"); if (b) { st.seg = b.dataset.seg; rerender(); } };
  $("#fab").onclick = () => seg === "group" ? newGroupSheet() : newChatSheet(); $("#e1") && ($("#e1").onclick = newChatSheet); $("#e2") && ($("#e2").onclick = newGroupSheet); $("#e3") && ($("#e3").onclick = newChatSheet);
  let lp = null; const hlEl = $("#hl");
  hlEl.addEventListener("contextmenu", e => { const r = e.target.closest("[data-c]"); if (r) { e.preventDefault(); rowMenu(r.dataset.c); } });
  hlEl.addEventListener("touchstart", e => { const r = e.target.closest("[data-c]"); if (!r) return; lp = setTimeout(() => { lp = "done"; navigator.vibrate?.(20); rowMenu(r.dataset.c); }, 550); }, { passive: true });
  ["touchend", "touchmove"].forEach(ev => hlEl.addEventListener(ev, () => { if (lp && lp !== "done") clearTimeout(lp); setTimeout(() => lp = null, 50); }, { passive: true }));
  $("#hl").onclick = async e => { if (lp === "done") return; const r = e.target.closest("[data-c],[data-m]"); if (!r) return;
    if (r.dataset.m) return openChat(r.dataset.mc, r.dataset.m);
    openChat(r.dataset.c); };
  const hq = $("#hq"); hq.oninput = () => { st.homeSearch = hq.value; clearTimeout(st.hst); st.hst = setTimeout(homeSearch, 400);
      const pos = hq.selectionStart; rerender(); const n = $("#hq"); n.focus(); n.setSelectionRange(pos, pos); };
  if (st.homeSearch.length > 1) homeSearch(true);
}
function rowMenu(id) {
  const c = chats.find(x => x.id === id); if (!c) return;
  sheet(`<h2>${esc(chatTitle(c))}</h2><div class="menu">
    <button data-k="pin"><span class="e">📌</span>${esc(c.my_pinned ? T("unpinChat") : T("pinChat"))}</button>
    <button data-k="info"><span class="e">ℹ️</span>${esc(T("contactInfo"))}</button>
    <button data-k="read"><span class="e">✓✓</span>${esc(T("markRead"))}</button>
    <button data-k="arch"><span class="e">📦</span>${esc(ls.get("archived", []).includes(c.id) ? T("unarchive") : T("toArchive"))}</button></div>`, o => o.onclick = async e => {
    const b = e.target.closest("[data-k]"); if (!b) return; closeSheet(); const k = b.dataset.k;
    if (k === "pin") { c.my_pinned = !c.my_pinned; rerender(); await B.setMember(c.id, { pinned: c.my_pinned }).catch(() => {}); }
    if (k === "info") { await openChat(c.id); nav("info"); }
    if (k === "read") { c.unread = 0; rerender(); await B.markRead(c.id).catch(() => {}); }
    if (k === "arch") { const a = ls.get("archived", []); const on = a.includes(c.id); ls.set("archived", on ? a.filter(x => x !== c.id) : [...a, c.id]); toast(T(on ? "unarchived" : "archived")); rerender(); } });
}
function renderTools() {
  const tools = [["cam", "📷", T("liveCam"), T("liveCamSub"), "#7c3aed,#db2777"], ["docs", "📄", T("docs"), T("docsSub"), "#2563eb,#06b6d4"],
    ["broadcast", "📣", T("broadcast"), T("broadcastSub"), "#ea580c,#facc15"], ["phrases", "⭐", T("phrases"), T("phrasesSub"), "#059669,#84cc16"], ["vsub", "🎬", T("vsub"), T("vsubSub2"), "#dc2626,#7c3aed"], ["lecture", "🎓", T("lecture"), T("lectureSub2"), "#0f766e,#2563eb"], ["clock", "🕐", T("worldClock"), T("worldClockSub2"), "#0284c7,#22d3ee"], ["names", "📛", T("myNameWorld"), T("myNameWorldSub2"), "#c026d3,#f59e0b"], ["words", "📚", T("myWords"), T("myWordsSub"), "#db2777,#f97316"],
    ["qr", "🔳", T("myQr"), T("myQrSub"), "#0891b2,#6366f1"], ["help", "❓", T("help"), T("helpSub"), "#64748b,#94a3b8"]];
  if (me.isAdmin) tools.push(["admin", "🛡️", T("admin"), T("adminSub"), "#111827,#4f46e5"]);
  $("#app").innerHTML = `${demoBar()}<header class="hero2 small"><div class="hrow"><div class="grow"><div class="brand">${esc(T("tabTools"))}</div><div class="hi">${esc(T("toolsSub"))}</div></div>
      <button class="pill" id="hl1">🌐 ${esc(langName(me.lang))}</button></div></header>
    <div class="scroll"><div class="tools">${tools.map(([k, i, t, d, g], n) => `<button class="tool" data-v="${k}" style="animation-delay:${n * 50}ms">
      <span class="ti" style="background:linear-gradient(135deg,${g})">${i}</span><b>${esc(t)}</b><small>${esc(d)}</small></button>`).join("")}</div><div style="height:90px"></div></div>${bottomNav("tools")}`;
  bindNav(); $("#hl1").onclick = langSheet;
  $(".tools").onclick = e => { const b = e.target.closest("[data-v]"); if (!b) return; if (b.dataset.v === "qr") return showMyQr(); nav(b.dataset.v); };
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
    <button data-v="vsub"><span class="e">🎬</span>${esc(T("vsub"))}</button>
    <button data-v="phrases"><span class="e">⭐</span>${esc(T("phrases"))}</button>
    <button data-v="settings"><span class="e">⚙️</span>${esc(T("settings"))}</button>
    <button data-v="help"><span class="e">❓</span>${esc(T("help"))}</button>
    ${me.isAdmin ? `<button data-v="admin"><span class="e">🛡️</span><b>${esc(T("admin"))}</b></button>` : ""}</div>`,
    o => o.onclick = e => { const b = e.target.closest("[data-v]"); if (b) { closeSheet(); nav(b.dataset.v); } });
}

function langSheet() {
  const sug = suggestLangs().filter(l => l !== me.lang);
  sheet(`<h2>🌐 ${esc(T("myLang"))}</h2><p class="s">${esc(T("langSub"))}</p>${sug.length ? `<div class="s" style="margin:4px 0">${esc(T("suggested"))}: <span class="langgrid" style="display:inline-flex;gap:6px;flex-wrap:wrap" id="lsug">${sug.map(c => `<button data-l="${c}">⭐ ${esc(langName(c))}</button>`).join("")}</span></div>` : ""}<input class="in" id="lq" placeholder="${esc(T("search"))}">
    <div class="langgrid" id="lgd">${LANGS.map(([c, n]) => `<button data-l="${c}" class="${c === me.lang ? "on" : ""}">${esc(n)}</button>`).join("")}</div>`, o => {
    $("#lq").oninput = e => { const q = e.target.value.toLowerCase(); o.querySelectorAll("[data-l]").forEach(b => b.style.display = (b.textContent + b.dataset.l).toLowerCase().includes(q) ? "" : "none"); };
    $("#lsug") && ($("#lsug").onclick = e => $("#lgd").onclick(e));
    $("#lgd").onclick = async e => { const b = e.target.closest("[data-l]"); if (!b) return; closeSheet();
      try { me = { ...me, ...(await B.saveProfile({ name: me.name, phone: me.phone, email: me.email, lang: b.dataset.l })) }; } catch (x) { return toast(errT(x)); }
      st.aiQ.clear(); st.trFail.clear(); await setUiLang(me.lang); rerender(); toast("🌐 " + langName(me.lang)); };
  });
}

/* ---------- שיחה חדשה / QR / קבוצה ---------- */
function askContext(cb) {
  sheet(`<h2>${esc(T("ctxTitle"))}</h2><p class="s">${esc(T("ctxSub"))}</p>
    <textarea class="in" id="cx" placeholder="${esc(T("ctxPh"))}"></textarea>
    <div class="chips">${(UI.ctxEx || S.en.ctxEx).map(x => `<button data-x="${esc(x)}">${esc(x)}</button>`).join("")}</div>
    <p class="s" style="margin:8px 0 2px">${esc(T("domainTitle"))}</p><div class="chips" id="dch">${domainChips()}</div>
    <button class="btn" id="cs">${esc(T("save"))}</button><button class="btn alt" id="ck">${esc(T("skip"))}</button>`, o => {
    o.querySelector(".chips").onclick = e => { const b = e.target.closest("[data-x]"); if (b) $("#cx").value = b.dataset.x; };
    bindDomainChips();
    $("#cs").onclick = () => { const v = $("#cx").value.trim(); closeSheet(); cb(v); };
    $("#ck").onclick = () => { closeSheet(); cb(""); };
  });
}
function newChatSheet() {
  const list = contacts.map(k => `<div class="row crow" data-k="${esc(k.phone)}"><div class="av" style="${avStyle(k.name)}">${esc(initial(k.name))}</div>
    <div class="grow"><div class="t1"><span>${esc(k.name)}</span></div><div class="t2" dir="ltr" style="justify-content:flex-start">${esc(k.phone)}${k.user_id ? "" : ` · ${esc(T("notJoined"))}`}</div></div></div>`).join("");
  sheet(`<h2>${esc(T("newChat"))}</h2>
    <div class="f"><label>${esc(T("contactName"))}</label><input class="in" id="fn" placeholder="${esc(T("contactNamePh"))}"></div>
    <div class="f"><label>${esc(T("phone"))}</label><input class="in" id="fq" type="tel" inputmode="tel" dir="ltr" placeholder="050-0000000"></div>
    <button class="btn" id="fg">${esc(T("saveAndChat"))}</button>
    <div id="fr"></div>
    <div class="quick"><button id="sq"><span>📷</span>${esc(T("scanQr"))}</button><button id="mq"><span>🔳</span>${esc(T("myQr"))}</button><button id="ng"><span>👥</span>${esc(T("newGroup"))}</button></div>
    ${contacts.length ? `<h3 class="ah">${esc(T("contacts"))} (${contacts.length})</h3><div class="clist">${list}</div>` : ""}`, o => {
    $("#fg").onclick = async () => {
      const name = $("#fn").value.trim(), q = $("#fq").value.trim();
      if (!name) { $("#fn").focus(); return toast(T("contactName")); }
      if (normPhone(q).length < 9) { $("#fq").focus(); return toast(T("phone")); }
      const fr = $("#fr"); fr.innerHTML = `<div style="text-align:center;padding:10px"><span class="spin"></span></div>`;
      const u = await B.findUser(q).catch(() => null);
      try { await B.saveContact({ phone: q, name, user_id: u?.id || null }); contacts = await B.listContacts().catch(() => contacts); } catch (e) { console.error(e); }
      if (u) { closeSheet(); askContext(async ctx => openChat(await B.openDirect(u.id, ctx))); return; }
      showInvite(fr, name, q);
    };
    o.querySelector(".clist")?.addEventListener("click", async e => { const r = e.target.closest("[data-k]"); if (!r) return;
      const k = contacts.find(x => x.phone === r.dataset.k); if (!k) return;
      if (k.user_id) { closeSheet(); const ex = chats.find(c => c.kind === "direct" && others(c)[0]?.user_id === k.user_id);
        if (ex) return openChat(ex.id); return askContext(async ctx => openChat(await B.openDirect(k.user_id, ctx))); }
      const u = await B.findUser(k.phone).catch(() => null);
      if (u) { await B.saveContact({ ...k, user_id: u.id }); closeSheet(); return askContext(async ctx => openChat(await B.openDirect(u.id, ctx))); }
      showInvite($("#fr"), k.name, k.phone); $("#fr").scrollIntoView({ behavior: "smooth" }); });
    $("#sq").onclick = () => { closeSheet(); nav("scan"); };
    $("#mq").onclick = showMyQr;
    $("#ng").onclick = newGroupSheet;
    setTimeout(() => $("#fn")?.focus(), 100);
  });
}
function showInvite(box, name, phone) {
  const link = `${APP_URL}?add=${me.id}`, txt = T("inviteText", { link });
  const ph = String(phone).replace(/\D/g, "").replace(/^0/, "972");
  box.innerHTML = `<div class="warnbox">${esc(T("notFound", { q: name }))}</div>
    <a class="btn green" style="display:block;text-align:center;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${ph}?text=${encodeURIComponent(txt)}">${esc(T("inviteWa"))}</a>
    <a class="btn alt" style="display:block;text-align:center;text-decoration:none" href="sms:${esc(phone)}?body=${encodeURIComponent(txt)}">${esc(T("inviteSms"))}</a>`;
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
function contactsList() { const m = new Map(); chats.filter(c => c.kind === "direct").forEach(c => others(c).forEach(o => m.set(o.user_id, { ...o, name: nameOf(o) }))); return [...m.values()]; }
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
  $("#app").innerHTML = `${demoBar()}<div class="top chattop">
    <button class="ib" id="cb">${ICON.back}</button>
    <div class="hdr" id="hdr">${avHtml(c, "av", "width:40px;height:40px;font-size:16px;border-radius:14px")}
    <div class="grow"><h1 style="font-size:17px">${esc(chatTitle(c))}</h1><div class="sub" id="csub"></div></div></div>
    ${c.kind === "direct" ? `<button class="ib" id="cvid" title="${esc(T("videoCall"))}">🎥</button><button class="ib" id="ccall" title="${esc(T("voiceCall"))}">📞</button>` : c.kind === "group" ? `<button class="ib" id="gcall" title="${esc(T("groupCall"))}" aria-label="${esc(T("groupCall"))}">📞</button>` : ""}<button class="ib" id="cm">${ICON.menu}</button></div>
    ${st.searchOpen ? `<div class="searchbar"><input class="in" id="cq" placeholder="${esc(T("searchIn"))}" value="${esc(st.search)}"><button class="ib" id="cqx" style="color:var(--mut)">✕</button></div>` : ""}
    <div id="pin"></div><div id="sban"></div><div class="msgs" id="ms"></div>
    <div id="xpvb" class="xpv" hidden></div><div id="rbar"></div><div class="comp"><button class="ib" id="att">${ICON.clip}</button>
      <div class="box"><button class="ib emo" id="emb">😊</button><button class="ib emo" id="mag" title="${esc(T("improve"))}">✨</button><textarea id="tx" rows="1" placeholder="${esc(T("typeMsg"))}"></textarea></div>
      <button class="ib dct" id="dct" title="${esc(T("dictate"))}">${ICON.dict}</button><button class="send" id="sd">${ICON.mic}</button></div>
    <input type="file" id="fimg" accept="image/*" multiple hidden><input type="file" id="fcam" accept="image/*" capture="environment" hidden><input type="file" id="ffile" multiple hidden>`;
  $("#hdr").onclick = e => { if (e.target.closest("select")) return; nav("info"); };
  $("#ffile").onchange = e => { [...e.target.files].forEach(f => f.type.startsWith("image/") ? sendImage(f, false) : sendFile(f)); e.target.value = ""; };
  bindSwipe($("#ms")); renderReplyBar();
  renderHeaderSub(); renderPin(); renderMsgs(true);
  $("#cb").onclick = () => history.back();
  $("#cm").onclick = chatMenu; $("#ccall") && ($("#ccall").onclick = () => startCall(false)); $("#cvid") && ($("#cvid").onclick = () => startCall(true)); $("#gcall") && ($("#gcall").onclick = startGroupCall);
  const tx = $("#tx"), sd = $("#sd");
  tx.value = st.draft?.[c.id] || "";
  tx.oninput = () => { (st.draft ||= {})[c.id] = tx.value; tx.style.height = "auto"; tx.style.height = Math.min(tx.scrollHeight, 120) + "px";
    sd.innerHTML = tx.value.trim() ? ICON.send : ICON.mic; xPreview(tx.value);
    if (!self && Date.now() - (st.lastTyping || 0) > 2000) { st.lastTyping = Date.now(); B.sendTyping(c.id); } };
  tx.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(pointer:fine)").matches) { e.preventDefault(); doSend(); } };
  sd.onclick = () => { if (DICT.R || DICT.sr) return toggleDictation(); if (tx.value.trim()) return doSend(); if (st.rec) return stopRec(true); startRec(); };
  if (tx.value) { tx.style.height = Math.min(tx.scrollHeight, 120) + "px"; sd.innerHTML = ICON.send; }
  $("#dct").onclick = toggleDictation;
  $("#att").onclick = attachSheet;
  $("#emb").onclick = () => { const ex = $("#emop"); if (ex) return ex.remove();
    const d = document.createElement("div"); d.className = "emop"; d.id = "emop";
    d.innerHTML = EMOJI.map(e => `<button>${e}</button>`).join("");
    $(".comp").before(d);
    d.onclick = e => { const b = e.target.closest("button"); if (!b) return; const t = $("#tx"); const p0 = t.selectionStart ?? t.value.length;
      t.value = t.value.slice(0, p0) + b.textContent + t.value.slice(t.selectionEnd ?? p0); t.selectionStart = t.selectionEnd = p0 + b.textContent.length;
      t.dispatchEvent(new Event("input")); }; };
  $("#fimg").onchange = async e => { const fs = [...e.target.files]; for (const f of fs) await sendImage(f, false); };
  $("#mag").onclick = magicSheet; renderSban();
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
  const o = others(cur)[0]; if (!o) return;
  const tzs = tzLabel(o.timezone);
  if (st.online.has(o.user_id)) { el.innerHTML = `<span class="onl">● ${esc(T("online"))}</span> · ${esc(langName(o.lang))}${tzs ? " · " + esc(tzs) : ""}`; return; }
  const ls0 = o.last_seen; el.textContent = (ls0 ? T("lastSeenAt", { t: (fmtDay(ls0) === T("today") ? "" : fmtDay(ls0) + " ") + fmtTime(ls0) }) + " · " : "") + langName(o.lang) + (tzs ? " · " + tzs : "");
  if (!st.lsFetched?.[o.user_id]) { st.lsFetched = { ...(st.lsFetched || {}), [o.user_id]: 1 }; B.lastSeen(o.user_id).then(v => { if (v) { o.last_seen = v; renderHeaderSub(); } }).catch(() => {}); }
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
  const who = !mine && c.kind === "group" ? `<div class="who">${esc(nameOf(c.members.find(x => x.user_id === m.sender_id)))}</div>` : "";
  let main = msgText(m, c);
  const needLang = self ? (m.src_lang && m.src_lang !== me.lang ? me.lang : (c.self_target_lang || "en")) : me.lang;
  const failed = st.trFail.has(m.id + needLang);
  if (main == null && m.text && !failed) ensureTr(m, c, needLang);
  const pending = failed ? `<button class="retry" data-retry="${m.id}">⚠️ ${esc(T("trFailed"))} · ${esc(T("retry"))}</button><div class="orig" style="border:0">${esc(m.text)}</div>`
    : `<span class="typingdots"><i></i><i></i><i></i></span> <span class="mut">${esc(T("translating"))}</span>`;
  const showOrig = self || (!mine && main !== m.text && (st.showOrig.has(m.id) || chatPref(c.id).mode === "both"));
  let body = "";
  if (m.meta?.deleted) return `<div class="b ${mine ? "me" : "them"} deleted" data-mid="${m.id}" id="m-${m.id}">${who}<div class="main mut">🚫 ${esc(T(mine ? "youDeleted" : "msgDeleted"))}</div><div class="meta">${fmtTime(m.created_at)}</div></div>`;
  if (m.reply_to) { const q = msgs.find(x => x.id === m.reply_to);
    body += `<div class="quote" dir="auto" data-goto="${m.reply_to}"><b>${esc(q ? (q.sender_id === me.id ? T("you") : nameOf(c.members.find(x => x.user_id === q.sender_id))) : "")}</b><div>${esc(q ? quoteText(q) : T("msgGone"))}</div></div>`; }
  if (m.kind === "file") { const f = m.meta || {};
    if (/\.(mp4|webm|mov|m4v|mkv|ogv)$/i.test(f.name || "")) body += `<video class="mvid" controls preload="metadata" playsinline src="${esc(safeUrl(m.media_url))}"></video><button class="retry" data-vsub="${esc(safeUrl(m.media_url))}" data-vname="${esc(f.name || "")}">🎬 ${esc(T("vsubBtn"))}</button>`;
    body += `<a class="filecard" href="${esc(safeUrl(m.media_url))}" target="_blank" rel="noopener" download="${esc(f.name || "file")}"><span class="fi">${fileIcon(f.name)}</span><span class="grow"><b>${f.name ? hl(f.name) : esc(T("file"))}</b><small>${fmtSize(f.size)}</small></span><span>⬇</span></a>`; }
  if (m.kind === "image") body += `<img src="${esc(safeUrl(m.media_url))}" loading="lazy" alt="" data-view="${esc(safeUrl(m.media_url))}">`;
  if (m.kind === "voice") { body += `<div class="vrow"><audio controls preload="metadata" src="${esc(safeUrl(m.media_url))}"></audio><button class="spd" data-spd title="${esc(T("ttsRate"))}">×${prefs.speed || 1}</button></div>`;
    if (!m.text && m.meta?.tx === "pending") body += `<div class="mut" style="margin-top:4px"><span class="typingdots"><i></i><i></i><i></i></span> ${esc(T("transcribing"))}</div>`;
    if (!m.text && m.meta?.tx === "failed" && mine) body += `<button class="retry" data-retx="${m.id}">⚠️ ${esc(T("txFailed"))} · ${esc(T("retry"))}</button>`; }
  if (m.kind === "location") { const { lat, lng } = m.meta || {};
    body += `<a href="https://www.google.com/maps?q=${+lat || 0},${+lng || 0}" target="_blank" rel="noopener">📍 ${esc(T("openMap"))}</a><div class="orig" style="border:0">${(+lat).toFixed(5)}, ${(+lng).toFixed(5)}</div>${liveHtml(m)}`; }
  if (m.kind === "task") { const d = m.meta?.done;
    body += `<div class="task"><div class="box ${d ? "on" : ""}" data-task="${m.id}">${d ? "✓" : ""}</div><div class="main" dir="auto">${main == null ? pending : hl(main)}
      <div class="orig" style="border:0;margin:0">${d ? esc(T("doneBy", { name: d })) : esc(T("notDone"))}</div></div></div>`; }
  else if (isPoll(m)) body += pollHtml(m, main);
  else if (isStk(m)) body += `${stkSvg(m.meta.stk)}<div class="main" dir="auto"><b>${esc(main || m.text)}</b></div>`;
  else if (m.text) body += `<div class="main" dir="auto">${main == null ? pending : hl(main)}</div>`;
  body += altHtml(m, c, main);
  if (showOrig && m.text) body += `<div class="orig" dir="auto">${self ? "" : esc(T("original")) + " · "}${hl(m.text)}</div>`;
  const corr = m.meta?.corr; if (corr && m.text) body += `<div class="corr"><div class="ch">✏️ ${esc(T("correctedBy", { name: corr.by || "" }))}</div><s>${esc(m.text)}</s>${corr.text && corr.text !== m.text ? `<ins>${esc(corr.text)}</ins>` : ""}${corr.note ? `<small>💬 ${esc(corr.note)}</small>` : ""}</div>`;
  if (st.tl[m.id]) body += `<div class="simple" dir="auto">🗣️ ${esc(st.tl[m.id])}</div>`;
  if (st.lk[m.id]) body += `<div class="simple" dir="auto">🔗 <b>${esc(st.lk[m.id].title || "")}</b><div style="white-space:pre-wrap">${esc(st.lk[m.id].summary || T("noText"))}</div></div>`;
  const cv = convLine(main || m.text || ""); if (cv) body += `<div class="conv">💱 ${esc(cv)}</div>`;
  if (mine && !self && prefs.back && m.meta?.back) body += `<div class="backtr">↩ ${esc(T("backTr"))}: ${esc(m.meta.back)}</div>`;
  const ocr = m.meta?.ocr?.[me.lang]; if (ocr) body += `<div class="simple" dir="auto">🔤 ${esc(ocr)}</div>`;
  if (st.simple[m.id]) body += `<div class="simple" dir="auto">💡 ${esc(st.simple[m.id])}</div>`;
  if (st.open === m.id) {
    if (!isPoll(m)) body += `<div class="rxpick">${["👍", "❤️", "😂", "😮", "😢", "🙏"].map(e => `<button data-rx="${e}" data-id="${m.id}">${e}</button>`).join("")}</div>`;
    const a = [["reply", "↩ " + T("reply")], ["fwd", "➡️ " + T("forward")], ["share", "📤 " + T("share")]];
    if (!mine && !self && m.text) a.push(["orig", st.showOrig.has(m.id) ? T("hideOriginal") : T("showOriginal")], ["simple", T("notUnderstood")], ["fix", "🛠️ " + T("wrongTr")], ["corr", "📝 " + T("correct")], ["translit", "🗣️ " + T("pronounce")]);
    if (m.text) a.push(["word", "🔍 " + T("wordLookup")]);
    if (/https?:\/\/\S+/.test(m.text || "")) a.push(["link", "🔗 " + T("linkSum")]);
    if (main || m.text) a.push(["listen", "🔊 " + T("listen")]);
    if (m.kind === "image" && !ocr) a.push(["ocr", T("trImage")]);
    if (m.text) a.push(["star", "⭐ " + T("star")]);
    if (!self) a.push(["pin", "📌 " + (c.pinned_message_id === m.id ? T("unpin") : T("pin"))]);
    if (mine && m.text && (m.kind === "text" || m.kind === "task") && !m.meta?.call && !isPoll(m) && !isStk(m)) a.push(["edit", "✏️ " + T("editMsg")]);
    if (mine && !m.meta?.call) a.push(["unsend", "🗑️ " + T("deleteAll")]);
    a.push(["copy", T("copy")]);
    const PI = { reply: "↩️", copy: "📋", listen: "🔊", orig: "🌐", fwd: "➡️", share: "📤" }, prim = [];
    for (const k of ["reply", "copy", "listen", mine || self ? "fwd" : "orig"]) { const i = a.findIndex(x => x[0] === k); if (i >= 0) prim.push(a.splice(i, 1)[0]); }
    const clean = l => l.replace(/^\S+\s/u, x => /\p{Extended_Pictographic}|[↩➡]/u.test(x) ? "" : x);
    body += `<div class="pacts">${prim.map(([k, l]) => `<button data-act="${k}" data-id="${m.id}"><span>${PI[k] || "•"}</span>${esc(clean(l))}</button>`).join("")}
      ${a.length ? `<button data-act="more" data-id="${m.id}" class="${st.more === m.id ? "on" : ""}"><span>⋯</span>${esc(T("more"))}</button>` : ""}</div>`;
    if (st.more === m.id && a.length) body += `<div class="acts">${a.map(([k, l]) => `<button data-act="${k}" data-id="${m.id}">${esc(l)}</button>`).join("")}</div>`;
  }
  const rx = Object.entries(m.reactions || {}); if (rx.length && !isPoll(m)) { const cnt = {}; rx.forEach(([, e]) => rxList(e).forEach(x => cnt[x] = (cnt[x] || 0) + 1)); const myRx = rxList((m.reactions || {})[me.id]);
    body += `<div class="rxs">${Object.entries(cnt).map(([e, n]) => `<span class="${myRx.includes(e) ? "mine" : ""}" data-rx="${esc(e)}" data-id="${m.id}">${esc(e)}${n > 1 ? " " + n : ""}</span>`).join("")}</div>`; }
  const ticks = mine && !self ? `<span class="ticks ${isRead(m) ? "read" : ""}">${isRead(m) ? "✓✓" : "✓"}</span>` : "";
  return `<div class="b ${mine ? "me" : "them"} ${st.highlight === m.id ? "hl" : ""}" data-mid="${m.id}" id="m-${m.id}">${who}${body}<div class="meta">${!mine && !self && m.text && m.src_lang && m.src_lang !== me.lang && main && main !== m.text ? `<button class="trtag" data-act="orig" data-id="${m.id}" title="${esc(T("showOriginal"))}">🌐 ${esc(T("fromLang", { lang: langName(m.src_lang) }))}</button>` : ""}${(main || m.text) ? `<button class="cpy" data-act="copy" data-id="${m.id}" title="${esc(T("copy"))}" aria-label="${esc(T("copy"))}">📋</button>` : ""}${m.meta?.sched ? "⏰ " : ""}${m.meta?.edited ? `<span class="edtag">${esc(T("edited"))}</span> ` : ""}${fmtTime(m.created_at)} ${ticks}</div></div>`;
}
function hl(s) { s = String(s ?? ""); if (!st.search) return esc(s); const q = st.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return s.split(new RegExp(`(${q})`, "gi")).map((x, i) => i % 2 ? `<span class="hl-txt">${esc(x)}</span>` : esc(x)).join(""); }
function renderMsgs(toBottom) {
  const box = $("#ms"); if (!box) return; const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
  let list = msgs; if (st.search) { const q = st.search.toLowerCase(); list = msgs.filter(m => ((m.text || "") + " " + (m.meta?.name || "") + " " + Object.values(m.translations || {}).join(" ")).toLowerCase().includes(q)); }
  if (!list.length && !st.search && cur) { const self = cur.kind === "self"; const ex = (T(self ? "selfExamples" : "chatExamples") || "").split("|").filter(Boolean);
    box.innerHTML = `<div class="emptychat"><div class="eico">${self ? "文" : "👋"}</div><h3>${esc(T(self ? "selfEmptyTitle" : "chatEmptyTitle"))}</h3><p>${esc(T(self ? "selfEmptySub" : "chatEmptySub"))}</p>
      <div class="exchips">${ex.map(x => `<button data-ex="${esc(x)}">${esc(x)}</button>`).join("")}</div></div>`;
    box.querySelectorAll("[data-ex]").forEach(b => b.onclick = ev => { ev.stopPropagation(); const t = $("#tx"); if (t) { t.value = b.dataset.ex; t.dispatchEvent(new Event("input")); t.focus(); } }); return; }
  const older = st.more500 ? `<div style="text-align:center;padding:8px"><button class="pill dark" data-older>⬆ ${esc(T("olderMsgs"))}</button></div>` : "";
  let lastDay = ""; box.innerHTML = older + list.map(m => { const d = new Date(m.created_at).toDateString(); let sep = "";
    if (d !== lastDay) { lastDay = d; const lab = fmtDay(m.created_at); if (lab) sep = `<div class="day">${esc(lab)}</div>`; } return sep + bubble(m); }).join("");
  const lm = list[list.length - 1]; if (!st.search && prefs.smartReplies !== false && lm && cur && lm.sender_id !== me.id && cur.kind !== "self" && lm.kind === "text" && !lm.meta?.call) showReplies(lm, box);
  if (st.highlight) { const he = $("#m-" + st.highlight); he?.scrollIntoView({ block: "center" }); he?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.05)" }, { transform: "scale(1)" }], { duration: 500 }); setTimeout(() => { st.highlight = null; }, 2500); }
  else if (toBottom || atBottom) box.scrollTop = box.scrollHeight;
}
async function loadOlder(b) {
  const c = cur, box = $("#ms"); if (!msgs.length || b.disabled) return; b.disabled = true;
  try { const l = await B.listMessages(c.id, msgs[0].created_at); if (cur !== c) return; st.more500 = l.length >= PAGE; const old = l.filter(m => (!c.my_cleared || m.created_at > c.my_cleared) && !msgs.some(x => x.id === m.id)); if (old.length < l.length) st.more500 = false;
    const from = box.scrollHeight - box.scrollTop; msgs = [...old, ...msgs]; renderMsgs(); box.scrollTop = box.scrollHeight - from; } catch (e) { console.error(e); b.disabled = false; toast(T("netErr")); }
}
async function msgClick(e) { if (xClick(e)) return;
  const ob = e.target.closest("[data-older]"); if (ob) return loadOlder(ob);
  const spd = e.target.closest("[data-spd]"); if (spd) { const R = [1, 1.5, 2, .75]; prefs.speed = R[(R.indexOf(prefs.speed || 1) + 1) % 4]; savePrefs(); document.querySelectorAll("[data-spd]").forEach(x => x.textContent = "×" + prefs.speed); document.querySelectorAll("#ms audio,.info audio").forEach(a => a.playbackRate = prefs.speed); return; }
  const rxe = e.target.closest("[data-rx]"); if (rxe) { const m = msgs.find(x => x.id === rxe.dataset.id); const em = rxe.dataset.rx;
    const r = { ...(m.reactions || {}) }; let l = rxList(r[me.id]); l = l.includes(em) ? l.filter(x => x !== em) : [...l, em].slice(-6); const nv = l.join(",");
    if (nv) r[me.id] = nv; else delete r[me.id]; m.reactions = r; st.open = null; renderMsgs();
    try { m.reactions = await B.react(m.id, nv) || r; } catch (x) { console.error(x); } return; }
  const gq = e.target.closest(".quote[data-goto]"); if (gq) { st.highlight = gq.dataset.goto; renderMsgs(); return; }
  const rt = e.target.closest("[data-retry]"); if (rt) { const m = msgs.find(x => x.id === rt.dataset.retry);
    const self = cur.kind === "self"; const lang = self ? (m.src_lang && m.src_lang !== me.lang ? me.lang : (cur.self_target_lang || "en")) : me.lang;
    st.trFail.delete(m.id + lang); renderMsgs(); return; }
  const rx = e.target.closest("[data-retx]"); if (rx) { const m = msgs.find(x => x.id === rx.dataset.retx); m.meta = { ...(m.meta || {}), tx: "pending" }; renderMsgs(); transcribe(m, cur); return; }
  const iv = e.target.closest("[data-view]"); if (iv) return openViewer(iv.dataset.view);
  const tb = e.target.closest("[data-task]"); if (tb) { const m = msgs.find(x => x.id === tb.dataset.task);
    const meta = { ...(m.meta || {}), done: m.meta?.done ? null : me.name }; m.meta = meta; renderMsgs(); await B.updateMessage(m.id, { meta }); return; }
  const act = e.target.closest("[data-act]");
  if (act?.dataset.act === "more") { st.more = st.more === act.dataset.id ? null : act.dataset.id; renderMsgs(); return; }
  if (act) { const m = msgs.find(x => x.id === act.dataset.id); const k = act.dataset.act; const txt = msgText(m, cur) ?? m.text;
    if (k === "orig") { st.showOrig.has(m.id) ? st.showOrig.delete(m.id) : st.showOrig.add(m.id); renderMsgs(); }
    if (k === "listen") { const self = cur.kind === "self"; const mine = m.sender_id === me.id;
      const lang = self ? (m.src_lang && m.src_lang !== me.lang ? me.lang : cur.self_target_lang) : mine ? (m.src_lang || me.lang) : me.lang; sayIt(mine && !self ? m.text : txt, lang); }
    if (k === "simple") { act.innerHTML = `<span class="spin"></span>`;
      try { const r = await B.ai("rephrase", { text: m.text, src_lang: m.src_lang, lang: me.lang, context: cur.context, history: historyFor(cur) }); st.simple[m.id] = r.text; } catch { toast(T("error")); } renderMsgs(); }
    if (k === "ocr") { act.innerHTML = `<span class="spin"></span>`; await ocrMessage(m); }
    if (k === "star") { const ph = ls.get("phrases", []); const self = cur.kind === "self";
      const tl = self ? (cur.self_target_lang) : (m.sender_id === me.id ? targetLangs(cur)[0] : me.lang);
      ph.unshift({ id: rid(), a: m.text, al: m.src_lang || me.lang, b: m.sender_id === me.id && !self ? (m.translations?.[tl] || "") : txt, bl: m.sender_id === me.id && !self ? tl : (self ? tl : me.lang) });
      ls.set("phrases", ph.slice(0, 300)); toast(T("starred")); }
    if (k === "pin") pinMsg(cur.pinned_message_id === m.id ? null : m.id);
    if (k === "copy") { let t = txt || m.text || "";
      if (m.sender_id === me.id && cur.kind !== "self") { const tl = targetLangs(cur)[0]; t = (tl && m.translations?.[tl]) || t; }
      await copyText(t); toast(T("copied")); }
    if (k === "reply") { setReply(m); }
    if (k === "unsend") { st.open = null; st.more = null;
      sheet(`<h2>${esc(T("deleteAllQ"))}</h2><p class="mut" style="margin:0 0 14px">${esc(T("deleteAllSub"))}</p><button class="btn" id="dla" style="background:#dc2626;color:#fff">🗑️ ${esc(T("deleteAll"))}</button><button class="btn alt" id="dlx">${esc(T("cancel"))}</button>`, o => {
        $("#dlx", o).onclick = closeSheet;
        $("#dla", o).onclick = async () => { closeSheet(); const old = { ...m }; m.meta = { ...(m.meta || {}), deleted: true }; m.text = ""; m.translations = {}; renderMsgs();
          try { await B.updateMessage(m.id, { text: "", translations: {}, media_url: null, meta: { ...(old.meta || {}), deleted: true } }); if (old.media_url) B.removeMedia?.(old.media_url); if (cur.pinned_message_id === m.id) pinMsg(null); }
          catch (x) { console.error(x); Object.assign(m, old); renderMsgs(); toast(T("error")); } }; }); return; }
    if (k === "edit") { st.open = null; st.more = null; renderMsgs(); editSheet(m); return; }
    if (k === "fix") fixSheet(m, txt);
    if (k === "corr") corrSheet(m);
    if (k === "word") wordSheet(m, txt);
    if (k === "translit") { act.innerHTML = `<span class="spin"></span>`;
      try { const r = await B.ai("translit", { text: m.text, lang: me.lang }); st.tl[m.id] = r.text; } catch { toast(T("error")); } renderMsgs(); }
    if (k === "link") { act.innerHTML = `<span class="spin"></span>`; const url = (m.text.match(/https?:\/\/\S+/) || [])[0];
      try { const r = await B.ai("link", { url, lang: me.lang }); st.lk[m.id] = r; } catch { toast(T("error")); } renderMsgs(); }
    if (k === "fwd") forwardSheet(m);
    if (k === "share") shareMsg(m, txt);
    return; }
  if (e.target.closest("audio,a,img")) return;
  const b = e.target.closest("[data-mid]"); if (b) { st.open = st.open === b.dataset.mid ? null : b.dataset.mid; renderMsgs(); }
}
/* צפייה בתמונה על כל המסך עם הגדלה */
function openViewer(src) {
  const o = document.createElement("div"); o.className = "viewer";
  o.innerHTML = `<div class="vbar"><a class="vbtn" href="${esc(safeUrl(src))}" download target="_blank" rel="noopener">⬇</a><button class="vbtn" data-x="1">✕</button></div><img src="${esc(src)}" alt="">`;
  $("#app").appendChild(o); const img = o.querySelector("img");
  let sc = 1, tx = 0, ty = 0, pts = new Map(), d0 = 0, s0 = 1, last = null, lastTap = 0;
  const apply = () => { img.style.transform = `translate(${tx}px,${ty}px) scale(${sc})`; };
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  img.addEventListener("pointerdown", e => { img.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { d0 = dist(); s0 = sc; } last = { x: e.clientX, y: e.clientY };
    const now = Date.now(); if (pts.size === 1 && now - lastTap < 300) { sc = sc > 1 ? 1 : 2.5; if (sc === 1) { tx = ty = 0; } apply(); } lastTap = now; });
  img.addEventListener("pointermove", e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { sc = Math.min(6, Math.max(1, s0 * dist() / d0)); apply(); }
    else if (sc > 1 && last) { tx += e.clientX - last.x; ty += e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; apply(); } });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) last = null; if (sc <= 1) { tx = ty = 0; apply(); } };
  img.addEventListener("pointerup", up); img.addEventListener("pointercancel", up);
  img.addEventListener("wheel", e => { e.preventDefault(); sc = Math.min(6, Math.max(1, sc * (e.deltaY < 0 ? 1.15 : 0.87))); if (sc === 1) tx = ty = 0; apply(); }, { passive: false });
  o.addEventListener("click", e => { if (e.target.closest("[data-x]") || e.target === o) o.remove(); });
}
async function pinMsg(id) { cur.pinned_message_id = id; renderPin(); renderMsgs(); await B.updateChat(cur.id, { pinned_message_id: id }); }
async function ocrMessage(m) {
  try { const blob = await (await fetch(m.media_url)).blob(); const r = await B.ai("ocr", { mime: blob.type || "image/jpeg", data: await blobB64(blob), target: me.lang, lang: me.lang });
    const src = String(r.original || (r.items || []).map(i => i.o).filter(Boolean).join("\n") || r.translation || ""); if (needsTr(src, r.translation, me.lang)) { const x = await aiTranslate({ text: src, src_hint: "", targets: [me.lang] }).catch(() => null); if (x?.translations?.[me.lang]) r.translation = x.translations[me.lang]; }
    const meta = { ...(m.meta || {}), ocr: { ...(m.meta?.ocr || {}), [me.lang]: r.translation || T("noText") } }; m.meta = meta; renderMsgs(); await B.updateMessage(m.id, { meta });
  } catch (e) { console.error(e); toast(T("error")); renderMsgs(); }
}
function chatMenu() {
  sheet(`<div class="menu">
    <button data-k="sum"><span class="e">📝</span>${esc(T("summary"))}</button>
    <button data-k="mm"><span class="e">🧠</span>${esc(T("mindmap"))}</button>
    <button data-k="find"><span class="e">🔍</span>${esc(T("searchIn"))}</button>
    ${cur.kind !== "self" ? `<button data-k="set"><span class="e">⚙️</span>${esc(T("chatSettings"))}</button>` : ""}
    <button data-k="f2f"><span class="e">🗣️</span>${esc(T("faceToFace"))}</button>
    ${cur.kind !== "self" ? `<button data-k="trd"><span class="e">🌐</span>${esc(T("trDisplay"))}</button>` : ""}
    ${xMenuHtml()}<button data-k="exp"><span class="e">📤</span>${esc(T("exportChat"))}</button></div>`, o => o.onclick = e => {
    const b = e.target.closest("[data-k]"); if (!b) return; closeSheet(); const k = b.dataset.k; if (k === "trd") trDisplaySheet(); if (k === "exp") exportChat(); if (k === "xal") langMore(); if (k === "xlog") callLogSheet(cur.id);
    if (k === "sum") showSummary(); if (k === "mm") showMindmap(); if (k === "find") { st.searchOpen = true; renderChat(); } if (k === "set") chatSettings(); if (k === "f2f") nav("f2f"); });
}
async function showSummary() {
  sheet(`<h2>${esc(T("summaryTitle"))}</h2><div id="sm"><span class="spin"></span></div>`);
  try { const r = await B.ai("summary", { history: historyFor(cur, 120), lang: me.lang }); $("#sm") && ($("#sm").innerHTML = `<div style="white-space:pre-wrap;line-height:1.6">${esc(r.text)}</div>`); }
  catch { $("#sm") && ($("#sm").textContent = T("error")); }
}
function chatSettings() {
  const g = [...(cur.glossary || [])];
  const draw = () => g.map((x, i) => `<div style="display:flex;gap:6px;align-items:center;margin:4px 0"><span class="grow">${esc(x.term)} → ${esc(x.as || x.term)}</span><button data-del="${i}">✕</button></div>`).join("");
  const o1 = cur.kind === "direct" ? others(cur)[0] : null;
  sheet(`<h2>${esc(T("chatSettings"))}</h2>${o1 ? `<div class="f"><label>${esc(T("contactName"))}</label><input class="in" id="cn" value="${esc(nameOf(o1))}"></div>` : ""}<div class="f"><label>${esc(T("ctxTitle"))}</label><textarea class="in" id="cx">${esc(cur.context || "")}</textarea><div class="chips" id="dch">${domainChips()}</div></div>
    <h3 style="margin:14px 0 2px">${esc(T("glossary"))}</h3><p class="s">${esc(T("glossarySub"))}</p><div id="gl">${draw()}</div>
    <div style="display:flex;gap:6px"><input class="in" id="gt" placeholder="${esc(T("term"))}"><input class="in" id="ga" placeholder="${esc(T("always"))}"><button class="btn" style="width:auto;margin:0" id="gadd">${esc(T("add"))}</button></div>
    <button class="btn" id="gs">${esc(T("save"))}</button>`, () => {
    bindDomainChips();
    $("#gadd").onclick = () => { const t = $("#gt").value.trim(); if (!t) return need("#gt", T("term")); g.push({ term: t, as: $("#ga").value.trim() || t }); $("#gt").value = $("#ga").value = ""; $("#gl").innerHTML = draw(); };
    $("#gl").onclick = e => { const d = e.target.closest("[data-del]"); if (d) { g.splice(+d.dataset.del, 1); $("#gl").innerHTML = draw(); } };
    $("#gs").onclick = async () => { const lt = $("#gt").value.trim(); if (lt) g.push({ term: lt, as: $("#ga").value.trim() || lt }); const cxv = $("#cx").value.trim(), cnv = o1 ? $("#cn").value.trim() : "";
      if (o1 && cnv) { try { await B.saveContact({ phone: o1.phone || ("id:" + o1.user_id), name: cnv, user_id: o1.user_id });
        contacts = await B.listContacts().catch(() => contacts); rerender(); } catch (e) { console.error(e); } }
      cur.context = cxv; cur.glossary = g; await B.updateChat(cur.id, { context: cur.context, glossary: g }); closeSheet(); toast(T("save") + " ✓"); };
  });
}
function attachSheet() {
  sheet(`<div class="menu">
    <button data-k="file"><span class="e">📁</span>${esc(T("fileFromFolders"))}</button>
    <button data-k="img"><span class="e">🖼️</span>${esc(T("photo"))}</button>
    <button data-k="cam"><span class="e">🔤</span>${esc(T("photoTr"))}</button>
    <button data-k="dict"><span class="e">🎙️</span>${esc(T("dictate"))}</button>
    ${cur.kind !== "self" ? `<button data-k="sched"><span class="e">⏰</span>${esc(T("schedule"))}</button>` : ""}
    <button data-k="loc"><span class="e">📍</span>${esc(T("location"))}</button>
    ${cur.kind !== "self" ? `<button data-k="task"><span class="e">✅</span>${esc(T("task"))}</button>` : ""}${xAttachHtml()}</div>`, o => o.onclick = e => {
    const b = e.target.closest("[data-k]"); if (!b) return; closeSheet(); const k = b.dataset.k;
    if (k === "file") $("#ffile").click(); if (k === "img") $("#fimg").click(); if (k === "cam") $("#fcam").click(); if (k === "loc") sendLocation(); if (k === "task") taskSheet(); if (k === "dict") startDictation(); if (k === "sched") schedSheet(); xAttach[k]?.(); });
}
function taskSheet() {
  sheet(`<h2>✅ ${esc(T("task"))}</h2><textarea class="in" id="tk" placeholder="${esc(T("taskPh"))}"></textarea><button class="btn" id="tks">${esc(T("send"))}</button>`, () => {
    $("#tk").focus(); $("#tks").onclick = () => { const v = $("#tk").value.trim(); if (!v) return need("#tk", T("writeFirst")); closeSheet(); doSend(v, "task"); }; });
}

/* ---------- עריכת הודעה ששלחתי ---------- */
function editSheet(m) { const c = cur;
  sheet(`<h2>✏️ ${esc(T("editMsg"))}</h2><textarea class="in" id="edt" rows="4" style="width:100%;resize:vertical">${esc(m.text)}</textarea>
    <button class="btn grad" id="eds">${esc(T("saveEdit"))}</button><button class="btn alt" id="edx">${esc(T("cancel"))}</button>`, o => {
    const ta = $("#edt", o); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); $("#edx", o).onclick = closeSheet;
    $("#eds", o).onclick = async () => { const text = ta.value.trim(); if (!text || text === m.text) return closeSheet(); const b = $("#eds", o); b.disabled = true; b.innerHTML = `<span class="spin"></span>`;
      try { const r = await translateOut(text, c); const meta = { ...(m.meta || {}), edited: true, back: r.back || null };
        const patch = { text, src_lang: r.src_lang || m.src_lang || me.lang, translations: r.translations || {}, meta };
        await B.updateMessage(m.id, patch); Object.assign(m, patch); closeSheet(); renderMsgs(); toast(T("editSaved")); }
      catch (x) { console.error(x); b.disabled = false; b.textContent = T("saveEdit"); toast(T("error")); } }; }); }

/* ---------- שליחה ---------- */
async function translateOut(text, c) {
  const targets = c.kind === "self" ? [...new Set([...targetLangs(c), me.lang])] : targetLangs(c);
  if (!targets.length || (c.kind !== "self" && targets.every(l => l === me.lang))) return { src_lang: me.lang, translations: {} };
  return await aiTranslate({ text, src_hint: me.lang, targets, context: c.context, glossary: c.glossary, history: historyFor(c),
    back_lang: c.kind !== "self" && prefs.back ? me.lang : null, back_target: targets[0], check_culture: c.kind !== "self" && prefs.culture });
}
async function doSend(text, kind = "text") {
  $("#emop")?.remove();
  const tx = $("#tx"); text = text ?? tx.value.trim(); if (!text || st.busy) return;
  if (me.blocked) return toast(T("blockedMsg"));
  const c = cur; st.busy = true; const sd = $("#sd"); if (kind === "text") { sd.innerHTML = `<span class="morph"></span>`; tx.value = ""; tx.style.height = "auto"; delete (st.draft ||= {})[c.id]; }
  const putBack = () => { if (kind !== "text") return; const t = cur === c && $("#tx"); if (t && !t.value.trim()) { t.value = text; t.dispatchEvent(new Event("input")); } else if (!t) (st.draft ||= {})[c.id] = text; };
  let r = { src_lang: me.lang, translations: {} };
  if ($("#xpvb")) $("#xpvb").hidden = true;
  try { r = await (xCached(text, c) || translateOut(text, c)); } catch (e) { console.error(e); }
  if (r.warning) {
    st.busy = false; sd.innerHTML = ICON.send;
    sheet(`<h2>⚠️ ${esc(T("warnTitle"))}</h2><div class="warnbox">${esc(r.warning)}</div>
      <button class="btn" id="wsend">${esc(T("sendAnyway"))}</button><button class="btn alt" id="wedit">${esc(T("edit"))}</button>`, () => {
      $("#wedit").onclick = () => { closeSheet(); $("#tx")?.focus(); };
      $("#wsend").onclick = () => { closeSheet(); const t = $("#tx"); if (kind === "text" && t && t.value.trim() === text) { t.value = ""; t.dispatchEvent(new Event("input")); } commit(); };
    }); putBack();
    return;
  }
  await commit();
  async function commit() {
    try { const m = await sendMsg({ chat_id: c.id, kind, text, src_lang: r.src_lang || me.lang, translations: r.translations || {}, meta: r.back ? { back: r.back } : {} });
      addMsg(m); } catch (e) { console.error(e); toast(T("error")); putBack(); }
    st.busy = false; const s = $("#sd"); if (s) s.innerHTML = $("#tx")?.value.trim() ? ICON.send : ICON.mic;
  }
}
async function sendMsg(row) { if (st.reply && cur && row.chat_id === cur.id) { row.reply_to = st.reply.id; st.reply = null; renderReplyBar(); } return B.sendMessage(row); }
function addMsg(m) { if (!cur || m.chat_id !== cur.id) return; const i = msgs.findIndex(x => x.id === m.id); if (i >= 0) { msgs[i] = m; renderMsgs(); } else { msgs.push(m); renderMsgs(true); } }
async function sendImage(file, translate) {
  if (!file || !cur) return; const c = cur; toast(T("loading"));
  try { const img = await shrinkImage(file); const url = await B.upload(img, "jpg");
    const m = await sendMsg({ chat_id: c.id, kind: "image", text: "", media_url: url, meta: {} }); addMsg(m);
    if (translate) await ocrMessage(msgs.find(x => x.id === m.id) || m);
  } catch (e) { console.error(e); toast(T("error")); }
  for (const i of [$("#fimg"), $("#fcam")]) if (i) i.value = "";
}
function shrinkImage(file, max = 1600) {
  return new Promise(res => { const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height));
    const cv = document.createElement("canvas"); cv.width = im.width * s; cv.height = im.height * s; cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    cv.toBlob(b => res(b), "image/jpeg", .82); }; im.onerror = () => res(file); im.src = URL.createObjectURL(file); });
}
function sendLocation() {
  if (!navigator.geolocation) return toast(T("error"));
  const c = cur; navigator.geolocation.getCurrentPosition(async p => {
    const m = await sendMsg({ chat_id: c.id, kind: "location", text: "", meta: { lat: p.coords.latitude, lng: p.coords.longitude } }); addMsg(m);
  }, () => toast(T("error")), { enableHighAccuracy: true, timeout: 15000 });
}
/* הגברה אוטומטית של המיקרופון: דיבור חלש או רחוק עולה לעוצמה רגילה, ודיבור חזק לא נצרם */
function boostMic(raw, ac) {
  const own = !ac; ac ||= newAc(); if (!ac || !raw.getAudioTracks().length) return null;
  try {
    const src = ac.createMediaStreamSource(new MediaStream(raw.getAudioTracks())), hp = ac.createBiquadFilter(), g = ac.createGain(), lim = ac.createDynamicsCompressor(), out = ac.createMediaStreamDestination(), an = ac.createAnalyser();
    hp.type = "highpass"; hp.frequency.value = 80; g.gain.value = 3; an.fftSize = 2048;
    lim.threshold.value = -8; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .15;
    src.connect(hp); hp.connect(an); hp.connect(g); g.connect(lim); lim.connect(out);
    const buf = new Float32Array(an.fftSize); let noise = .001, gain = 3; const o = { stream: out.stream, level: 0 };
    const iv = setInterval(() => { an.getFloatTimeDomainData(buf); let e = 0; for (const x of buf) e += x * x; const rms = Math.sqrt(e / buf.length); o.level = Math.min(1, rms * gain * 5);
      if (rms < noise * 2.5 || rms < .0012) { if (rms > 1e-6) noise = Math.max(.0003, Math.min(.02, noise * .95 + rms * .05)); return; }
      noise = Math.min(.02, noise * 1.01); const want = Math.max(1, Math.min(7, .11 / rms)); gain += (want - gain) * (want < gain ? .5 : .25); g.gain.setTargetAtTime(gain, ac.currentTime, .04); }, 80);
    o.stop = () => { clearInterval(iv); try { src.disconnect(); lim.disconnect(); } catch {} out.stream.getTracks().forEach(t => t.stop()); if (own) ac.close?.().catch?.(() => {}); };
    return o;
  } catch (e) { console.error(e); if (own) ac.close?.().catch?.(() => {}); return null; }
}
// לפני תמלול: מביאים כל קטע לעוצמה מלאה, כדי שגם לחישה תובן
function levelPcm(pcm) { const a = []; const st0 = Math.max(1, Math.floor(pcm.length / 8000)); for (let i = 0; i < pcm.length; i += st0) a.push(Math.abs(pcm[i])); a.sort((x, y) => x - y);
  const top = a[Math.floor(a.length * .99)] || 0; if (top < .0015) return pcm; const g = Math.min(15, .7 / top); if (g <= 1.05) return pcm; return pcm.map(x => Math.max(-1, Math.min(1, x * g))); }
/* הקלטה קולית */
let mediaStream = null;
async function getRecorder() {
  const ac = newAc(); let raw; try { raw = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch (e) { ac?.close?.(); throw e; }
  if (ac && ac.state !== "running") await Promise.race([ac.resume().catch(() => {}), sleep(400)]);
  const bm = ac?.state === "running" ? boostMic(raw, ac) : null; const s = { getTracks: () => [...raw.getTracks(), { stop() { bm?.stop(); if (ac && ac.state !== "closed") ac.close().catch(() => {}); } }] };
  const mime = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";
  const r = new MediaRecorder(bm ? bm.stream : raw, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 48000 }); const chunks = []; r.ondataavailable = e => chunks.push(e.data);
  return { r, s, chunks, level: () => bm?.level || 0, mime: (mime || "audio/webm").split(";")[0] };
}
async function startRec() {
  try { st.rec = await getRecorder(); st.rec.t0 = Date.now(); st.rec.r.start(250);
    $("#sd")?.classList.add("rec"); $("#sd").innerHTML = ICON.send;
    const d = document.createElement("div"); d.className = "recbar"; d.id = "recbar";
    d.innerHTML = `<button class="reccancel" id="rcx">✕ ${esc(T("cancel"))}</button><span class="recdot"></span><b id="rct">0:00</b><span class="reclv"><i id="rlv"></i></span><span class="mut">${esc(T("recording"))}</span>`;
    $(".comp").appendChild(d); $("#rcx").onclick = () => stopRec(false);
    st.recT = setInterval(() => { const lv = $("#rlv"); if (lv) lv.style.width = Math.round((st.rec?.level() || 0) * 100) + "%"; const t = Math.floor((Date.now() - st.rec?.t0) / 1000) || 0; const el = $("#rct"); if (el) el.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; }, 120);
  } catch (e) { console.error(e); st.rec = null; toast(T("micError")); }
}
// תמלול שנעול על שפה אחת. אם חזר טקסט בשפה אחרת מנסים שוב, ואם חסר תרגום משלימים אותו מהטקסט
async function hear(body, lang, force = true) {
  const targets = (body.targets || []).filter(Boolean), lock = { ...body, targets, src_hint: lang, lang, force_lang: lang, context: onlyLang(lang) + " If there is no clear speech, return an empty transcript and do not guess." + (body.context ? " Topic: " + body.context : "") };
  let r = null, err = null; for (let n = 0; n < 2; n++) { try { r = await B.ai("voice", n || force ? lock : body); err = null; const t = (r?.transcript || "").trim(); if (!t) break; if (!wrongLang(t, force || n ? null : r.src_lang, lang)) break; r = { ...r, transcript: "" }; } catch (e) { err = e; if (!n) await sleep(1000); } }
  if (err) throw err; const o = (r?.transcript || "").trim(); if (!o) return { transcript: "", translations: {}, src_lang: lang };
  const src = lang, trs = { ...(r.translations || {}) }, miss = targets.filter(l => l !== src && (!trs[l] || !inScript(trs[l], l)));
  if (miss.length) { try { Object.assign(trs, (await aiTranslate({ text: o, src_hint: src, targets: miss, context: body.context, glossary: body.glossary, history: body.history }))?.translations || {}); } catch (e) { console.error(e); } }
  if (targets.includes(src)) trs[src] = o; return { ...r, transcript: o, src_lang: src, translations: trs };
}
// ממיר את ההקלטה ל-WAV (פורמט שהבינה המלאכותית תמיד מבינה)
async function toWav(blob) {
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  const buf = await ac.decodeAudioData(await blob.arrayBuffer()); ac.close?.();
  const rate = 16000, len = Math.ceil(buf.duration * rate);
  const off = new OfflineAudioContext(1, len, rate); const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
  const pcm = levelPcm((await off.startRendering()).getChannelData(0));
  const dv = new DataView(new ArrayBuffer(44 + pcm.length * 2)); const w = (o, str) => [...str].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); dv.setUint32(4, 36 + pcm.length * 2, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true);
  return new Blob([dv], { type: "audio/wav" });
}
async function audioForAi(blob) { if (blob.type === "audio/wav") return { mime: "audio/wav", data: await blobB64(blob) }; try { return { mime: "audio/wav", data: await blobB64(await toWav(blob)) }; } catch (e) { console.error(e); return { mime: blob.type.split(";")[0] || "audio/webm", data: await blobB64(blob) }; } }
async function stopRec(send) {
  const R = st.rec; st.rec = null; clearInterval(st.recT); $("#sd")?.classList.remove("rec"); $("#recbar")?.remove(); if (!R) return;
  await new Promise(res => { R.r.onstop = res; R.r.stop(); }); R.s.getTracks().forEach(t => t.stop());
  const s0 = $("#sd"); if (s0) s0.innerHTML = ICON.mic;
  if (!send) return;
  if (Date.now() - R.t0 < 700) return toast(T("tooShort"));
  const blob = new Blob(R.chunks, { type: R.mime }); const c = cur;
  try {
    const url = await B.upload(blob, R.mime.includes("mp4") ? "m4a" : R.mime.includes("ogg") ? "ogg" : "webm");
    const m = await sendMsg({ chat_id: c.id, kind: "voice", text: "", src_lang: me.lang, translations: {}, media_url: url, meta: { tx: "pending" } });
    st.blobs[m.id] = blob; addMsg(m); transcribe(m, c);
  } catch (e) { console.error(e); toast(T("error")); }
}
// תמלול ותרגום של הודעה קולית (אחרי שכבר נשלחה)
async function transcribe(m, c) {
  try {
    const blob = st.blobs[m.id] || await (await fetch(m.media_url)).blob();
    const a = await audioForAi(blob);
    const targets = c.kind === "self" ? [...new Set([...targetLangs(c), me.lang])] : targetLangs(c);
    const body = { ...a, targets, src_hint: me.lang, context: c.context, glossary: c.glossary, history: historyFor(c),
      back_lang: c.kind !== "self" && prefs.back ? me.lang : null, back_target: targets[0] };
    const r = c.kind === "self" ? await B.ai("voice", body) : await hear(body, me.lang, false);
    if (!r.transcript) throw new Error("empty");
    const patch = { text: r.transcript, src_lang: r.src_lang || me.lang, translations: r.translations || {}, meta: { ...(m.meta || {}), tx: "done", back: r.back } };
    Object.assign(m, patch); renderMsgs(); await B.updateMessage(m.id, patch);
  } catch (e) { console.error(e); m.meta = { ...(m.meta || {}), tx: "failed" }; renderMsgs(); B.updateMessage(m.id, { meta: m.meta }).catch(() => {}); }
}


const EMOJI = "😀 😂 🤣 😊 😍 🥰 😘 😉 😎 🤩 🥳 😇 🙂 🤗 🤔 😐 🙄 😴 😢 😭 😡 😱 😮 🤯 😅 😬 🙏 👍 👎 👏 🙌 💪 👌 ✌️ 🤝 👋 ❤️ 🧡 💛 💚 💙 💜 🔥 ⭐ ✨ 🎉 🎂 🎁 ✅ ❌ ⚠️ ❓ ❗ 💯 👀 💡 📞 📷 🏠 🚗 ⏰ 📅 💰 🍕 ☕ 🌙 ☀️ 🌧️".split(" ");
/* ---------- תשובה, העברה, שיתוף, קבצים ---------- */
const quoteText = q => q.meta?.deleted ? "🚫 " + T("msgDeleted") : q.kind === "image" ? "📷 " + T("photo") : q.kind === "voice" && !q.text ? "🎤 " + T("voice") : q.kind === "file" ? "📄 " + (q.meta?.name || T("file")) : q.kind === "location" ? "📍 " + T("location") : (msgText(q, cur) ?? q.text ?? "");
const fileIcon = n => { const e = String(n || "").split(".").pop().toLowerCase(); return { pdf: "📕", doc: "📘", docx: "📘", xls: "📗", xlsx: "📗", csv: "📗", ppt: "📙", pptx: "📙", zip: "🗜️", rar: "🗜️", mp3: "🎵", wav: "🎵", mp4: "🎬", mov: "🎬", txt: "📄" }[e] || "📄"; };
const fmtSize = b => !b ? "" : b < 1024 ? b + " B" : b < 1048576 ? (b / 1024).toFixed(0) + " KB" : (b / 1048576).toFixed(1) + " MB";
async function sendFile(f) {
  const c = cur; if (!c) return; if (f.size > 50 * 1048576) return toast(T("tooBig"));
  toast(T("loading"));
  try { const ext = (f.name.split(".").pop() || "bin").slice(0, 8); const url = await B.upload(f, ext);
    const m = await sendMsg({ chat_id: c.id, kind: "file", text: "", media_url: url, meta: { name: f.name, size: f.size, mime: f.type } }); addMsg(m);
  } catch (e) { console.error(e); toast(T("error")); }
}
function setReply(m) { st.reply = m; st.open = null; renderMsgs(); renderReplyBar(); $("#tx")?.focus(); }
function renderReplyBar() { const el = $("#rbar"); if (!el) return; const m = st.reply;
  el.innerHTML = m ? `<div class="replybar"><div class="grow"><b>${esc(m.sender_id === me.id ? T("you") : nameOf(cur.members.find(x => x.user_id === m.sender_id)))}</b><div>${esc(quoteText(m))}</div></div><button id="rbx">✕</button></div>` : "";
  $("#rbx") && ($("#rbx").onclick = () => { st.reply = null; renderReplyBar(); }); }
// החלקה על הודעה ימינה/שמאלה = תשובה
function bindSwipe(box) {
  let el = null, x0 = 0, y0 = 0, dx = 0, horiz = null;
  box.addEventListener("touchstart", e => { el = e.target.closest(".b"); if (!el) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; horiz = null; el.style.transition = "none"; }, { passive: true });
  box.addEventListener("touchmove", e => { if (!el) return; const x = e.touches[0].clientX - x0, y = e.touches[0].clientY - y0;
    if (horiz === null && (Math.abs(x) > 8 || Math.abs(y) > 8)) horiz = Math.abs(x) > Math.abs(y);
    if (!horiz) return; dx = Math.max(-90, Math.min(90, x)); el.style.transform = `translateX(${dx}px)`; el.classList.toggle("swiping", Math.abs(dx) > 55); }, { passive: true });
  box.addEventListener("touchend", () => { if (!el) return; el.style.transition = ""; el.style.transform = ""; el.classList.remove("swiping");
    if (horiz && Math.abs(dx) > 55) { const m = msgs.find(x => x.id === el.dataset.mid); if (m) { navigator.vibrate?.(15); setReply(m); } } el = null; });
}
function forwardSheet(m) {
  const list = chats.slice().sort((a, b) => (b.last_message_at || "").localeCompare(a.last_message_at || ""));
  sheet(`<h2>➡️ ${esc(T("forward"))}</h2><p class="s">${esc(quoteText(m))}</p>
    <div class="clist">${list.map(c => `<label class="pick">${avHtml(c, "av", "width:40px;height:40px;font-size:15px;border-radius:13px")}<span class="grow">${esc(chatTitle(c))}</span><input type="checkbox" value="${c.id}"></label>`).join("")}</div>
    <button class="btn grad" id="fws">${esc(T("send"))}</button>`, o => {
    $("#fws").onclick = async () => { const ids = [...o.querySelectorAll("input:checked")].map(i => i.value); if (!ids.length) return toast(T("pickPeople")); closeSheet(); let n = 0;
      for (const id of ids) { const c = chats.find(x => x.id === id); if (!c) continue;
        try { let r = { src_lang: m.src_lang, translations: {} };
          if (m.text) { const t = c.kind === "self" ? [...new Set([...targetLangs(c), me.lang])] : targetLangs(c);
            r = await aiTranslate({ text: m.text, src_hint: m.src_lang || me.lang, targets: t }).catch(() => r); }
          const nm = await B.sendMessage({ chat_id: id, kind: m.kind, text: m.text || "", src_lang: r.src_lang || m.src_lang || me.lang, translations: r.translations || {},
            media_url: m.media_url || null, meta: { ...(m.meta || {}), fwd: true, back: undefined } });
          if (cur && id === cur.id) addMsg(nm); n++; } catch (e) { console.error(e); } }
      toast(T("sentTo", { n })); };
  });
}
async function shareMsg(m, txt) {
  const text = m.kind === "location" ? `https://www.google.com/maps?q=${m.meta?.lat},${m.meta?.lng}` : (txt || m.text || "");
  try {
    if (m.media_url && navigator.canShare) { const blob = await (await fetch(m.media_url)).blob();
      const name = m.meta?.name || (m.kind === "image" ? "image.jpg" : m.kind === "voice" ? "voice.webm" : "file");
      const file = new File([blob], name, { type: blob.type }); if (navigator.canShare({ files: [file] })) return await navigator.share({ files: [file], text });
    }
    if (navigator.share) return await navigator.share({ text: text || m.media_url });
  } catch (e) { if (e.name === "AbortError") return; console.error(e); }
  window.open(`https://wa.me/?text=${encodeURIComponent(text || m.media_url || "")}`, "_blank");
}

/* ---------- חלון פרטי שיחה ---------- */
function renderInfo() {
  const c = cur; if (!c) return nav("home", false);
  const o = c.kind === "direct" ? others(c)[0] : null;
  const imgs = msgs.filter(m => m.kind === "image"), files = msgs.filter(m => m.kind === "file" || m.kind === "voice");
  const links = msgs.flatMap(m => (String(m.text || "").match(/https?:\/\/[^\s]+/g) || []).map(u => ({ u, m })));
  const tab = st.infoTab || "media";
  const dis = [[0, T("off")], [24, T("h24")], [168, T("d7")], [2160, T("d90")]];
  $("#app").innerHTML = topBar(c.kind === "group" ? T("groupInfo") : T("contactInfo")) + `<div class="scroll info">
    <div class="ihead">${avHtml(c, "av big")}<h2>${esc(chatTitle(c))}</h2>
      ${o ? `<div class="mut" dir="ltr">${esc(o.phone || "")}</div><div class="lang" style="display:inline-block;margin-top:6px">🌐 ${esc(langName(o.lang))}</div>` : ""}
      ${c.kind === "group" ? `<div class="mut">${esc(T("members", { n: c.members.length }))}</div>` : ""}
      ${c.context ? `<div class="ictx">💬 ${esc(c.context)}</div>` : ""}</div>
    <div class="iacts"><button data-a="search"><span>🔍</span>${esc(T("search"))}</button><button data-a="sum"><span>📝</span>${esc(T("summary"))}</button><button data-a="f2f"><span>🗣️</span>${esc(T("faceToFace"))}</button></div>
    <div class="icard">
      <button class="irow" data-a="pin"><span>📌</span><span class="grow">${esc(c.my_pinned ? T("unpinChat") : T("pinChat"))}</span><span class="tg ${c.my_pinned ? "on" : ""}"></span></button>
      ${c.kind !== "self" ? `<button class="irow" data-a="set"><span>✏️</span><span class="grow">${esc(T("chatSettings"))}<small>${esc(T("chatSettingsSub"))}</small></span>›</button>` : ""}
      <div class="irow"><span>⏳</span><span class="grow">${esc(T("disappearing"))}<small>${esc(T("disappearingSub"))}</small></span>
        <select id="dis" class="mini">${dis.map(([h, l]) => `<option value="${h}" ${+(c.disappear_hours || 0) === h ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div>
    </div>
    <div class="icard"><div class="itabs">${[["media", "🖼️ " + T("media") + ` (${imgs.length})`], ["docs", "📄 " + T("docsTab") + ` (${files.length})`], ["links", "🔗 " + T("links") + ` (${links.length})`]]
      .map(([k, l]) => `<button data-t="${k}" class="${tab === k ? "on" : ""}">${esc(l)}</button>`).join("")}</div>
      ${tab === "media" ? `<div class="mgrid">${imgs.map(m => `<img src="${esc(safeUrl(m.media_url))}" data-view="${esc(safeUrl(m.media_url))}" loading="lazy" alt="">`).join("") || `<div class="empty">${esc(T("nothingYet"))}</div>`}</div>` : ""}
      ${tab === "docs" ? (files.map(m => m.kind === "voice" ? `<div class="irow"><span>🎤</span><span class="grow"><audio controls preload="none" src="${esc(safeUrl(m.media_url))}" style="width:100%"></audio><small>${fmtDay(m.created_at)} ${fmtTime(m.created_at)}</small></span></div>`
          : `<a class="irow" href="${esc(safeUrl(m.media_url))}" target="_blank" rel="noopener" download="${esc(m.meta?.name || "file")}"><span>${fileIcon(m.meta?.name)}</span><span class="grow">${esc(m.meta?.name || T("file"))}<small>${fmtSize(m.meta?.size)} · ${fmtDay(m.created_at)}</small></span>⬇</a>`).join("") || `<div class="empty">${esc(T("nothingYet"))}</div>`) : ""}
      ${tab === "links" ? (links.map(({ u, m }) => `<a class="irow" href="${esc(u)}" target="_blank" rel="noopener"><span>🔗</span><span class="grow" dir="ltr" style="word-break:break-all">${esc(u)}<small>${fmtDay(m.created_at)}</small></span></a>`).join("") || `<div class="empty">${esc(T("nothingYet"))}</div>`) : ""}
    </div>
    ${c.kind === "group" ? `<div class="icard"><div class="ah" style="margin:4px 4px 8px">${esc(T("membersTitle"))}</div>${c.members.map(mb => `<div class="irow"><span>${mb.user_id === me.id ? "⭐" : "👤"}</span><span class="grow">${esc(mb.user_id === me.id ? T("you") : nameOf(mb))}<small>${esc(langName(mb.lang))}</small></span>${mb.user_id === me.id ? "" : `<button class="ib" style="color:var(--mut)" data-a="rep" data-u="${mb.user_id}" title="${esc(T("rpBtn"))}" aria-label="${esc(T("rpBtn"))}">🚩</button>`}</div>`).join("")}</div>` : ""}
    <div class="icard">${o ? `<button class="irow danger" data-a="rep" data-u="${o.user_id}"><span>🚩</span><span class="grow">${esc(T("rpBtn"))}</span></button>` : ""}<button class="irow danger" data-a="clear"><span>🧹</span><span class="grow">${esc(T("clearChat"))}</span></button></div>
    <div style="height:30px"></div></div>`;
  bindBack();
  const root = $(".info");
  root.onclick = async e => { const v = e.target.closest("[data-view]"); if (v) return openViewer(v.dataset.view);
    const t = e.target.closest("[data-t]"); if (t) { st.infoTab = t.dataset.t; return renderInfo(); }
    const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a;
    if (a === "search") { history.back(); setTimeout(() => { st.searchOpen = true; renderChat(); }, 50); }
    if (a === "rep") reportSheet(b.dataset.u);
    if (a === "sum") showSummary();
    if (a === "f2f") nav("f2f");
    if (a === "set") chatSettings();
    if (a === "pin") { c.my_pinned = !c.my_pinned; renderInfo(); await B.setMember(c.id, { pinned: c.my_pinned }).catch(() => {}); toast(c.my_pinned ? "📌 ✓" : "✓"); }
    if (a === "clear") sheet(`<h2>🧹 ${esc(T("clearChat"))}</h2><p class="s">${esc(T("clearSub"))}</p><button class="btn" style="background:#dc2626" id="cc1">${esc(T("clearChat"))}</button><button class="btn alt" id="cc0">${esc(T("cancel"))}</button>`, () => {
      $("#cc0").onclick = closeSheet; $("#cc1").onclick = async () => { const now = new Date().toISOString(); closeSheet(); c.my_cleared = now; msgs = []; await B.setMember(c.id, { cleared_at: now }).catch(() => {}); toast("✓"); renderInfo(); }; });
  };
  $("#dis").onchange = async e => { c.disappear_hours = +e.target.value; await B.updateChat(c.id, { disappear_hours: c.disappear_hours }).catch(x => toast(errT(x))); toast("⏳ ✓"); };
}

/* ---------- זמן אמת ---------- */
// חזרה מהרקע / חיבור שנפל וחזר: משלימים הודעות שהגיעו בינתיים
async function syncNow() {
  if (!me || document.hidden || st.syncing || Date.now() - (st.syncAt || 0) < 4000) return; st.syncing = true; st.syncAt = Date.now();
  try { const c = cur; if (c && view === "chat") { const l = (await B.listMessages(c.id)).filter(m => !c.my_cleared || m.created_at > c.my_cleared);
      if (cur === c) { if (l.length) l.unshift(...msgs.filter(m => m.created_at < l[0].created_at)); const sig = a => a.map(m => m.id + (m.text || "") + JSON.stringify([m.translations, m.meta, m.reactions])).join(); if (sig(l) !== sig(msgs)) { msgs = l; renderMsgs(); } B.markRead(c.id).catch(() => {}); } }
    else if (view === "home") { await loadChats(); if (view === "home" && !$("#ov") && document.activeElement?.id !== "hq") rerender(); }
  } catch (e) { console.error(e); } st.syncing = false;
}
function onMsg(m, ev) {
  if (ev === "UPDATE" && cur && m.chat_id === cur.id && !msgs.some(x => x.id === m.id)) return;
  if (cur && m.chat_id === cur.id) { if (ev === "INSERT" && m.sender_id === me.id && msgs.some(x => x.id === m.id)) return;
    addMsg(m); if (m.sender_id !== me.id && ev === "INSERT") { if (!document.hidden) B.markRead(cur.id).catch(() => {}); st.typing = null; renderHeaderSub(); if (cur.pinned_message_id) renderPin(); } }
  if (ev === "INSERT" && m.sender_id !== me.id && (document.hidden || !cur || m.chat_id !== cur.id)) notifyLocal(m);
  if (view === "home") { clearTimeout(st.homeT); st.homeT = setTimeout(() => loadChats().then(() => view === "home" && !$("#ov") && document.activeElement?.id !== "hq" && rerender()), 500); }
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
  $("#app").innerHTML = topBar(T("settings")) + `<div class="scroll" style="padding:14px 12px">
    <div class="scard"><h4>👤 ${esc(T("secProfile"))}</h4><div class="avpick"><label for="avf">${me.avatar ? `<img src="${esc(me.avatar)}" alt="">` : `<span style="${avStyle(me.name)}">${esc(initial(me.name))}</span>`}<i>📷</i></label>
      <input type="file" id="avf" accept="image/*" hidden><small>${esc(T("profilePic"))}</small></div>
    <div class="f"><label>${esc(T("name"))}</label><input class="in" id="nm" value="${esc(me.name)}"></div>
    <div class="f"><label>${esc(T("phone"))}</label><input class="in" id="ph" dir="ltr" type="tel" value="${esc(me.phone || "")}"></div>
    <div class="f"><label>${esc(T("myLang"))}</label>${langSelect("lg", me.lang)}</div>
    <button class="btn" id="sv">${esc(T("save"))}</button></div>
    <div class="scard"><h4>🔑 ${esc(T("secAccount"))}</h4><div class="f"><label>🔑 ${esc(T("setPw"))}</label><div style="display:flex;gap:6px"><input class="in" id="npw" type="password" autocomplete="new-password" dir="ltr" placeholder="${esc(T("pwMin"))}"><button class="btn alt" style="width:auto;margin:0" id="spw">${esc(T("save"))}</button></div><small style="color:var(--mut)">${esc(T("setPwSub"))}</small></div>
    </div><div class="scard"><h4>🌐 ${esc(T("secTranslate"))}</h4>
    <label class="chk"><input type="checkbox" id="pb" ${prefs.back ? "checked" : ""}><span>${esc(T("backCheck"))}</span></label>
    <label class="chk"><input type="checkbox" id="pc" ${prefs.culture ? "checked" : ""}><span>${esc(T("culture"))}</span></label>
    <div class="f" style="margin-top:12px"><label>🚫 ${esc(T("neverTr"))}</label><small style="color:var(--mut);display:block;margin-bottom:6px">${esc(T("neverTrSub"))}</small>
      <div class="chips" id="nvl">${(prefs.never || []).map(l => `<button data-nv="${l}">${esc(langName(l))} ✕</button>`).join("")}</div>
      <div style="display:flex;gap:6px">${langSelect("nva", "en")}<button class="btn alt" style="width:auto;margin:0" id="nvb">${esc(T("add"))}</button></div></div>
    ${gvHtml()}<label class="chk"><input type="checkbox" id="psr" ${prefs.smartReplies !== false ? "checked" : ""}><span class="grow">💡 ${esc(T("smartReplies"))}<small style="display:block;color:var(--mut)">${esc(T("smartRepliesSub"))}</small></span></label>
    </div><div class="scard"><h4>🎨 ${esc(T("secLook"))}</h4><div class="f"><label>${esc(T("theme"))}</label><div class="themes" id="thm">${Object.entries(THEMES).map(([k, t]) => `<button data-th="${k}" class="${prefs.theme === k ? "on" : ""}" style="background:${t[3]}"></button>`).join("")}</div></div>
    <label class="chk"><input type="checkbox" id="pdk" ${prefs.dark ? "checked" : ""}><span>🌙 ${esc(T("darkMode"))}</span></label>
    </div><div class="scard"><h4>📱 ${esc(T("secApp"))}</h4>
    <div class="chk"><span class="grow">🔔 ${esc(T("notify"))}<br><small style="color:var(--mut)">${esc(!pushSupported() ? T("pushUnsupported") : Notification.permission === "granted" ? T("pushOn") : Notification.permission === "denied" ? T("pushDenied") : T("pushSub"))}</small></span><button class="btn alt" style="width:auto;margin:0" id="nt">${esc(window.Notification?.permission === "granted" ? T("pushTest") : T("enable"))}</button></div>
    ${installEvt ? `<div class="chk"><span class="grow">📲 ${esc(T("install"))}<br><small style="color:var(--mut)">${esc(T("installSub"))}</small></span><button class="btn alt" style="width:auto;margin:0" id="ins">${esc(T("install"))}</button></div>` : ""}
    <button class="btn alt" id="xlk">🔒 ${esc(T("xLock"))}</button>
    <a class="btn alt" href="privacy.html" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none">${esc(T("xPriv"))}</a>
    <button class="btn alt" id="hp">❓ ${esc(T("help"))}</button>
    <button class="btn alt" id="lo" style="color:#c62828">${esc(T("logout"))}</button>
    <button class="btn alt" id="dac" style="color:#c62828">${esc(T("daBtn"))}</button></div>
    <p class="s" style="text-align:center;margin-top:16px">${esc(me.email || "")}</p><div style="height:90px"></div></div>${bottomNav("settings")}`;
  bindBack(); bindNav();
  $("#dac").onclick = deleteSheet;
  $("#sv").onclick = async () => { try { me = { ...me, ...(await B.saveProfile({ name: $("#nm").value.trim() || me.name, phone: $("#ph").value.trim() || null, lang: $("#lg").value, email: me.email })) }; st.aiQ.clear(); st.trFail.clear();
    await setUiLang(me.lang); toast(T("save") + " ✓"); rerender(); } catch (x) { toast(errT(x)); } };
  $("#spw").onclick = async () => { const p = $("#npw").value; if (p.length < 6) return toast(T("pwMin"));
    try { await B.setPassword(p); $("#npw").value = ""; toast("🔑 ✓ " + T("pwSaved")); } catch (x) { toast(errT(x)); } };
  $("#avf").onchange = async e => { const f = e.target.files[0]; if (!f) return; toast(T("loading"));
    try { const img = await shrinkImage(f, 512); const url = await B.upload(img, "jpg");
      me = { ...me, ...(await B.saveProfile({ name: me.name, phone: me.phone, email: me.email, lang: me.lang, avatar: url })) }; renderSettings(); toast("✓"); } catch (x) { toast(errT(x)); } };
  $("#pb").onchange = e => { prefs.back = e.target.checked; savePrefs(); };
  $("#pc").onchange = e => { prefs.culture = e.target.checked; savePrefs(); };
  $("#psr").onchange = e => { prefs.smartReplies = e.target.checked; savePrefs(); };
  $("#nvb").onclick = () => { const l = $("#nva").value; if (!prefs.never.includes(l)) prefs.never.push(l); savePrefs(); renderSettings(); };
  $("#nvl").onclick = e => { const b = e.target.closest("[data-nv]"); if (!b) return; prefs.never = prefs.never.filter(x => x !== b.dataset.nv); savePrefs(); renderSettings(); };
  $("#thm").onclick = e => { const b = e.target.closest("[data-th]"); if (!b) return; prefs.theme = b.dataset.th; savePrefs(); applyTheme(); renderSettings(); };
  $("#pdk").onchange = e => { prefs.dark = e.target.checked; savePrefs(); applyTheme(); };
  $("#nt").onclick = enablePush;
  $("#ins") && ($("#ins").onclick = async () => { installEvt.prompt(); installEvt = null; });
  $("#hp").onclick = () => nav("help"); $("#xlk").onclick = lockSheet;
  $("#lo").onclick = async () => { await B.signOut(); location.reload(); };
}
const pushSupported = () => "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
async function subscribePush(silent) {
  if (DEMO || !pushSupported() || Notification.permission !== "granted") return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const r = await fetch(CFG.SUPABASE_URL + "/functions/v1/push"); const { publicKey } = await r.json();
      const key = Uint8Array.from(atob(publicKey.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((publicKey.length + 3) % 4)), c => c.charCodeAt(0));
      sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    }
    await B.savePush(sub.toJSON()); return true;
  } catch (e) { console.error(e); if (!silent) toast(T("pushError")); return false; }
}
async function enablePush() {
  if (!pushSupported()) return toast(T("pushUnsupported"));
  const p = await Notification.requestPermission();
  if (p !== "granted") { toast(T("pushDenied")); rerender(); return; }
  if (await subscribePush(false)) toast("🔔 " + T("pushOn"));
  rerender();
}
function renderHelp() { translateHelp(); drawHelp(); }
function drawHelp() { $("#app").innerHTML = topBar(T("help")) + `<div class="scroll help" style="padding:6px 16px 30px;background:var(--card)"><a class="btn alt" style="display:block;text-align:center;text-decoration:none;margin:10px 0" href="landing.html" target="_blank" rel="noopener">🌐 ${esc(T("landingLink"))}</a>${UI.helpHtml || S.en.helpHtml}</div>`; bindBack(); }

function renderPhrases() {
  const ph = ls.get("phrases", []);
  $("#app").innerHTML = topBar(T("phrases")) + `<div class="scroll"><p class="s" style="padding:8px 14px;margin:0;color:var(--mut)">${esc(T("phrasesSub"))}</p>
    <div style="padding:0 14px"><button class="btn grad" id="pbk">📖 ${esc(T("phrasebook"))}</button></div>
    ${ph.map(p => `<div class="row"><div class="grow"><div class="t1" style="font-weight:600">${esc(p.b)}</div><div class="t2" style="white-space:normal">${esc(p.a)}</div></div>
      <button class="ib" style="color:var(--brand)" data-say="${p.id}">🔊</button><button class="ib" style="color:var(--mut)" data-del="${p.id}">✕</button></div>`).join("") || `<div class="empty">${esc(T("noPhrases"))}</div>`}</div>`;
  bindBack(); $("#pbk").onclick = phrasebookSheet;
  $(".scroll").onclick = e => { const s = e.target.closest("[data-say]"), d = e.target.closest("[data-del]");
    if (s) { const p = ph.find(x => x.id === s.dataset.say); speak(p.b, p.bl); }
    if (d) { ls.set("phrases", ph.filter(x => x.id !== d.dataset.del)); renderPhrases(); } };
}

function renderBroadcast() {
  const cs = contactsList();
  $("#app").innerHTML = topBar(T("broadcast")) + `<div class="scroll" style="padding:12px 16px;background:var(--card)"><p class="s" style="color:var(--mut)">${esc(T("broadcastSub"))}</p>
    ${cs.map(c => `<label class="pick"><input type="checkbox" value="${c.user_id}" data-l="${esc(c.lang)}"> ${esc(c.name)} <span class="lang">${esc(langName(c.lang))}</span></label>`).join("") || `<div class="empty">${esc(T("noChats"))}</div>`}
    <textarea class="in" id="bt" style="margin-top:12px" placeholder="${esc(T("typeMsg"))}"></textarea><button class="btn" id="bs">${esc(T("send"))}</button></div>`;
  bindBack();
  $("#bs").onclick = async () => {
    const sel = [...document.querySelectorAll(".pick input:checked")]; const text = $("#bt").value.trim(); if (!sel.length) return need(".pick input", T("pickPeople")); if (!text) return need("#bt", T("writeFirst"));
    const btn = $("#bs"); btn.disabled = true; btn.innerHTML = `<span class="spin"></span>`;
    let r = { translations: {}, src_lang: me.lang };
    try { r = await aiTranslate({ text, src_hint: me.lang, targets: [...new Set(sel.map(i => i.dataset.l))] }); } catch {}
    let n = 0; for (const i of sel) { try { const cid = await B.openDirect(i.value, ""); await B.sendMessage({ chat_id: cid, kind: "text", text, src_lang: r.src_lang || me.lang, translations: r.translations || {}, meta: {} }); n++; } catch (e) { console.error(e); } }
    toast(T("sentTo", { n })); btn.disabled = false; btn.textContent = T("send"); $("#bt").value = "";
  };
}

function renderDocs() {
  $("#app").innerHTML = topBar(T("docs")) + `<div class="scroll" style="padding:12px 16px;background:var(--card)"><p class="s" style="color:var(--mut)">${esc(T("docsSub"))}</p>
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
      r.html = cleanHtml(r.html); const html = `<!DOCTYPE html><html dir="${RTL.includes(body.target) ? "rtl" : "ltr"}"><head><meta charset="utf-8"><title>${esc(r.title || f.name)}</title></head><body>${r.html}</body></html>`;
      const url = URL.createObjectURL(new Blob([html], { type: "application/msword" }));
      dr.innerHTML = `<div class="doc" dir="${RTL.includes(body.target) ? "rtl" : "ltr"}">${r.html}</div>
        <a class="btn" style="display:block;text-align:center;text-decoration:none" download="${esc(f.name.replace(/\.[^.]+$/, ""))}-${body.target}.doc" href="${url}">${esc(T("download"))}</a>`;
    } catch (x) { console.error(x); dr.innerHTML = `<div class="warnbox">${esc(T("error"))}</div>`; }
    e.target.value = "";
  };
}
const loadScript = src => new Promise((res, rej) => { if ([...document.scripts].some(s => s.src === src)) return res(); const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });

// האם הטקסט באמת כתוב בכתב של השפה המבוקשת
function inScript(text, lang) { const sc = SCRIPTS[lang] || (LATIN.includes(lang) ? "Latin" : null), all = String(text || "").match(/\p{L}/gu) || []; if (!sc || !all.length) return true;
  return (String(text).match(new RegExp(`\\p{Script=${sc}}`, "gu")) || []).length / all.length >= .5; }
const sameTxt = (a, b) => String(a || "").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase() === String(b || "").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();
const needsTr = (o, t, lang) => !!String(o || "").trim() && /\p{L}/u.test(o) && (!t || !inScript(t, lang) || sameTxt(o, t));
const ocrMemo = new Map();
// הזיהוי מהתמונה מחזיר לפעמים את השורה כמו שהיא, או בשפה אחרת. כל שורה כזו נשלחת לתרגום אמיתי לשפה שנבחרה
async function fixTranslations(items, lang) {
  const key = o => lang + "|" + o.trim().toLowerCase(), todo = []; for (const i of items) { if (!needsTr(i.o, i.t, lang)) continue; const m = ocrMemo.get(key(i.o)); if (m) i.t = m; else todo.push(i); }
  if (!todo.length) return items; const one = x => String(x).replace(/\s*\n\s*/g, " ").trim(), good = (i, t) => { t = one(t || ""); if (!t) return false; if (!inScript(t, lang) && !sameTxt(i.o, t)) return false; i.t = t; ocrMemo.set(key(i.o), t); return true; };
  const ask = async text => (await B.ai("translate", { text, src_hint: "", targets: [lang], context: `Text photographed from a sign, menu, screen or document. Translate everything into ${langName(lang)} (${lang}).` }))?.translations?.[lang] || "";
  let left = todo; try { const L = (await ask(todo.map(i => one(i.o)).join("\n"))).split("\n").map(x => x.trim()).filter(Boolean); if (L.length === todo.length) left = todo.filter((i, n) => !good(i, L[n]) || (sameTxt(i.o, i.t) && !inScript(i.o, lang) && todo.length > 1)); } catch (e) { console.error(e); }
  await Promise.all(left.slice(0, 8).map(async i => { try { good(i, await ask(one(i.o))); } catch (e) { console.error(e); } }));
  if (ocrMemo.size > 400) ocrMemo.clear(); return items;
}
/* מצלמה חיה */
let camStream = null, camTimer = null;
function stopMedia() { clearInterval(camTimer); camTimer = null; camStream?.getTracks().forEach(t => t.stop()); camStream = null; if (st.rec) { st.rec.s.getTracks().forEach(t => t.stop()); st.rec = null; } }
async function startCam(video) { camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false }); video.srcObject = camStream; await video.play(); }
function renderCam() {
  $("#app").innerHTML = topBar(T("liveCam")) + `<div class="camwrap"><video class="cam" id="vd" playsinline muted autoplay></video>
    <div class="camhint" id="ch">${esc(T("camHint"))}</div><div class="camov" id="co" hidden></div></div>
    <div class="camctl"><label class="camto"><span>${esc(T("translateTo"))}:</span><select class="in" id="cl">${LANGS.map(([c, n]) => `<option value="${c}" ${c === me.lang ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
    <select class="in" id="cmode" style="width:auto"><option value="ocr">🔤 ${esc(T("camText"))}</option><option value="object">🧸 ${esc(T("camObject"))}</option></select>
    <button class="btn" style="width:auto;margin:0" id="cs1">📸 ${esc(T("snap"))}</button>
    <button class="btn alt" style="width:auto;margin:0" id="cg">▶ ${esc(T("liveOff"))}</button></div>`;
  bindBack(); const vd = $("#vd"), co = $("#co"), cg = $("#cg"), ch = $("#ch"); let busy = false;
  startCam(vd).catch(e => { console.error(e); ch.textContent = T("camError"); });
  const tick = async () => {
    if (busy || !camStream || !vd.videoWidth) return; busy = true; ch.innerHTML = `<span class="typingdots"><i></i><i></i><i></i></span> ${esc(T("reading"))}`; ch.hidden = false;
    try { const cv = document.createElement("canvas"); const s = Math.min(1, 1280 / vd.videoWidth); cv.width = vd.videoWidth * s; cv.height = vd.videoHeight * s;
      cv.getContext("2d").drawImage(vd, 0, 0, cv.width, cv.height); const data = cv.toDataURL("image/jpeg", .75).split(",")[1];
      if ($("#cmode").value === "object") { const r = await B.ai("object", { mime: "image/jpeg", data, lang: me.lang, target: $("#cl").value });
        co.hidden = false; ch.hidden = true;
        co.innerHTML = (r.items || []).map(i => `<div class="ci">${esc(i.translation)} <small>(${esc(i.translit || "")})</small><div class="o">${esc(i.name)}</div></div>`).join("") || esc(T("noText"));
        co.innerHTML += `<button class="cspeak" id="csp">🔊</button>`; $("#csp").onclick = () => speak((r.items || []).map(i => i.translation).join(". "), $("#cl").value);
        busy = false; return; }
      const to = $("#cl").value, r = await B.ai("ocr", { mime: "image/jpeg", data, target: to, lang: to });
      let its = (r.items || []).filter(i => i && (i.o || i.t)).map(i => ({ o: String(i.o || ""), t: String(i.t || "") })); if (!its.length && (r.original || r.translation)) its = [{ o: String(r.original || r.translation || ""), t: String(r.translation || "") }];
      const draw = wait => { if (!$("#co")) return; co.hidden = false; ch.hidden = true;
        co.innerHTML = (its.map(i => { const miss = needsTr(i.o, i.t, to) && !(ocrMemo.get(to + "|" + i.o.trim().toLowerCase())); return `<div class="ci" dir="auto">${miss ? (wait ? `<span class="typingdots"><i></i><i></i><i></i></span> <span>${esc(T("translating"))}</span>` : "⚠️ " + esc(T("trFailed"))) : esc(i.t || i.o)}${i.o && (miss || !sameTxt(i.o, i.t)) ? `<div class="o" dir="auto">${esc(i.o)}</div>` : ""}</div>`; }).join("") || esc(T("noText"))) + `<button class="cspeak" id="csp">🔊</button>`;
        $("#csp").onclick = () => speak(its.map(i => i.t).filter(Boolean).join(". "), to); };
      if (its.some(i => needsTr(i.o, i.t, to))) { draw(true); await fixTranslations(its, to); }
      if ($("#cl")?.value === to) draw(false);
    } catch (e) { console.error(e); ch.textContent = T("error"); }
    busy = false; };
  $("#cs1").onclick = () => { if (!busy && !vd.videoWidth) return toast(camStream ? T("loading") : T("camError")); tick(); };
  $("#cl").onchange = () => { if (!co.hidden) { co.hidden = true; ch.hidden = false; } tick(); };
  cg.onclick = () => { if (camTimer) { clearInterval(camTimer); camTimer = null; cg.innerHTML = "▶ " + esc(T("liveOff")); }
    else { tick(); camTimer = setInterval(tick, 4000); cg.innerHTML = "⏸ " + esc(T("freeze")); } };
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
  $("#app").innerHTML = topBar(T("faceToFace")) + `<div class="f2fctl"><span>🔠</span><input type="range" id="fsz" min="16" max="40" value="${prefs.f2fSize}"><label class="chk" style="margin:0;padding:0;border:0"><input type="checkbox" id="fau" ${prefs.f2fAuto ? "checked" : ""}><span>🔊 ${esc(T("autoRead"))}</span></label><label class="chk" style="margin:0;padding:0;border:0"><input type="checkbox" id="fdet" ${prefs.f2fDetect ? "checked" : ""}><span>🤖 ${esc(T("autoDetect"))}</span></label></div><div class="f2f" style="--fs:${prefs.f2fSize}px">
    <div class="half top" data-side="a">${langSelect("la", otherLang)}<div class="said" id="sa"></div><div class="heard" id="ha">${esc(T("f2fSub"))}</div><button class="mic" data-mic="a">🎤</button></div>
    <div class="half" data-side="b">${langSelect("lb", me.lang)}<div class="said" id="sb"></div><div class="heard" id="hb">${esc(T("tapSpeak"))}</div><button class="mic" data-mic="b">🎤</button></div></div>`;
  bindBack(); let R = null, side = null;
  $("#fsz").oninput = e => { prefs.f2fSize = +e.target.value; savePrefs(); $(".f2f").style.setProperty("--fs", prefs.f2fSize + "px"); };
  $("#fau").onchange = e => { prefs.f2fAuto = e.target.checked; savePrefs(); };
  $("#fdet").onchange = e => { prefs.f2fDetect = e.target.checked; savePrefs(); if (prefs.f2fDetect) toast(T("autoDetectSub"), 3500); };
  $(".f2f").onclick = async e => { const sy = e.target.closest("[data-say]"); if (sy) { const h = $("#h" + sy.dataset.say); return speak(h.dataset.tr, h.dataset.l); }
    const b = e.target.closest("[data-mic]"); if (!b) return;
    if (R) { let s = side; const rr = R; R = null; st.rec = null; b.classList.remove("rec");
      await new Promise(res => { rr.r.onstop = res; rr.r.stop(); }); rr.s.getTracks().forEach(t => t.stop());
      let from = $("#l" + s).value, to = $("#l" + (s === "a" ? "b" : "a")).value, o = s === "a" ? "b" : "a";
      $("#s" + s).innerHTML = `<span class="spin"></span>`;
      try { const blob = new Blob(rr.chunks, { type: rr.mime });
        const det = prefs.f2fDetect, r = await (det ? b => B.ai("voice", b) : b => hear(b, from))({ ...(await audioForAi(blob)), targets: det ? [$("#la").value, $("#lb").value] : [to], src_hint: det ? "" : from, context: cur?.context });
        if (det) { const sl = (r.src_lang || "").slice(0, 2), ns = sl && sl === $("#lb").value.slice(0, 2) ? "b" : sl && sl === $("#la").value.slice(0, 2) ? "a" : s;
          if (ns !== s) { $("#s" + s).textContent = ""; s = ns; o = s === "a" ? "b" : "a"; from = $("#l" + s).value; to = $("#l" + o).value; } }
        if (!$("#sa")) return; $("#s" + s).textContent = r.transcript || T("dictNone"); const tr = r.translations?.[to] || ""; $("#s" + o).textContent = tr || (r.transcript ? "⚠️ " + T("trFailed") : ""); $("#h" + o).innerHTML = `<button class="pill dark" data-say="${o}">🔊</button>`; $("#h" + o).dataset.tr = tr; $("#h" + o).dataset.l = to; if (prefs.f2fAuto) speak(tr, to);
      } catch { if ($("#s" + s)) $("#s" + s).textContent = T("error"); }
      return; }
    side = b.dataset.mic; try { R = await getRecorder(); st.rec = R; R.r.start(); b.classList.add("rec"); } catch { toast(T("error")); } };
}
/* שיתוף מאפליקציה אחרת */
async function showShared(text) {
  sheet(`<h2>${esc(T("sharedTitle"))}</h2><div class="orig" style="color:var(--mut);white-space:pre-wrap;max-height:22vh;overflow:auto">${esc(text)}</div>
    <div class="f" style="margin-top:8px"><label>${esc(T("translateTo"))}</label><select class="in" id="shl">${LANGS.map(([c, n]) => `<option value="${c}" ${c === me.lang ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></div>
    <div id="shr" style="font-size:18px;margin:12px 0;white-space:pre-wrap"><span class="morph"></span></div>
    <div style="display:flex;gap:8px"><button class="btn alt" id="shs">🔊 ${esc(T("listen"))}</button><button class="btn alt" id="shc">📋 ${esc(T("copy"))}</button></div><button class="btn" id="shk">${esc(T("sendToSelf"))}</button>`);
  let r = {}, tr = text, to = me.lang;
  const run = async () => { $("#shr") && ($("#shr").innerHTML = `<span class="morph"></span>`); try { r = await aiTranslate({ text, src_hint: "", targets: [to] }); } catch {}
    tr = r.translations?.[to] || text; $("#shr") && ($("#shr").textContent = tr);
    if (to === me.lang && r.src_lang && r.src_lang.slice(0, 2) === me.lang.slice(0, 2) && $("#shl")) { to = me.lang === "en" ? "he" : "en"; $("#shl").value = to; run(); } };
  await run();
  $("#shl") && ($("#shl").onchange = e => { to = e.target.value; run(); });
  $("#shc") && ($("#shc").onclick = () => navigator.clipboard?.writeText(tr).then(() => toast(T("copied"))));
  $("#shs") && ($("#shs").onclick = () => speak(tr, to));
  $("#shk") && ($("#shk").onclick = async () => { closeSheet(); const id = await B.openSelf();
    await B.sendMessage({ chat_id: id, kind: "text", text, src_lang: r.src_lang || "", translations: r.translations || {}, meta: {} }); openChat(id); });
}

/* ---------- לוח מנהל ---------- */
const flag = cc => cc && /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0))) : "🌐";
const fmtDT = iso => iso ? new Date(iso).toLocaleString(uiLang, { day: "numeric", month: "numeric", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";
async function renderAdmin() {
  if (!me.isAdmin) return nav("home", false);
  $("#app").innerHTML = topBar(T("admin")) + `<div class="scroll" id="adm" style="padding:12px"><span class="spin"></span></div>`;
  bindBack();
  let s, users;
  try { [s, users] = await Promise.all([B.adminStats(), B.adminUsers()]); } catch (e) { $("#adm").innerHTML = `<div class="warnbox">${esc(errT(e))}</div>`; return; }
  const card = (n, l) => `<div class="kpi"><div class="n">${n}</div><div class="l">${esc(l)}</div></div>`;
  const bars = (arr, lab) => { const mx = Math.max(1, ...arr.map(x => x.n));
    return arr.map(x => `<div class="bar"><span class="bl">${lab(x.k)}</span><span class="bt"><i style="width:${x.n / mx * 100}%"></i></span><span class="bn">${x.n}</span></div>`).join(""); };
  const days = s.per_day || []; const mxd = Math.max(1, ...days.map(d => d.n));
  const draw = q => { q = (q || "").toLowerCase();
    return users.filter(u => !q || [u.name, u.email, u.phone, u.country, langName(u.lang)].join(" ").toLowerCase().includes(q)).map(u => `
    <div class="urow ${u.blocked ? "blk" : ""}"><label class="uav" title="${esc(T("changePic"))}">${u.avatar ? `<img src="${esc(u.avatar)}" alt="">` : `<span style="${avStyle(u.name)}">${esc(initial(u.name))}</span>`}<i>📷</i><input type="file" accept="image/*" hidden data-av="${u.id}"></label><div class="grow">
      <div class="t1"><span>${flag(u.country)} ${esc(u.name || "—")} <span class="lang">${esc(langName(u.lang))}</span>${u.blocked ? ` <span class="lang" style="background:#ffd6d6;color:#8a0000">${esc(T("blocked"))}</span>` : ""}</span></div>
      <div class="ud" dir="ltr">${esc(u.email || "")}${u.phone ? " · " + esc(u.phone) : ""}</div>
      <div class="ud">${esc(T("joined"))}: ${fmtDT(u.created_at)} · ${esc(T("lastSeen"))}: ${fmtDT(u.last_seen)}</div>
      <div class="ud">💬 ${u.msgs} ${esc(T("msgsWord"))} · 👥 ${u.chats} ${esc(T("chats"))} · ${esc(u.device || "")} · ${esc(u.timezone || "")}</div></div>
      ${u.avatar ? `<button class="btn alt" style="width:auto;margin:0 0 0 4px;padding:8px 10px;font-size:13px" data-avx="${u.id}">${esc(T("removePic"))}</button>` : ""}
      ${u.id !== me.id ? `<button class="btn ${u.blocked ? "green" : "alt"}" style="width:auto;margin:0;padding:8px 12px;font-size:14px" data-blk="${u.id}" data-b="${u.blocked ? 0 : 1}">${esc(u.blocked ? T("unblock") : T("block"))}</button>` : ""}</div>`).join(""); };
  $("#adm").innerHTML = `
    <div class="applogo"><img src="${logoSrc()}" alt=""><div class="grow"><b>${esc(T("appLogo"))}</b><small>${esc(T("appLogoSub"))}</small></div>
      <label class="btn grad" style="width:auto;margin:0;padding:9px 14px;cursor:pointer">📷 ${esc(T("changePic"))}<input type="file" accept="image/*" hidden id="lgf"></label>
      ${APP_LOGO ? `<button class="btn alt" style="width:auto;margin:0;padding:9px 12px" id="lgx">${esc(T("resetLogo"))}</button>` : ""}</div>
    <div class="kpis">${card(s.users, T("aUsers"))}${card(s.users_today, T("aNewToday"))}${card(s.active_today, T("aActiveToday"))}${card(s.active_week, T("aActiveWeek"))}
      ${card(s.chats, T("aChats"))}${card(s.groups, T("aGroups"))}${card(s.messages, T("aMessages"))}${card(s.messages_today, T("aMsgsToday"))}
      ${card(s.voice, T("aVoice"))}${card(s.images, T("aImages"))}${card(s.blocked, T("blocked"))}</div>
    <div id="arep"></div><h3 class="ah">${esc(T("aPerDay"))}</h3><div class="days">${days.map(d => `<div class="day1" title="${d.d}: ${d.n}"><i style="height:${d.n / mxd * 100}%"></i><span>${d.d.slice(8)}</span></div>`).join("") || "—"}</div>
    <h3 class="ah">${esc(T("aCountries"))}</h3>${bars(s.by_country || [], k => flag(k) + " " + esc(k))}
    <h3 class="ah">${esc(T("aLangs"))}</h3>${bars(s.by_lang || [], k => esc(langName(k)))}
    <h3 class="ah">${esc(T("aUsersList"))} (${users.length})</h3>
    <div style="display:flex;gap:6px;margin-bottom:8px"><input class="in" id="aq" placeholder="${esc(T("search"))}"><button class="btn alt" style="width:auto;margin:0" id="acsv">CSV</button></div>
    <div id="al">${draw("")}</div>`;
  adminReports($("#arep")); backupUi($("#arep"));
  $("#lgf").onchange = async e => { const f = e.target.files[0]; if (!f) return; toast(T("loading"));
    try { const img = await shrinkImage(f, 512); const url = await B.upload(img, "jpg"); await B.setSetting("logo", url);
      APP_LOGO = url; ls.set("app_logo", url); applyLogo(); toast("✓"); renderAdmin(); } catch (x) { toast(errT(x)); } };
  $("#lgx") && ($("#lgx").onclick = async () => { try { await B.setSetting("logo", null); APP_LOGO = null; ls.set("app_logo", null); applyLogo(); toast("✓"); renderAdmin(); } catch (x) { toast(errT(x)); } });
  $("#aq").oninput = e => { $("#al").innerHTML = draw(e.target.value); };
  $("#acsv").onclick = () => { const h = ["name", "email", "phone", "lang", "country", "device", "created_at", "last_seen", "msgs", "chats", "blocked"];
    const csv = "\ufeff" + [h.join(","), ...users.map(u => h.map(k => `"${String(u[k] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "chattranslate-users.csv"; a.click(); };
  $("#al").onchange = async e => { const inp = e.target.closest("[data-av]"); if (!inp || !inp.files[0]) return; toast(T("loading"));
    try { const img = await shrinkImage(inp.files[0], 512); const url = await B.upload(img, "jpg"); await B.setAvatar(inp.dataset.av, url);
      if (inp.dataset.av === me.id) me.avatar = url; toast("✓"); renderAdmin(); } catch (x) { toast(errT(x)); } };
  $("#al").onclick = async e => { const ax = e.target.closest("[data-avx]"); if (ax) { try { await B.setAvatar(ax.dataset.avx, null); if (ax.dataset.avx === me.id) me.avatar = null; toast("✓"); renderAdmin(); } catch (x) { toast(errT(x)); } return; }
    const b = e.target.closest("[data-blk]"); if (!b) return;
    try { await B.setBlocked(b.dataset.blk, b.dataset.b === "1"); toast(T("save") + " ✓"); renderAdmin(); } catch (x) { toast(errT(x)); } };
}


/* ---------- עדכון 9: תכונות חדשות ---------- */
const THEMES = { purple: ["#4f46e5", "#7c3aed", "#db2777", "linear-gradient(135deg,#4f46e5,#7c3aed,#db2777)", "#5b21b6"],
  blue: ["#1d4ed8", "#0ea5e9", "#06b6d4", "linear-gradient(135deg,#1d4ed8,#0ea5e9,#06b6d4)", "#1e40af"],
  green: ["#047857", "#10b981", "#84cc16", "linear-gradient(135deg,#047857,#10b981,#84cc16)", "#065f46"],
  orange: ["#c2410c", "#f97316", "#facc15", "linear-gradient(135deg,#c2410c,#f97316,#facc15)", "#9a3412"],
  pink: ["#be185d", "#ec4899", "#f472b6", "linear-gradient(135deg,#be185d,#ec4899,#f472b6)", "#9d174d"],
  dark: ["#111827", "#374151", "#6b7280", "linear-gradient(135deg,#111827,#374151,#6b7280)", "#111827"] };
function applyTheme() { const t = THEMES[prefs.theme] || THEMES.purple, r = document.documentElement.style;
  r.setProperty("--g1", t[0]); r.setProperty("--g2", t[1]); r.setProperty("--g3", t[2]); r.setProperty("--grad", t[3]); r.setProperty("--brand", t[4]); r.setProperty("--brand2", t[1]);
  document.documentElement.classList.toggle("dark", !!prefs.dark); }

// בקשות הודעה: מי שלא באנשי הקשר ועוד לא עניתי לו
function isRequest(c) { if (c.kind !== "direct" || !c.last || c.last.sender_id === me.id) return false;
  if ((ls.get("accepted", [])).includes(c.id) || (!DEMO && (c.created_at || "") < "2026-12-07")) return false; const o = others(c)[0]; if (!o) return false;
  return !contacts.some(k => (k.user_id && k.user_id === o.user_id) || (o.phone && normPhone(k.phone) === normPhone(o.phone))); }
function renderSban() { const el = $("#sban"); if (!el || !cur) return; let h = "";
  if (st.sumBan) h += `<div class="sumban">📬 ${esc(T("missedN", { n: st.sumBan }))} <button id="sbs">📝 ${esc(T("summary"))}</button><button id="sbx">✕</button></div>`;
  if (isRequest(cur)) h += `<div class="sumban req">👤 ${esc(T("notContact"))} <button id="rqs">➕ ${esc(T("saveContact"))}</button></div>`;
  el.innerHTML = h;
  $("#sbs") && ($("#sbs").onclick = () => { st.sumBan = 0; renderSban(); showSummary(); });
  $("#sbx") && ($("#sbx").onclick = () => { st.sumBan = 0; renderSban(); });
  $("#rqs") && ($("#rqs").onclick = () => { const o = others(cur)[0];
    sheet(`<h2>➕ ${esc(T("saveContact"))}</h2><div class="f"><label>${esc(T("contactName"))}</label><input class="in" id="rqn" value="${esc(o.name || "")}"></div><button class="btn" id="rqo">${esc(T("save"))}</button>`, () => {
      $("#rqo").onclick = async () => { const n = $("#rqn").value.trim() || o.name; closeSheet(); const acc = ls.get("accepted", []); acc.push(cur.id); ls.set("accepted", acc);
        try { await B.saveContact({ phone: o.phone || ("id:" + o.user_id), name: n, user_id: o.user_id }); contacts = await B.listContacts().catch(() => contacts); } catch (e) { console.error(e); }
        renderChat(); toast("✓"); }; }); }); }

// ✨ שיפור / טון לפני שליחה
function magicSheet() { const tx = $("#tx"); const t = tx.value.trim(); if (!t) return toast(T("writeFirst"));
  sheet(`<h2>✨ ${esc(T("improve"))}</h2><p class="s">${esc(T("improveSub"))}</p><div class="menu">
    ${[["improve", "✅", T("toneFix")], ["formal", "👔", T("toneFormal")], ["friendly", "😊", T("toneFriendly")], ["respectful", "🎩", T("toneRespect")]].map(([k, e, l]) => `<button data-t="${k}"><span class="e">${e}</span>${esc(l)}</button>`).join("")}</div><div id="mgr"></div>`, o => {
    o.querySelector(".menu").onclick = async e => { const b = e.target.closest("[data-t]"); if (!b) return; $("#mgr").innerHTML = `<p style="text-align:center"><span class="spin"></span></p>`;
      try { const r = await B.ai("improve", { text: t, mode: b.dataset.t });
        $("#mgr").innerHTML = `<div class="warnbox" style="background:#eefbe7;white-space:pre-wrap">${esc(r.text)}</div><button class="btn grad" id="mgu">${esc(T("useIt"))}</button>`;
        $("#mgu").onclick = () => { closeSheet(); tx.value = r.text; tx.dispatchEvent(new Event("input")); tx.focus(); };
      } catch { $("#mgr").innerHTML = `<div class="warnbox">${esc(T("error"))}</div>`; } }; }); }

// 🛠️ התרגום לא נכון — תיקון שנשמר + אפשרות למילון השיחה
function fixSheet(m, txt) {
  sheet(`<h2>🛠️ ${esc(T("wrongTr"))}</h2><p class="s">${esc(T("wrongTrSub"))}</p><div class="orig" style="color:var(--mut)">${esc(m.text)}</div>
    <textarea class="in" id="fxt">${esc(txt || "")}</textarea>
    <p class="s" style="margin:10px 0 4px">${esc(T("addGlossary"))}</p><div style="display:flex;gap:6px"><input class="in" id="fxa" placeholder="${esc(T("term"))}"><input class="in" id="fxb" placeholder="${esc(T("always"))}"></div>
    <button class="btn grad" id="fxs">${esc(T("save"))}</button>`, () => {
    $("#fxs").onclick = async () => { const v = $("#fxt").value.trim(), ga = $("#fxa").value.trim(), gb = $("#fxb").value.trim(); closeSheet(); if (!v) return;
      m.meta = { ...(m.meta || {}), fix: { ...(m.meta?.fix || {}), [me.lang]: v } }; renderMsgs(); B.updateMessage(m.id, { meta: m.meta }).catch(() => {});
      if (ga) { cur.glossary = [...(cur.glossary || []), { term: ga, as: gb || ga }]; B.updateChat(cur.id, { glossary: cur.glossary }).catch(() => {}); }
      toast("✓"); }; }); }

// 📝 תיקון / הערה על הודעה של הצד השני
function corrSheet(m) { const c0 = m.meta?.corr || {};
  sheet(`<h2>📝 ${esc(T("correct"))}</h2><p class="s">${esc(T("correctSub"))}</p>
    <div class="f"><label>${esc(T("correctText"))}</label><textarea class="in" id="crt">${esc(c0.text || m.text)}</textarea></div>
    <div class="f"><label>${esc(T("noteLabel"))}</label><input class="in" id="crn" value="${esc(c0.note || "")}"></div>
    <button class="btn grad" id="crs">${esc(T("save"))}</button>${m.meta?.corr ? `<button class="btn alt" id="crx">${esc(T("removeCorr"))}</button>` : ""}`, () => {
    $("#crs").onclick = async () => { const text = $("#crt").value.trim(), note = $("#crn").value.trim(); closeSheet();
      m.meta = { ...(m.meta || {}), corr: { by: me.name, text, note } }; renderMsgs(); try { await B.updateMessage(m.id, { meta: m.meta }); } catch (e) { toast(errT(e)); } };
    $("#crx") && ($("#crx").onclick = async () => { closeSheet(); const meta = { ...(m.meta || {}) }; delete meta.corr; m.meta = meta; renderMsgs(); B.updateMessage(m.id, { meta }).catch(() => {}); }); }); }

// 🔍 לחיצה על מילה
function wordSheet(m, txt) { const src = m.text || txt || ""; const words = [...new Set(src.split(/[\s,.!?;:"'()\[\]{}«»“”…]+/).filter(w => w.length > 1))].slice(0, 60);
  sheet(`<h2>🔍 ${esc(T("wordLookup"))}</h2><p class="s">${esc(T("wordPick"))}</p><div class="chips wordchips">${words.map(w => `<button data-w="${esc(w)}">${esc(w)}</button>`).join("")}</div><div id="wdr"></div>`, o => {
    o.querySelector(".wordchips").onclick = async e => { const b = e.target.closest("[data-w]"); if (!b) return; const w = b.dataset.w; const box = $("#wdr");
      box.innerHTML = `<p style="text-align:center"><span class="spin"></span></p>`;
      try { const r = await B.ai("word", { word: w, sentence: src, lang: me.lang, context: cur?.context });
        box.innerHTML = `<div class="wcard"><h3>${esc(w)} <small>🗣️ ${esc(r.translit || "")}</small></h3><p>${esc(r.meaning || "")}</p>
          ${(r.alternatives || []).length ? `<div class="mut">${esc(T("alternatives"))}:</div><div class="chips">${r.alternatives.map(a => `<span class="chip">${esc(a)}</span>`).join("")}</div>` : ""}
          ${r.example ? `<div class="mut" style="margin-top:6px">${esc(T("example"))}: ${esc(r.example)}</div>` : ""}
          <div style="display:flex;gap:6px;margin-top:10px"><button class="btn alt" style="margin:0" id="wsay">🔊</button><button class="btn grad" style="margin:0" id="wsv">📚 ${esc(T("saveWord"))}</button></div></div>`;
        $("#wsay").onclick = () => speak(w, m.src_lang || me.lang);
        $("#wsv").onclick = () => { const ws = ls.get("words", []); if (!ws.some(x => x.w === w)) ws.unshift({ id: rid(), w, meaning: r.meaning, translit: r.translit, lang: m.src_lang || "", ex: r.example || "", ts: Date.now(), ok: 0 });
          ls.set("words", ws.slice(0, 500)); toast("📚 ✓"); };
      } catch { box.innerHTML = `<div class="warnbox">${esc(T("error"))}</div>`; } }; }); }

// 📚 המילים שלי + תרגול
function renderWords() { const ws = ls.get("words", []);
  $("#app").innerHTML = topBar(T("myWords")) + `<div class="scroll" style="padding:10px 14px">
    <p class="s" style="color:var(--mut)">${esc(T("myWordsSub"))}</p>
    ${ws.length ? `<button class="btn grad" id="wpr">🎯 ${esc(T("practice"))} (${ws.length})</button>` : ""}
    ${ws.map(x => `<div class="row" style="border-radius:14px;margin-bottom:6px"><div class="grow"><div class="t1"><b>${esc(x.w)}</b><small>${esc(x.translit || "")}</small></div><div class="t2" style="white-space:normal">${esc(x.meaning || "")}</div></div>
      <button class="ib" style="color:var(--brand)" data-say="${x.id}">🔊</button><button class="ib" style="color:var(--mut)" data-del="${x.id}">✕</button></div>`).join("") || `<div class="empty">${esc(T("noWords"))}</div>`}</div>`;
  bindBack();
  $(".scroll").onclick = e => { const s = e.target.closest("[data-say]"), d = e.target.closest("[data-del]");
    if (s) { const x = ws.find(y => y.id === s.dataset.say); speak(x.w, x.lang || "en"); }
    if (d) { ls.set("words", ws.filter(y => y.id !== d.dataset.del)); renderWords(); }
    if (e.target.closest("#wpr")) practice(); }; }
function practice() { const ws = ls.get("words", []); if (!ws.length) return; let i = 0; const order = ws.slice().sort((a, b) => (a.ok || 0) - (b.ok || 0) || Math.random() - .5).slice(0, 15);
  const show = (rev) => { const x = order[i]; if (!x) { closeSheet(); return toast("🎉 " + T("practiceDone")); }
    sheet(`<h2>🎯 ${esc(T("practice"))} ${i + 1}/${order.length}</h2><div class="flash" id="fl"><div class="fw">${esc(x.w)}</div>${rev ? `<div class="fm">${esc(x.meaning || "")}</div><div class="mut">${esc(x.translit || "")}</div>` : `<div class="mut">${esc(T("tapReveal"))}</div>`}</div>
      ${rev ? `<div style="display:flex;gap:6px"><button class="btn alt" style="margin:0" id="fno">❌ ${esc(T("notYet"))}</button><button class="btn grad" style="margin:0" id="fyes">✅ ${esc(T("knewIt"))}</button></div>` : ""}`, () => {
      $("#fl").onclick = () => { speak(x.w, x.lang || "en"); if (!rev) show(true); };
      $("#fyes") && ($("#fyes").onclick = () => { const all = ls.get("words", []); const y = all.find(z => z.id === x.id); if (y) { y.ok = (y.ok || 0) + 1; ls.set("words", all); } i++; show(false); });
      $("#fno") && ($("#fno").onclick = () => { i++; show(false); }); }); };
  show(false); }
function wordOfDay() { const ws = ls.get("words", []); if (!ws.length) return ""; const day = new Date().toDateString(); if (ls.get("wodx", "") === day) return "";
  const x = ws[Math.floor(Date.now() / 864e5) % ws.length];
  return `<div class="pushcard" id="wod"><span class="pi">📚</span><div class="grow"><b>${esc(T("wordOfDay"))}: ${esc(x.w)}</b><small>${esc(x.meaning || "")}</small></div><button class="pdx" onclick="event.stopPropagation();ls.set('wodx','${day}');this.parentNode.remove()">✕</button></div>`; }

// 🌐 תצוגת תרגום לשיחה + קול הקראה
function trDisplaySheet() { const p = chatPref(cur.id);
  const vs = ("speechSynthesis" in window ? speechSynthesis.getVoices() : []).filter(v => v.lang.toLowerCase().startsWith(me.lang));
  sheet(`<h2>🌐 ${esc(T("trDisplay"))}</h2><div class="menu" id="tdm">
    ${[["tr", "🌐", T("modeTr")], ["both", "🔁", T("modeBoth")], ["off", "🚫", T("modeOff")]].map(([k, e, l]) => `<button data-md="${k}" class="${(k === "off" ? !p.auto : p.auto && p.mode === k) ? "on" : ""}"><span class="e">${e}</span>${esc(l)}</button>`).join("")}</div>
    <h3 style="margin:14px 0 4px">🔊 ${esc(T("ttsTitle"))}</h3>
    <div class="f"><label>${esc(T("ttsRate"))}: <b id="trv">${p.rate}</b></label><input type="range" id="trr" min="0.5" max="1.6" step="0.1" value="${p.rate}" style="width:100%"></div>
    ${vs.length ? `<div class="f"><label>${esc(T("ttsVoice"))}</label><select class="in" id="tvc"><option value="">${esc(T("auto"))}</option>${vs.map(v => `<option ${v.name === p.voice ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select></div>` : ""}
    ${gvHtml()}<button class="btn alt" id="ttest">🔊 ${esc(T("test"))}</button>`, () => {
    $("#tdm").onclick = e => { const b = e.target.closest("[data-md]"); if (!b) return; const k = b.dataset.md;
      setChatPref(cur.id, k === "off" ? { auto: false } : { auto: true, mode: k }); closeSheet(); st.aiQ.clear(); renderMsgs(); toast("✓"); };
    $("#trr").oninput = e => { $("#trv").textContent = e.target.value; setChatPref(cur.id, { rate: +e.target.value }); };
    $("#tvc") && ($("#tvc").onchange = e => setChatPref(cur.id, { voice: e.target.value }));
    $("#ttest").onclick = () => sayIt(T("hello", { name: me.name }), me.lang); }); }

// 📤 ייצוא שיחה לקובץ
function exportChat() { const c = cur; const lines = [`ChatTranslate — ${chatTitle(c)}`, ""];
  msgs.forEach(m => { const who = m.sender_id === me.id ? me.name : nameOf(c.members.find(x => x.user_id === m.sender_id));
    const t = new Date(m.created_at).toLocaleString(uiLang); const tr = msgText(m, c);
    lines.push(`[${t}] ${who}: ${m.text || (m.kind === "image" ? "📷" : m.kind === "voice" ? "🎤" : m.kind === "file" ? "📄 " + (m.meta?.name || "") : m.kind === "location" ? "📍" : "")}`);
    if (tr && tr !== m.text) lines.push(`      ↳ ${tr}`);
    const others1 = targetLangs(c).filter(l => l !== me.lang); if (m.sender_id === me.id) others1.forEach(l => m.translations?.[l] && lines.push(`      ↳ (${langName(l)}) ${m.translations[l]}`)); });
  const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/plain;charset=utf-8" }); const name = `chat-${chatTitle(c).replace(/[^\p{L}\p{N}]+/gu, "_")}.txt`;
  const file = new File([blob], name, { type: "text/plain" });
  if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).catch(() => {});
  else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); } }

// 🎙️ מתמלל: הדיבור נכתב בתיבה תוך כדי דיבור, נעול על השפה של המשתמש בלבד.
// עדיפות לזיהוי הדיבור של המכשיר (מהיר, מילה אחרי מילה). אם אין, מקליטים ושולחים לתמלול עם הוראה לשפה אחת בלבד.
const DICT = { R: null, sr: null };
const srLang = l => ({ he: "he-IL", en: "en-US", ar: "ar-IL", ru: "ru-RU", yi: "he-IL", th: "th-TH", zh: "zh-CN", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT", pt: "pt-BR", uk: "uk-UA", am: "am-ET", tr: "tr-TR", fa: "fa-IR", hi: "hi-IN", ja: "ja-JP", ko: "ko-KR" })[l] || l;
const onlyLang = l => `The speaker speaks ONLY ${langName(l)} (${l}). Transcribe exactly what was said, word for word, in ${langName(l)} only, in its normal script. Never translate, never output any other language, even if a word sounds similar to another language.`;
function dictStop(btn) { DICT.sr = null; btn?.classList.remove("rec"); const t = $("#tx"); if (t) { t.dispatchEvent(new Event("input")); t.focus(); } }
// אחרי שעוצרים: ההקלטה המלאה נשלחת לתמלול מדויק בשפה של המשתמש, והטקסט בתיבה מתחלף בגרסה המדויקת
async function dictRefine(btn, R, base, live) {
  if (!R) return dictStop(btn);
  await new Promise(res => { try { R.r.onstop = res; R.r.stop(); } catch { res(); } }); R.s.getTracks().forEach(t => t.stop());
  if (Date.now() - R.t0 < 900) return dictStop(btn);
  const tx = $("#tx"); btn?.classList.remove("rec"); if (btn) { btn.disabled = true; btn.classList.add("busy"); }
  const old = tx?.placeholder; if (tx) { tx.readOnly = true; tx.classList.add("refining"); }
  try { const r = await B.ai("voice", { ...(await audioForAi(new Blob(R.chunks, { type: R.mime }))), targets: [], src_hint: me.lang, lang: me.lang, force_lang: me.lang, context: onlyLang(me.lang) + (cur?.context ? " Topic: " + cur.context : ""), glossary: cur?.glossary });
    const text = (r.transcript || "").trim(); const t2 = $("#tx");
    if (text && !wrongLang(text, r.src_lang) && t2 && t2.value.trim() === (base + live).trim()) t2.value = base + text; }
  catch (e) { console.error(e); }
  const t3 = $("#tx"); if (t3) { t3.readOnly = false; t3.classList.remove("refining"); if (old) t3.placeholder = old; }
  const b2 = $("#dct"); if (b2) { b2.disabled = false; b2.classList.remove("busy"); } dictStop(b2);
}
const isPhone = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
// הזיהוי של המכשיר נכשל? עובדים מול השרת ליממה, ואז מנסים שוב
const srBlocked = () => Date.now() - (+ls.get("dictServerAt", 0) || 0) < 864e5;
// בטלפון אותו משפט חוזר כמה פעמים, כל פעם ארוך יותר ("שלום", "שלום מה", "שלום מה שלומך") — שומרים רק את הגרסה האחרונה
function mergeSpeech(results) { const norm = x => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(); const out = [];
  for (const x of results) { const t = (x[0]?.transcript || "").trim(); if (!t) continue; const p = out[out.length - 1], a = norm(t), b = p && norm(p);
    if (p && (a === b || a.startsWith(b + " ") || (isPhone() && a.startsWith(b)))) out[out.length - 1] = t; else if (p && isPhone() && (b.startsWith(a + " ") || b.endsWith(" " + a))) continue; else out.push(t); }
  return out.join(" "); }
async function toggleDictation() {
  const btn = $("#dct");
  if (DICT.sr) { const r = DICT.sr; DICT.sr = null; try { r.stop(); } catch {} return; }
  if (DICT.R) return dictServerStop(btn);
  if (st.rec || call) return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || srBlocked()) return dictServerStart(btn);
  const phone = isPhone(), r = new SR(); r.lang = srLang(me.lang); r.continuous = !phone; r.interimResults = true; r.maxAlternatives = 1;
  const tx = $("#tx"), base = tx && tx.value.trim() ? tx.value.trim() + " " : ""; let kept = "", live = "", got = false, empty = 0, R = null, over = false;
  const all = () => [kept, live].filter(Boolean).join(" ");
  const show = () => { const t = $("#tx"); if (!t) return; t.value = base + all(); t.style.height = "auto"; t.style.height = Math.min(t.scrollHeight, 120) + "px"; };
  const toServer = () => { over = true; DICT.sr = null; btn?.classList.remove("rec"); if (R) { try { R.r.stop(); } catch {} R.s.getTracks().forEach(t => t.stop()); } try { r.abort(); } catch {} setTimeout(() => dictServerStart($("#dct")), 250); };
  // במחשב מקליטים במקביל כדי לדייק בסוף. בטלפון רק אחד יכול להשתמש במיקרופון, ולכן שם לא מקליטים במקביל
  if (!phone) getRecorder().then(x => { if (DICT.sr === r) { R = x; R.t0 = Date.now(); R.r.start(250); } else x.s.getTracks().forEach(t => t.stop()); }).catch(() => {});
  r.onresult = e => { if (over) return; const t = mergeSpeech([...e.results]); if (!t) return; got = true; empty = 0; live = t; show(); };
  r.onerror = e => { if (over || e.error === "no-speech" || e.error === "aborted") return;
    if (!got && ["network", "service-not-allowed", "language-not-supported", "audio-capture"].includes(e.error)) { ls.set("dictServerAt", Date.now()); return toServer(); }
    if (e.error === "not-allowed") { toast(T("micError")); DICT.sr = null; } };
  r.onend = () => { if (over) return; if (live) { kept = all(); live = ""; } else empty++;
    if (DICT.sr === r) { if (!got && empty >= 2) return toServer(); // שמע פעמיים ולא קלט כלום — עוברים להקלטה רגילה
      setTimeout(() => { if (DICT.sr !== r) return; try { r.start(); } catch { DICT.sr = null; dictRefine(btn, R, base, all()); } }, phone ? 60 : 0); return; }
    over = true; dictRefine(btn, R, base, all()); };
  try { r.start(); DICT.sr = r; btn?.classList.add("rec"); toast("🎙️ " + T("speakNow"), 1800); } catch { over = true; DICT.sr = null; dictServerStart(btn); }
}
async function dictServerStart(btn) {
  try { DICT.R = await getRecorder(); DICT.R.t0 = Date.now(); DICT.R.r.start(250); btn?.classList.add("rec"); toast("🎙️ " + T("speakNow"), 2500);
    DICT.max = setTimeout(() => DICT.R && dictServerStop($("#dct")), 120000);
  } catch (e) { console.error(e); DICT.R = null; toast(T("micError")); }
}
async function dictServerStop(btn) {
  const R = DICT.R; DICT.R = null; clearTimeout(DICT.max); btn?.classList.remove("rec");
  await new Promise(res => { R.r.onstop = res; R.r.stop(); }); R.s.getTracks().forEach(t => t.stop());
  if (Date.now() - R.t0 < 700) return toast(T("tooShort"));
  const blob = new Blob(R.chunks, { type: R.mime }); const tx = $("#tx");
  if (tx) { tx.disabled = true; tx.dataset.ph = tx.placeholder; tx.placeholder = T("transcribing"); } btn && (btn.disabled = true);
  try { const r = await B.ai("voice", { ...(await audioForAi(blob)), targets: [], src_hint: me.lang, lang: me.lang, force_lang: me.lang, context: onlyLang(me.lang) + (cur?.context ? " Topic: " + cur.context : ""), glossary: cur?.glossary });
    const text = (r.transcript || "").trim(); const t2 = $("#tx");
    if (!text || wrongLang(text, r.src_lang)) toast(T("dictNone"), 3000); else if (t2) t2.value = (t2.value.trim() ? t2.value.trim() + " " : "") + text;
  } catch (e) { console.error(e); toast(T("error")); }
  const t3 = $("#tx"); if (t3) { t3.disabled = false; t3.placeholder = t3.dataset.ph || t3.placeholder; } const b2 = $("#dct"); if (b2) b2.disabled = false; dictStop(b2);
}
const startDictation = toggleDictation;

// תחום השיחה — כפתורים מוכנים לחלון ההקשר
function domainChips() { return (UI.domains || S.en.domains || []).map(d => `<button data-dom="${esc(d)}">${esc(d)}</button>`).join(""); }
function bindDomainChips() { const el = $("#dch"); if (!el) return; el.onclick = e => { const b = e.target.closest("[data-dom]"); if (!b) return; const cx = $("#cx");
  const add = T("domainPrefix") + " " + b.dataset.dom; if (!cx.value.includes(add)) cx.value = (cx.value ? cx.value.trim() + ". " : "") + add; }; }

// 📖 ספר ביטויים לפי מצבים
const PB = { restaurant: ["A table for two, please.", "Can I see the menu?", "Is this dish spicy?", "I am allergic to nuts.", "Water, please.", "The check, please.", "Is this kosher?", "Thank you, it was delicious."],
  doctor: ["I don't feel well.", "It hurts here.", "I have a fever.", "I need a doctor.", "Where is the pharmacy?", "I take this medicine.", "How many times a day?", "Is it serious?"],
  travel: ["Where is the bus station?", "How much is a ticket?", "Please take me to this address.", "Where is the toilet?", "I am lost.", "How far is it?", "What time does it leave?", "Can you help me?"],
  shopping: ["How much does this cost?", "Do you have a smaller size?", "Can I pay by card?", "Can I get a discount?", "I'm just looking.", "I'll take it.", "Do you have it in another color?", "Can I get a receipt?"],
  work: ["Let's start the meeting.", "When is the deadline?", "Please send me the file.", "I agree.", "I don't understand, please explain.", "Let's talk tomorrow.", "Good job!", "What is the price?"],
  emergency: ["Help!", "Call an ambulance!", "Call the police!", "There is a fire!", "I need help.", "Where is the hospital?", "My phone number is", "Please hurry."] };
function phrasebookSheet() {
  sheet(`<h2>📖 ${esc(T("phrasebook"))}</h2><div class="f"><label>${esc(T("targetLang"))}</label>${langSelect("pbl", ls.get("pbl", "en"))}</div>
    <div class="menu" id="pbs">${Object.keys(PB).map(k => `<button data-s="${k}"><span class="e">${{ restaurant: "🍽️", doctor: "🩺", travel: "🚌", shopping: "🛍️", work: "💼", emergency: "🚨" }[k]}</span>${esc(T("pb_" + k))}</button>`).join("")}</div><div id="pbr"></div>`, o => {
    $("#pbs").onclick = async e => { const b = e.target.closest("[data-s]"); if (!b) return; const tl = $("#pbl").value; ls.set("pbl", tl); const box = $("#pbr");
      box.innerHTML = `<p style="text-align:center"><span class="spin"></span></p>`;
      try { const r = await aiTranslate({ text: PB[b.dataset.s].join("\n"), src_hint: "en", targets: [...new Set([me.lang, tl])] });
        const A = String(r.translations?.[me.lang] || "").split("\n").filter(Boolean), Bt = String(r.translations?.[tl] || "").split("\n").filter(Boolean);
        box.innerHTML = Bt.map((t, i) => `<div class="row" style="border-radius:12px;margin-bottom:5px"><div class="grow"><div class="t1" style="font-weight:600">${esc(t)}</div><div class="t2" style="white-space:normal">${esc(A[i] || "")}</div></div>
          <button class="ib" style="color:var(--brand)" data-ps="${i}">🔊</button><button class="ib" style="color:var(--brand)" data-pk="${i}">⭐</button></div>`).join("");
        box.onclick = ev => { const s = ev.target.closest("[data-ps]"), k = ev.target.closest("[data-pk]");
          if (s) speak(Bt[+s.dataset.ps], tl);
          if (k) { const ph = ls.get("phrases", []); ph.unshift({ id: rid(), a: A[+k.dataset.pk] || "", al: me.lang, b: Bt[+k.dataset.pk], bl: tl }); ls.set("phrases", ph.slice(0, 300)); toast(T("starred")); } };
      } catch { box.innerHTML = `<div class="warnbox">${esc(T("error"))}</div>`; } }; }); }

// 💱 המרת מטבע ויחידות מידה בתוך ההודעה
const CURSYM = { "$": "USD", "€": "EUR", "£": "GBP", "₪": "ILS", "¥": "JPY", "₽": "RUB", "฿": "THB", "₹": "INR" };
const LANGCUR = { he: "ILS", en: "USD", ru: "RUB", th: "THB", fr: "EUR", de: "EUR", es: "EUR", it: "EUR", nl: "EUR", pt: "EUR", ja: "JPY", zh: "CNY", hi: "INR", ar: "USD", uk: "UAH", pl: "PLN", tr: "TRY", ko: "KRW", ro: "RON", hu: "HUF", cs: "CZK", sv: "SEK", fil: "PHP", tl: "PHP", id: "IDR", vi: "VND", am: "USD" };
let RATES = ls.get("rates", null), ratesLoading = false;
function loadRates() { if (ratesLoading || (RATES && Date.now() - RATES.t < 12 * 36e5)) return; ratesLoading = true;
  fetch("https://api.frankfurter.app/latest?from=USD").then(r => r.json()).then(j => { RATES = { t: Date.now(), r: { USD: 1, ...j.rates } }; ls.set("rates", RATES); renderMsgs(); }).catch(() => {}).finally(() => ratesLoading = false); }
function convLine(text) { if (!text || !me) return ""; const out = []; const to = LANGCUR[me.lang] || "USD";
  const num = s => +String(s).replace(/,(?=\d{3}\b)/g, "").replace(",", ".");
  const mm = text.match(/([$€£₪¥₽฿₹])\s?(\d[\d,.]*)|(\d[\d,.]*)\s?(USD|EUR|GBP|ILS|NIS|JPY|RUB|THB|INR|dollars?|euros?|ש"ח|שקל(?:ים)?)/i);
  if (mm) { let from = mm[1] ? CURSYM[mm[1]] : String(mm[4]).toUpperCase(); const v = num(mm[2] || mm[3]);
    if (/^DOLLAR/.test(from)) from = "USD"; if (/^EURO/.test(from)) from = "EUR"; if (from === "NIS" || /ש"ח|שקל/.test(mm[4] || "")) from = "ILS";
    if (from && from !== to && v) { if (!RATES) loadRates(); else if (RATES.r[from] && RATES.r[to]) { const x = v / RATES.r[from] * RATES.r[to];
      out.push(`${v.toLocaleString(uiLang)} ${from} ≈ ${x.toLocaleString(uiLang, { maximumFractionDigits: x < 10 ? 2 : 0 })} ${to}`); } } }
  const U = [[/(\d[\d.]*)\s?(miles?|mi)\b/i, 1.609, "km"], [/(\d[\d.]*)\s?(lbs?|pounds)\b/i, .4536, "kg"], [/(\d[\d.]*)\s?(feet|ft)\b/i, .3048, "m"], [/(\d[\d.]*)\s?(inch(?:es)?|in)\b/i, 2.54, "cm"], [/(\d[\d.]*)\s?(gallons?|gal)\b/i, 3.785, "L"], [/(\d[\d.]*)\s?(oz|ounces?)\b/i, 28.35, "g"]];
  for (const [re, f, u] of U) { const x = text.match(re); if (x) out.push(`${x[1]} ${x[2]} ≈ ${(+x[1] * f).toLocaleString(uiLang, { maximumFractionDigits: 1 })} ${u}`); }
  const tf = text.match(/(-?\d[\d.]*)\s?°\s?F\b/i); if (tf) out.push(`${tf[1]}°F ≈ ${Math.round((+tf[1] - 32) * 5 / 9)}°C`);
  return out.join(" · "); }

/* ---------- הפעלה ---------- */
function rerender() {
  if (!me) return;
  if (view !== "chat" && view !== "f2f") B.leaveTyping(); if (view !== "lecture" && st.lect) leaveLecture();
  ({ home: renderHome, chat: () => cur ? renderChat() : renderHome(), settings: renderSettings, help: renderHelp, phrases: renderPhrases,
     broadcast: renderBroadcast, docs: renderDocs, cam: renderCam, scan: renderScan, f2f: renderF2F, admin: renderAdmin, info: renderInfo, words: renderWords, vsub: renderVsub, lecture: renderLecture, clock: renderClock, names: renderNames }[view] || renderHome)();
}

// ===== שיחות קול מתורגמות (WebRTC + כתוביות מתורגמות) =====
// אם הרשת חוסמת חיבור ישיר בין המכשירים, השיחה עוברת לבד לקול דרך השרת (relay) ולא נופלת.
const CALL_ICE = [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }];
const CALL_T = { ring: 60000, connect: 12000, retry: 3000, lost: 25000 };
let call = null;
const endedCalls = new Set();
const newAc = () => { try { const ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume?.().catch?.(() => {}); return ac; } catch { return null; } };
const fmtDur = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function callLabel(m) { const r = callLabel0(m); return m.meta?.call?.video ? r.replace("📞", "🎥") : r; }
function callLabel0(m) { const k = m.meta?.call || {}, out = m.sender_id === me.id;
  if (k.group) return `📞 ${T("groupCall")}` + (groupCallOpen(m) ? " · " + T("groupCallOpen") : k.st === "done" ? " · " + fmtDur(k.dur || 0) : "");
  if (k.st === "done") return `📞 ${T(out ? "callOut" : "callIn")} · ${fmtDur(k.dur || 0)}`;
  if (k.st === "declined") return `📞 ${T("callDeclined")}`;
  if (k.st === "missed" || k.st === "ring") return `📞 ${T(out ? "callNoAnswer" : "callMissed")}`;
  return "📞 " + T("voiceCall"); }
function listenRings() { if (DEMO || !me?.id || st.ringCh) return; st.ringCh = B.callCh("ring-" + me.id, onRing); }
function onRing(d) {
  if (d.t !== "ring" || !d.callId || endedCalls.has(d.callId)) return;
  if (call) { if (call.id !== d.callId) { endedCalls.add(d.callId); const ch = B.callCh("call-" + d.callId, () => {}); ch.send({ t: "busy" }); setTimeout(() => ch.close(), 3000); } return; }
  const k = call = { id: d.callId, incoming: true, video: !!d.video, peer: { id: d.from, name: d.name, lang: d.lang }, chatId: d.chatId, caps: [], state: "ringing", tts: !d.video };
  if (d.group) { k.group = true; k.video = false; k.title = d.title; k.members = new Map([[d.from, { name: d.name, lang: d.lang, t: Date.now() }]]); }
  k.ch = B.callCh("call-" + d.callId, onSig); ringTone(true); vibrate([400, 200, 400, 200, 400]); renderCall(); ringNotify(k);
  k.noAns = setTimeout(() => { if (call === k && k.state === "ringing") endCall(false, true); }, CALL_T.ring);
}
// האפליקציה פתוחה ברקע — מקפיצים התראה על שיחה נכנסת
async function ringNotify(k) {
  if (!document.hidden || !("Notification" in window) || Notification.permission !== "granted") return;
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (call !== k) return;
    await reg?.showNotification("📞 " + (k.peer.name || ""), { body: k.group ? T("incomingGroup") + " " + (k.title || "") : T(k.video ? "incomingVideo" : "incomingCall"), icon: "icon-192.png", tag: "call-" + k.id, requireInteraction: true, data: { call: 1 } }); } catch {}
}
const callMedia = video => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: video ? { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } } : false });
// פותח מיקרופון (ומצלמה) לשיחה. מחזיר false אם השיחה נגמרה בזמן שחיכינו לאישור
async function openCallMedia(k) {
  let s = null; try { s = await callMedia(k.video); } catch (e) { console.error(e); if (k.video) { try { s = await callMedia(false); k.camOff = true; } catch {} } }
  if (call !== k) { s?.getTracks().forEach(t => t.stop()); return false; }
  if (!s) { toast(T("micError")); endCall(true); return false; }
  k.stream = s; if (k.muted) s.getAudioTracks().forEach(t => t.enabled = false); return true;
}
async function startCall(video = false) {
  const c = cur; if (!c || c.kind !== "direct") return; if (call) return toast(T("callBusy"));
  const o = others(c)[0]; if (!o) return;
  const k = call = { id: rid(), incoming: false, video: !!video, peer: { id: o.user_id, name: chatTitle(c), lang: o.lang || "en" }, chatId: c.id, caps: [], state: "calling", tts: !video, ac: newAc() };
  renderCall(); if (!await openCallMedia(k)) return;
  renderCall(); keepAwake(k);
  if (DEMO) return demoCall();
  k.ch = B.callCh("call-" + k.id, onSig);
  const ring = k.ringOut = B.callCh("ring-" + o.user_id, () => {});
  const send = () => { if (call === k && k.state === "calling") ring.send({ t: "ring", callId: k.id, from: me.id, name: me.name, lang: me.lang, chatId: c.id, video: !!k.video }); };
  send(); k.ringT = setInterval(send, 2500); ringTone(true, true);
  k.noAns = setTimeout(() => { if (call === k && k.state === "calling") { toast(T("callNoAnswer")); endCall(true, false, "missed"); } }, CALL_T.ring);
  try { const m = await B.sendMessage({ chat_id: c.id, kind: "text", text: "📞", src_lang: me.lang, translations: {}, meta: { call: { id: k.id, st: "ring", video: k.video } } });
    k.msg = m; addMsg(m); if (call !== k) saveCallMsg(k); } catch (e) { console.error(e); }
}
function newPc(k) {
  const pc = new RTCPeerConnection({ iceServers: CALL_ICE }); k.pc = pc; k.iceQ ||= [];
  k.stream.getTracks().forEach(t => pc.addTrack(t, k.stream));
  pc.onicecandidate = e => { if (e.candidate && call === k) k.ch.send({ t: "ice", c: e.candidate.toJSON() }); };
  pc.ontrack = e => { if (call !== k || k.relay) return; k.remote = e.streams[0]; attachRemote(k); };
  pc.onconnectionstatechange = () => { if (call !== k || k.relay) return; const s = pc.connectionState;
    if (s === "connected") { clearTimeout(k.relayT); clearTimeout(k.restartT); k.relayT = k.restartT = null; k.weak = false; k.t0 ? renderCall() : callConnected(); }
    else if (s === "disconnected" || s === "failed") { if (k.t0 && !k.weak) { k.weak = true; renderCall(); }
      if (!k.incoming && !k.restartT) k.restartT = setTimeout(() => restartIce(k), s === "failed" ? 0 : CALL_T.retry);
      armRelay(k); } };
  return pc;
}
async function restartIce(k) { if (call !== k || k.relay || !k.pc) return;
  try { await k.pc.setLocalDescription(await k.pc.createOffer({ iceRestart: true })); k.ch.send({ t: "offer", sdp: k.pc.localDescription.toJSON() }); } catch (e) { console.error(e); } }
function armRelay(k) { if (!k.relayT) k.relayT = setTimeout(() => goRelay(k, true), CALL_T.connect); }
function attachRemote(k) { if (!k.remote) return; for (const el of [$("#callau"), $("#callrv")]) if (el && el.srcObject !== k.remote) { el.srcObject = k.remote; el.play().catch(() => {}); } callVol(k); }
async function onSig(d) {
  const k = call; if (!k) return; k.heard = Date.now(); if (k.group) return onGroupSig(k, d);
  if (lvSig(k, d)) return;
  try {
    if (d.t === "spk") { setWait(k, "peer", d.on, k.peer.name); return; }
    if (d.t === "accept") {
      if (k.incoming) { if (k.state === "ringing") endCall(false, true); return; } // ענו ממכשיר אחר שלי
      if (k.pc) { if (k.pc.localDescription && !k.pc.remoteDescription) k.ch.send({ t: "offer", sdp: k.pc.localDescription.toJSON() }); return; }
      clearInterval(k.ringT); clearTimeout(k.noAns); ringTone(false); k.peer.lang = d.lang || k.peer.lang; k.state = "connecting"; renderCall(); armRelay(k);
      const pc = newPc(k); await pc.setLocalDescription(await pc.createOffer()); k.ch.send({ t: "offer", sdp: pc.localDescription.toJSON() }); }
    else if (d.t === "offer" && k.incoming && k.stream && !k.relay) { const pc = k.pc || newPc(k); await pc.setRemoteDescription(d.sdp);
      for (const c of k.iceQ.splice(0)) await pc.addIceCandidate(c).catch(() => {});
      await pc.setLocalDescription(await pc.createAnswer()); k.ch.send({ t: "answer", sdp: pc.localDescription.toJSON() }); }
    else if (d.t === "answer" && k.pc && k.pc.signalingState === "have-local-offer") { await k.pc.setRemoteDescription(d.sdp); for (const c of k.iceQ.splice(0)) await k.pc.addIceCandidate(c).catch(() => {}); }
    else if (d.t === "ice") { if (k.pc?.remoteDescription) await k.pc.addIceCandidate(d.c).catch(() => {}); else (k.iceQ ||= []).push(d.c); }
    else if (d.t === "relay") goRelay(k, false);
    else if (d.t === "au") { if (!k.relay) goRelay(k, false); playRelay(k, d); }
    else if (d.t === "decline") { toast(T("callDeclined")); endCall(false, false, "declined"); }
    else if (d.t === "busy" && k.state === "calling") { toast(T("callPeerBusy")); endCall(false, false, "missed"); }
    else if (d.t === "bye") endCall(false);
    else if (d.t === "cap") { addCap({ who: "them", o: d.o, tr: d.tr }); if (k.tts && d.tr) sayInCall(k, d.tr); }
  } catch (e) { console.error(e); }
}
async function acceptCall() {
  const k = call; if (!k || k.state !== "ringing") return; k.ac = newAc(); ringTone(false); vibrate(0); clearTimeout(k.noAns); k.state = "connecting"; renderCall();
  if (!await openCallMedia(k)) return;
  if (k.group) { keepAwake(k); return goGroup(k); }
  renderCall(); keepAwake(k); newPc(k); armRelay(k);
  const send = () => k.ch.send({ t: "accept", lang: me.lang }); send();
  k.accT = setInterval(() => { if (call !== k || k.relay || k.pc?.remoteDescription) return clearInterval(k.accT); send(); }, 2500);
}
function declineCall() { if (!call) return; if (call.group) return endCall(false, true); call.ch?.send({ t: "decline" }); endCall(false); }
function callConnected() {
  const k = call; if (!k || k.t0) return; k.t0 = Date.now(); k.state = "live"; ringTone(false); renderCall();
  k.spkT = setInterval(() => speakSignal(k), 200);
  k.tick = setInterval(() => { const el = $("#calltm"); if (el && call === k) el.textContent = fmtDur((Date.now() - k.t0) / 1000); callVol(k); }, 300);
  startVad(k); lvAsk(k);
}
// ----- קול דרך השרת -----
function goRelay(k, tell) {
  if (call !== k || k.relay || !k.stream) return; k.relay = true; k.weak = false; [k.relayT, k.restartT].forEach(clearTimeout); clearInterval(k.accT);
  if (tell) k.ch.send({ t: "relay" });
  try { k.pc?.close(); } catch {} k.pc = null; k.remote = null;
  if (k.video) { k.video = false; k.stream.getVideoTracks().forEach(t => { t.stop(); k.stream.removeTrack(t); }); k.tts = true; toast(T("callNoVideo"), 4000); }
  k.ac ||= newAc(); if (k.ac) { k.ac.resume?.().catch?.(() => {}); k.out = k.ac.createMediaStreamDestination(); k.remote = k.out.stream; k.playAt = 0; }
  k.heard = Date.now();
  k.hb = setInterval(() => { if (call !== k) return clearInterval(k.hb); if (k.group) return groupBeat(k); k.ch.send({ t: "hb" }); if (Date.now() - k.heard > CALL_T.lost) { toast(T("callLost"), 4000); endCall(true); } }, 5000);
  if (k.t0) renderCall(); else callConnected();
}
const RELAY_RATE = 8000, RELAY_LEN = 2560; // 320 אלפיות שנייה בכל חבילה
const muEnc = x => { let s = Math.max(-1, Math.min(1, x)) * 32635 | 0; const sg = s < 0 ? 0x80 : 0; if (sg) s = -s; s += 132; let e = 7; for (let m = 0x4000; !(s & m) && e > 0; m >>= 1) e--; return ~(sg | e << 4 | s >> e + 3 & 15) & 255; };
const muDec = u => { u = ~u & 255; const e = u >> 4 & 7; const s = ((u & 15) << 3) + 132 << e; return (u & 128 ? 132 - s : s - 132) / 32768; };
function relaySend(k, pcm16, speaking) { // pcm16 = 16kHz
  if (!k.relay || !k.ch) { k.rbuf = null; return; }
  const b = k.rbuf ||= { d: new Uint8Array(RELAY_LEN), n: 0, prev: [], hold: 0 };
  if (speaking) b.voice = true;
  for (let i = 0; i + 1 < pcm16.length; i += 2) { b.d[b.n++] = muEnc((pcm16[i] + pcm16[i + 1]) / 2);
    if (b.n < RELAY_LEN) continue;
    const pack = btoa(String.fromCharCode(...b.d)); b.n = 0;
    if (b.voice) { if (!b.hold) b.prev.forEach(a => k.ch.send({ t: "au", u: me.id, a })); b.hold = 3; } // כולל רגע לפני תחילת הדיבור
    if (b.hold > 0) { b.hold--; k.ch.send({ t: "au", u: me.id, a: pack }); b.prev = []; } else b.prev = [...b.prev, pack].slice(-2); // שקט — לא שולחים
    b.voice = speaking; }
}
function playRelay(k, d) {
  if (!k.out || !d.a) return; const s = atob(d.a), buf = k.ac.createBuffer(1, s.length, RELAY_RATE), ch = buf.getChannelData(0); for (let i = 0; i < s.length; i++) ch[i] = muDec(s.charCodeAt(i));
  const now = k.ac.currentTime, P = k.playFrom ||= {}, u = d.u || "p"; if (!(P[u] >= now + .02)) P[u] = now + .25; if (P[u] > now + 2.5) return; // פיגור גדול — מדלגים כדי להדביק
  const n = k.ac.createBufferSource(); n.buffer = buf; n.connect(k.out); n.start(P[u]); P[u] += buf.duration; k.played = (k.played || 0) + 1;
}
// ----- הקראת התרגום בזמן השיחה: בתור, בלי לקטוע, ועם הנמכת הקול המקורי -----
function sayInCall(k, text) { (k.said ||= []).push({ t: Date.now(), text }); k.said = k.said.slice(-6); speak(text, me.lang, !(window.speechSynthesis?.speaking && window.speechSynthesis.pending)); callVol(k); }
function callVol(k) { const a = $("#callau"); if (a) { const v = k.tts && (window.speechSynthesis?.speaking || lvPlaying(k)) ? .2 : 1; if (a.volume !== v) a.volume = v; } }
// המיקרופון קלט את ההקראה של הטלפון עצמו? לא שולחים אותה חזרה
function isTtsEcho(k, text) { const w = s => String(s).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean); const a = w(text); if (!a.length) return false;
  return (k.said || []).some(x => { if (Date.now() - x.t > 25000) return false; const b = new Set(w(x.text)); return a.length > 1 && a.filter(y => b.has(y)).length / a.length >= .75; }); }
async function keepAwake(k) { try { if (call === k && !k.wl && !document.hidden) { const w = await navigator.wakeLock?.request("screen"); if (!w) return; if (call !== k) return w.release(); k.wl = w; w.addEventListener("release", () => { k.wl = null; }); } } catch {} }
document.addEventListener("visibilitychange", () => { if (call && !document.hidden) { if (call.stream) keepAwake(call); call.ac?.resume?.().catch?.(() => {}); attachRemote(call); } });
addEventListener("pagehide", e => { if (call && !e.persisted) endCall(true); });
function saveCallMsg(k) { const meta = { ...(k.msg.meta || {}), call: { id: k.id, video: !!k.msg.meta?.call?.video, ...(k.group ? { group: true } : {}), ...k.result } };
  k.msg.meta = meta; B.updateMessage(k.msg.id, { meta }).catch(() => {}); if (view === "chat") renderMsgs(); }
function endCall(notify, silent, stOverride) {
  const k = call; if (!k) return; call = null; endedCalls.add(k.id);
  if (k.group) { if (k.t0) k.ch?.send({ t: "leave", u: me.id }); else if (!k.incoming) k.ch?.send({ t: "cancel" }); } else if (notify) k.ch?.send({ t: "bye" });
  [k.spkT, k.ringT, k.tick, k.hb, k.accT].forEach(clearInterval); [k.noAns, k.relayT, k.restartT].forEach(clearTimeout); lvStop(k); ringTone(false); vibrate(0);
  { const x = k.sr; k.sr = null; try { x?.abort(); } catch {} } try { k.vad?.stop(); } catch {}
  try { k.pc?.close(); } catch {}
  k.stream?.getTracks().forEach(t => t.stop()); k.ac?.close?.().catch?.(() => {}); k.wl?.release?.().catch?.(() => {});
  navigator.serviceWorker?.getRegistration().then(r => r?.getNotifications({ tag: "call-" + k.id })).then(l => l?.forEach(n => n.close())).catch(() => {});
  setTimeout(() => { k.ch?.close(); k.ringOut?.close(); k.ringOuts?.forEach(c => c.close()); }, 1500);
  k.result = { st: stOverride || (k.t0 ? "done" : "missed"), dur: k.t0 ? Math.round((Date.now() - k.t0) / 1000) : 0 };
  if (k.msg) saveCallMsg(k);
  if (k.caps.length && k.chatId) ls.set("calllog_" + k.chatId, k.caps.slice(-200));
  window.speechSynthesis?.cancel?.(); $("#callov")?.remove(); if (!silent && k.t0) toast("📞 " + fmtDur((Date.now() - k.t0) / 1000));
  xAfterCall(k);
}
// זיהוי דיבור בצד שלי → קטע קול → תמלול ותרגום → שליחה לצד השני ככתובית
function startVad(k) {
  k.ac ||= newAc(); if (!k.ac || !k.stream) return; k.chain = Promise.resolve(); startCallSr(k);
  k.vad = speechCapture(k.stream, { ac: k.ac, isPaused: () => k.muted, noisy: () => remoteActive(k), silence: 520, softMs: 3500, maxMs: 8000, onSeg: b => { if (k.sr) { k.due = Date.now() + 3500; srWatch(k, b); } else sendSeg(b, k); },
    onRaw: (pcm, loud) => { if (loud) k.loudAt = Date.now(); relaySend(k, pcm, loud && !k.muted); const el = $("#callme"); if (el && el.classList.contains("talk") !== loud) el.classList.toggle("talk", loud); } });
}
// הצד השני מדבר עכשיו ברמקול, או שהטלפון מקריא תרגום? אז המיקרופון קולט גם את זה, ולכן נדרש קול חזק וברור יותר
function remoteActive(k) { const now = Date.now(); if (window.speechSynthesis?.speaking || lvPlaying(k)) k.remAt = now;
  if (k.remote && k.remoteOf !== k.remote) { k.remoteOf = k.remote; try { k.remAn?.disconnect(); k.remAn = k.ac.createAnalyser(); k.remAn.fftSize = 2048; k.ac.createMediaStreamSource(new MediaStream(k.remote.getAudioTracks())).connect(k.remAn); } catch { k.remAn = null; } }
  if (k.remAn) { const b = k.remBuf ||= new Float32Array(2048); k.remAn.getFloatTimeDomainData(b); let e = 0; for (const x of b) e += x * x; if (Math.sqrt(e / b.length) > .012) k.remAt = now; }
  return now - (k.remAt || 0) < 350; }
// כל אחד בשיחה נעול על השפה שבחר. טקסט שחזר בכתב של שפה אחרת הוא רעש שהמנוע "המציא", ולא מוצג
const SCRIPTS = { he: "Hebrew", yi: "Hebrew", ar: "Arabic", fa: "Arabic", ur: "Arabic", ps: "Arabic", ru: "Cyrillic", uk: "Cyrillic", bg: "Cyrillic", be: "Cyrillic", kk: "Cyrillic", mn: "Cyrillic", th: "Thai", hi: "Devanagari", ne: "Devanagari", mr: "Devanagari", am: "Ethiopic", ti: "Ethiopic", el: "Greek", ka: "Georgian", hy: "Armenian", bn: "Bengali", ta: "Tamil", te: "Telugu", my: "Myanmar", km: "Khmer", lo: "Lao", si: "Sinhala", ko: "Hangul", zh: "Han" };
const LATIN = "en es fr de it pt nl pl ro hu cs sk sv no da fi tr vi id ms tl fil sw ha yo so zu af sq hr sl et lv lt is ga ca eu".split(" ");
function wrongLang(text, src, lang = me.lang) { const l = lang.slice(0, 2), f = x => ({ iw: "he", fil: "tl" })[x] || x.slice(0, 2), a = src && f(String(src).toLowerCase()); if (a && a !== "un" && a !== f(lang) && !(["he", "yi"].includes(a) && ["he", "yi"].includes(l))) return true;
  const sc = SCRIPTS[lang] || (LATIN.includes(lang) ? "Latin" : null), all = text.match(/\p{L}/gu) || []; if (!sc) return false; if (!all.length) return !/\d/.test(text);
  return (text.match(new RegExp(`\\p{Script=${sc}}`, "gu")) || []).length / all.length < .5; }
// במחשב: זיהוי הדיבור של הדפדפן כותב תוך כדי דיבור, ורק הטקסט נשלח לתרגום — מהיר בהרבה מהקלטה ושליחה.
// בטלפון זה תופס את המיקרופון והצד השני מפסיק לשמוע, לכן שם ממשיכים עם הקלטת קטעים.
function startCallSr(k) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || DEMO || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || srBlocked()) return;
  const sr = new SR(); sr.lang = srLang(me.lang); sr.continuous = true; sr.interimResults = true; let id = null; k.srMiss = 0; k.srAt = 0;
  const go = () => { const tr = k.stream.getAudioTracks()[0]; try { sr.start(tr); } catch { sr.start(); } };
  sr.onresult = e => { if (call !== k || k.sr !== sr) return; k.srAt = Date.now(); k.srMiss = 0;
    for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i], t = x[0].transcript.trim(); if (!t) continue;
      if (!id) { id = rid(); addCap({ id, who: "me", o: t, live: true }); } else updCap(id, { o: t });
      if (x.isFinal) { const cid = id; id = null; if (k.muted || isTtsEcho(k, t)) dropCap(cid); else sendText(cid, t, k); } } };
  sr.onerror = e => { if (!["no-speech", "aborted"].includes(e.error)) k.sr = null; };
  sr.onend = () => { if (call !== k || k.sr !== sr) return; setTimeout(() => { if (call === k && k.sr === sr) try { go(); } catch { k.sr = null; } }, 150); };
  try { k.sr = sr; go(); } catch { k.sr = null; }
}
// הזיהוי של הדפדפן שותק בזמן שדיברו? שולחים את ההקלטה לשרת, ואחרי פעמיים עוברים לשרת לגמרי
function srWatch(k, b) { const t = Date.now(); setTimeout(() => { if (call !== k || (k.sr && k.srAt > t - 3000)) return; if (++k.srMiss >= 2 && k.sr) { const x = k.sr; k.sr = null; try { x.abort(); } catch {} } sendSeg(b, k); }, 1200); }
const callHist = k => k.caps.filter(c => c.o && c.o !== "…" && !c.live && !c.bad).slice(-4).map(c => ({ who: c.who === "me" ? me.name : (c.name || k.peer.name), text: c.o }));
const within = (p, ms) => Promise.race([p, sleep(ms).then(() => { throw new Error("slow"); })]);
async function callAi(k, action, body, ms) { const go = () => action === "translate" ? aiTranslate(body) : B.ai(action, body); try { return await within(go(), ms); } catch (e) { console.error(e); if (call !== k) throw e; return within(go(), ms); } }
// שומר על סדר המשפטים, אבל משפט שנתקע לא מעכב את הבאים אחריו
function inOrder(k, work, done) { const before = k.chain; work.catch(() => {}); k.chain = (async () => { await Promise.race([before, sleep(2000)]); const main = work.then(done, done.bind(null, null)); await Promise.race([main, sleep(4000)]); })(); }
const callLangs = k => k.group ? [...new Set([...k.members.values()].map(m => m.lang))].filter(l => l && l !== me.lang) : [k.peer.lang].filter(l => l !== me.lang);
// שולח את הכתובית לכולם. trs = התרגום לכל שפה שיש בשיחה
function sendCap(k, id, o, src, trs, t0) { const own = k.group ? Object.values(trs)[0] : trs[k.peer.lang] || o; updCap(id, { o, tr: own, wait: false, ms: Date.now() - t0 }); k.due = 0;
  k.ch?.send(k.group ? { t: "cap", u: me.id, name: me.name, o, lang: src, trs } : { t: "cap", o, tr: own }); }
function sendText(id, o, k) {
  if (lvPeer(k)) { k.due = 0; return updCap(id, { o, live: false, wait: false, lvw: true }); }
  const t0 = Date.now(), langs = callLangs(k); updCap(id, { o, live: false, wait: true });
  const work = !langs.length ? Promise.resolve({ translations: {} }) : callAi(k, "translate", { text: o, src_hint: me.lang, targets: langs, context: T("callCtx"), history: callHist(k) }, 8000);
  inOrder(k, work, r => { if (call !== k) return; const trs = r?.translations || {}; if (langs.length && !langs.some(l => trs[l])) { if (k.group) k.ch?.send({ t: "cap", u: me.id, name: me.name, o, lang: me.lang, trs: {} }); return updCap(id, { bad: true, wait: false, tr: "⚠️ " + T("trFailed") }); }
    sendCap(k, id, o, me.lang, trs, t0); });
}
async function sendSeg(blob, k) {
  if (call !== k) return; if (lvPeer(k)) { k.due = 0; return; } const id = rid(), t0 = Date.now(); addCap({ id, who: "me", o: "…", wait: true });
  const hist = callHist(k), langs = callLangs(k), only = `${T("callCtx")}. The speaker speaks ONLY ${langName(me.lang)} (${me.lang}); write the transcript only in ${me.lang}, in its normal script. If there is no clear human speech, return an empty transcript and do not guess.`;
  const work = (async () => { const r = await callAi(k, "voice", { ...(await audioForAi(blob)), targets: langs, src_hint: me.lang, lang: me.lang, force_lang: me.lang, context: only, history: hist }, 12000);
    const o = (r?.transcript || "").trim(); if (!o || wrongLang(o, r.src_lang) || isTtsEcho(k, o)) return { o: "" };
    const trs = { ...(r.translations || {}) }, miss = langs.filter(l => !trs[l]); if (miss.length && call === k) Object.assign(trs, (await callAi(k, "translate", { text: o, src_hint: me.lang, targets: miss, context: T("callCtx"), history: hist }, 8000).catch(() => null))?.translations || {});
    return { o, trs }; })();
  inOrder(k, work, r => { if (call !== k) return; if (!r) { k.due = 0; return updCap(id, { bad: true, wait: false, o: "⚠️ " + T("txFailed") }); } if (!r.o) { k.due = 0; return dropCap(id); }
    if (langs.length && !langs.some(l => r.trs[l])) { if (k.group) k.ch?.send({ t: "cap", u: me.id, name: me.name, o: r.o, lang: me.lang, trs: {} }); return updCap(id, { bad: true, wait: false, o: r.o, tr: "⚠️ " + T("trFailed") }); }
    sendCap(k, id, r.o, me.lang, r.trs, t0); });
}
// ===== "חכה, פלוני מדבר…" — מופיע אצל כל השאר מרגע שמתחילים לדבר ועד שהתרגום מגיע =====
const WAIT_TXT = { he: "חכה, {name} מדבר…", en: "Wait, {name} is speaking…", ru: "Подождите, говорит {name}…", uk: "Зачекайте, говорить {name}…", ar: "انتظر، {name} يتحدث…", th: "รอสักครู่ {name} กำลังพูด…", es: "Espera, {name} está hablando…", fr: "Attendez, {name} parle…", de: "Bitte warten, {name} spricht…", it: "Aspetta, {name} sta parlando…", pt: "Espere, {name} está falando…", pl: "Poczekaj, {name} mówi…", ro: "Așteaptă, {name} vorbește…", tr: "Bekleyin, {name} konuşuyor…", nl: "Wacht, {name} is aan het praten…", zh: "请稍等，{name} 正在说话…", ja: "お待ちください、{name} さんが話しています…", ko: "잠시만요, {name} 님이 말하고 있습니다…", hi: "रुकिए, {name} बोल रहे हैं…", vi: "Vui lòng chờ, {name} đang nói…", id: "Tunggu, {name} sedang berbicara…", fa: "صبر کنید، {name} در حال صحبت است…" };
const waitText = name => { const t = WAIT_TXT[me.lang] || T("callWait"); return (t.includes("{name}") ? t : S.en.callWait).replace("{name}", () => name || "…"); };
function speakSignal(k) { if (call !== k) return; const now = Date.now();
  const on = !k.muted && (now - (k.loudAt || 0) < 700 || now < (k.due || 0) || k.caps.some(c => c.who === "me" && (c.wait || c.live) && now - (c.at || c.t) < 26000));
  if (on !== !!k.spkOn || (on && now - k.spkSent > 2500)) { k.spkOn = on; k.spkSent = now; k.ch?.send({ t: "spk", on, u: me.id, name: me.name }); }
  if (k.waits) { let ch = false; for (const [u, w] of k.waits) if (now - w.t > 8000) { k.waits.delete(u); ch = true; } if (ch) drawWait(); } }
function setWait(k, u, on, name) { k.waits ||= new Map(); if (on) k.waits.set(u, { name, t: Date.now() }); else k.waits.delete(u); drawWait(); }
function drawWait() { const el = $("#callwait"); if (!el || !call) return; const n = [...(call.waits?.values() || [])].map(w => w.name).filter(Boolean); el.hidden = !n.length; const t = n.length ? n.map(waitText).join("\n") : ""; const sp = el.querySelector("span"); if (sp.textContent !== t) sp.textContent = t; }
// ===== שיחת ועידה בקבוצה: כולם באותו ערוץ, הקול עובר דרך השרת, וכל אחד מקבל כתוביות בשפה שלו =====
const groupCallOpen = m => m.meta?.call?.group && m.meta.call.st === "ring" && Date.now() - new Date(m.created_at) < 3 * 36e5;
const memberName = (k, u, name) => { const c = chats.find(x => x.id === k.chatId), m = c?.members?.find(x => x.user_id === u); return m ? nameOf(m) : name || "?"; };
function setMember(k, d) { if (!d.u || d.u === me.id) return; const is = k.members.has(d.u); k.members.set(d.u, { name: d.name || k.members.get(d.u)?.name, lang: d.lang || k.members.get(d.u)?.lang || "en", t: Date.now() }); if (!is && k.t0) toast("👋 " + memberName(k, d.u, d.name)); if (!is) drawMembers(); }
function dropMember(k, u) { if (!k.members.delete(u)) return; setWait(k, u, false); drawMembers(); if (k.t0 && !k.members.size) { toast(T("callLost")); endCall(false); } }
function drawMembers() { const el = $("#callmem"), k = call; if (!el || !k?.group) return; el.innerHTML = [...k.members].map(([u, m]) => `<span>${esc(memberName(k, u, m.name))} · ${esc(langName(m.lang))}</span>`).join(""); }
const groupHello = (k, t) => k.ch.send({ t, u: me.id, name: me.name, lang: me.lang });
function groupBeat(k) { groupHello(k, "hb"); for (const [u, m] of [...k.members]) if (Date.now() - m.t > CALL_T.lost && call === k) dropMember(k, u); }
function goGroup(k) { k.state = "connecting"; goRelay(k, false); groupHello(k, "join"); }
async function startGroupCall() {
  const c = cur; if (!c || c.kind !== "group") return; if (call) return toast(T("callBusy")); if (DEMO) return toast(T("groupCall"));
  const ac = newAc(), open = msgs.slice().reverse().find(m => groupCallOpen(m) && m.sender_id !== me.id);
  const k = call = { id: open ? open.meta.call.id : rid(), group: true, title: chatTitle(c), incoming: !!open, video: false, peer: { id: c.id, name: chatTitle(c), lang: me.lang }, members: new Map(), chatId: c.id, caps: [], state: open ? "connecting" : "calling", tts: true, ac };
  endedCalls.delete(k.id); renderCall(); if (!await openCallMedia(k)) return; keepAwake(k); k.ch = B.callCh("call-" + k.id, onSig);
  if (open) { // מצטרפים לשיחה שכבר מתקיימת. אם כבר אין בה אף אחד — פותחים חדשה
    groupHello(k, "join"); k.noAns = setTimeout(() => { if (call === k && !k.t0) { endCall(false, true); open.meta = { ...open.meta, call: { ...open.meta.call, st: "done" } }; startGroupCall(); } }, 5000); return; }
  k.ringOuts = others(c).map(o => B.callCh("ring-" + o.user_id, () => {}));
  const send = () => { if (call === k) k.ringOuts.forEach((ch, i) => { if (!k.members.has(others(c)[i].user_id)) ch.send({ t: "ring", group: true, title: k.title, callId: k.id, from: me.id, name: me.name, lang: me.lang, chatId: c.id }); }); };
  send(); k.ringT = setInterval(send, 2500); setTimeout(() => clearInterval(k.ringT), CALL_T.ring); ringTone(true, true);
  k.noAns = setTimeout(() => { if (call === k && !k.t0) { toast(T("callNoAnswer")); endCall(true, false, "missed"); } }, CALL_T.ring);
  try { const m = await B.sendMessage({ chat_id: c.id, kind: "text", text: "📞", src_lang: me.lang, translations: {}, meta: { call: { id: k.id, st: "ring", group: true } } }); k.msg = m; addMsg(m); if (call !== k) saveCallMsg(k); } catch (e) { console.error(e); }
}
function onGroupSig(k, d) {
  try {
    if (d.t === "cancel") { if (k.state === "ringing") endCall(false, true); return; }
    if (d.u === me.id) { if (d.t === "join" && k.state === "ringing") endCall(false, true); return; } // עניתי ממכשיר אחר
    if (d.t === "leave") { if (k.state === "ringing") { k.members.delete(d.u); return; } return dropMember(k, d.u); }
    if (!["join", "here", "hb"].includes(d.t) && k.members.has(d.u)) k.members.get(d.u).t = Date.now();
    if (["join", "here", "hb"].includes(d.t)) { setMember(k, d); if (k.state === "ringing") return;
      if (d.t === "join") groupHello(k, "here");
      if (!k.t0 && k.stream) { clearTimeout(k.noAns); goRelay(k, false); } return; }
    if (k.state === "ringing") return;
    if (d.t === "au") return playRelay(k, d);
    if (d.t === "spk") return setWait(k, d.u, d.on, memberName(k, d.u, d.name));
    if (d.t === "cap") return groupCap(k, d);
  } catch (e) { console.error(e); }
}
async function groupCap(k, d) {
  const name = memberName(k, d.u, d.name), same = d.lang === me.lang; let tr = same ? d.o : d.trs?.[me.lang];
  if (!tr) { const id = rid(); addCap({ id, who: "them", u: d.u, name, o: d.o, tr: "…" }); // מישהו הצטרף בדיוק עכשיו והשפה שלו עוד לא נכללה
    try { tr = (await callAi(k, "translate", { text: d.o, src_hint: d.lang, targets: [me.lang], context: T("callCtx") }, 8000))?.translations?.[me.lang]; } catch {} if (call !== k) return; updCap(id, { tr: tr || d.o }); }
  else addCap({ who: "them", u: d.u, name, o: d.o, tr });
  if (k.tts && tr && !same) sayInCall(k, tr);
}
function addCap(c) { if (!call) return; call.caps.push({ t: Date.now(), ...c }); drawCaps(); }
function updCap(id, p) { const c = call?.caps.find(x => x.id === id); if (c) { Object.assign(c, p, { at: Date.now() }); drawCaps(); } }
function dropCap(id) { if (!call) return; call.caps = call.caps.filter(x => x.id !== id); drawCaps(); }
function drawCaps() { const box = $("#callcaps"); if (!box || !call) return;
  box.innerHTML = call.caps.slice(-30).map(c => c.who === "me"
    ? `<div class="cap me"><small>${esc(T("youSaid"))}${c.ms ? ` · ⏱ ${(c.ms / 1000).toFixed(1)}` : ""}</small>${esc(c.o || "")}${c.tr && c.tr !== c.o ? `<i>→ ${esc(c.tr)}</i>` : ""}</div>`
    : `<div class="cap them">${c.name ? `<small class="capn">${esc(c.name)}</small>` : ""}<b>${esc(c.tr || c.o || "")}</b>${c.o && c.tr !== c.o ? `<i>${esc(c.o)}</i>` : ""}<button class="ib sm" data-say="${esc(c.tr || c.o || "")}">🔊</button></div>`).join("");
  box.scrollTop = box.scrollHeight; }
function renderCall() {
  if (!call) return; let o = $("#callov"); if (!o) { o = document.createElement("div"); o.id = "callov"; o.className = "callov"; document.body.appendChild(o); }
  const k = call, ring = k.incoming && k.state === "ringing";
  const stx = { ringing: T(k.group ? "incomingGroup" : k.video ? "incomingVideo" : "incomingCall"), calling: T("calling"), connecting: T("connecting"), live: "" }[k.state] || "";
  o.classList.toggle("vid", !!k.video);
  o.innerHTML = `<audio id="callau" autoplay playsinline></audio>${k.video ? `<video id="callrv" autoplay playsinline muted></video><video id="calllv" autoplay playsinline muted ${k.camOff || !k.stream ? "hidden" : ""}></video>` : ""}
    <div class="callhd"><div class="av big">${k.group ? "👥" : esc((k.peer.name || "?").trim()[0] || "?")}</div><h2>${esc((k.group ? k.title : k.peer.name) || "")}</h2>
      <div class="callst">${k.state === "live" ? `<b id="calltm">0:00</b> · ` : ""}${esc(k.weak ? T("callReconnect") : stx)} ${k.group ? (ring ? esc(k.peer.name || "") : "") : "🌐 " + esc(langName(k.peer.lang))}</div>${k.group ? `<div class="callmem" id="callmem"></div>` : k.relay ? `<div class="callst" style="font-size:13px">☁️ ${esc(T("callRelay"))}</div>` : ""}</div>
    ${k.state === "live" || k.state === "connecting" ? `<div class="callcaps" id="callcaps"></div><div class="callwait" id="callwait" role="status" aria-live="polite" hidden><i></i><span dir="auto"></span></div><div class="lvbar" id="lvbar" role="status" aria-live="assertive" hidden></div>
      <div class="callopt"><label><input type="checkbox" id="calltts" ${k.tts ? "checked" : ""}> 🔊 ${esc(T("callReadTr"))}</label>${k.group || DEMO ? "" : `<label><input type="checkbox" id="calllvx" ${prefs.liveVoice && !k.lvDead ? "checked" : ""}> 🌐 ${esc(T("lvOpt"))}</label>`}<span id="callme" class="callme">🎙️</span></div>` : `<div class="grow"></div>`}
    <div class="callbtns">${ring ? `<button class="cb no" id="cdec" aria-label="${esc(T("callDeclineBtn"))}">📞</button><button class="cb yes" id="cacc" aria-label="${esc(T("callAnswerBtn"))}">📞</button>`
      : `<button class="cb ${k.muted ? "on" : ""}" id="cmute">${k.muted ? "🔇" : "🎙️"}</button>${k.video ? `<button class="cb ${k.camOff ? "on" : ""}" id="ccam">${k.camOff ? "🚫" : "📷"}</button><button class="cb" id="cflip">🔄</button>` : ""}<button class="cb no" id="chang" aria-label="${esc(T("callHang"))}">📞</button>`}</div>`;
  attachRemote(k); lvDraw(k);
  if ($("#calllv") && k.stream) { $("#calllv").srcObject = k.stream; $("#calllv").play().catch(() => {}); }
  $("#ccam") && ($("#ccam").onclick = () => { k.camOff = !k.camOff; k.stream?.getVideoTracks().forEach(t => t.enabled = !k.camOff); renderCall(); });
  $("#cflip") && ($("#cflip").onclick = async () => { try { k.facing = k.facing === "environment" ? "user" : "environment";
    const ns = await navigator.mediaDevices.getUserMedia({ video: { facingMode: k.facing } }); const nt = ns.getVideoTracks()[0];
    const snd = k.pc?.getSenders().find(x => x.track?.kind === "video"); if (snd) await snd.replaceTrack(nt);
    k.stream.getVideoTracks().forEach(t => { t.stop(); k.stream.removeTrack(t); }); k.stream.addTrack(nt); renderCall(); } catch (e) { console.error(e); } });
  $("#cacc") && ($("#cacc").onclick = acceptCall); $("#cdec") && ($("#cdec").onclick = declineCall);
  $("#chang") && ($("#chang").onclick = () => endCall(true));
  $("#cmute") && ($("#cmute").onclick = () => { k.muted = !k.muted; k.stream?.getAudioTracks().forEach(t => t.enabled = !k.muted); renderCall(); });
  $("#calltts") && ($("#calltts").onchange = e => { k.tts = e.target.checked; if (!k.tts) { window.speechSynthesis?.cancel?.(); lvHush(k); } callVol(k); });
  $("#calllvx") && ($("#calllvx").onchange = e => { prefs.liveVoice = e.target.checked; savePrefs(); if (prefs.liveVoice) { k.lvDead = false; k.lvN = 0; k.lvAsk = true; lvAsk(k); } else { const on = !!k.lv; lvCancel(k); lvStop(k); if (on) k.ch?.send({ t: "lv", on: false }); callVol(k); } });
  o.onclick = e => { const b = e.target.closest("[data-say]"); if (b) speak(b.dataset.say, me.lang); };
  drawCaps(); drawWait(); drawMembers();
}
let ringAc = null, ringIv = null;
function ringTone(on, back) { clearInterval(ringIv); ringIv = null; if (ringAc) { ringAc.close?.(); ringAc = null; } if (!on) return;
  try { ringAc = new (window.AudioContext || window.webkitAudioContext)(); const beep = () => { if (!ringAc) return; const o = ringAc.createOscillator(), g = ringAc.createGain();
      o.frequency.value = back ? 425 : 660; g.gain.value = back ? .05 : .12; o.connect(g); g.connect(ringAc.destination); o.start(); o.stop(ringAc.currentTime + (back ? 1 : .6)); };
    beep(); ringIv = setInterval(beep, back ? 4000 : 1600); } catch {} }
function vibrate(p) { try { navigator.vibrate?.(p); } catch {} }
// הדגמה: שיחה מדומה עם כתוביות לדוגמה
function demoCall() { call.state = "connecting"; renderCall(); setTimeout(() => { if (!call) return; callConnected(); call.vad?.stop();
  const lines = [["Hello! Can you hear me?", "שלום! אתה שומע אותי?"], ["I'm calling about tomorrow's meeting.", "אני מתקשר בקשר לפגישה של מחר."], ["Is ten o'clock good for you?", "השעה עשר מתאימה לך?"]];
  lines.forEach((l, i) => setTimeout(() => { if (call) { addCap({ who: "them", o: l[0], tr: me.lang === "he" ? l[1] : l[0] }); if (call.tts) speak(me.lang === "he" ? l[1] : l[0], me.lang); } }, 1500 + i * 4000)); }, 1200); }

// ===== סרטון עם כתוביות מתורגמות =====
function renderVsub() {
  const v = st.vsub || (st.vsub = { lang: me.lang, cues: [], orig: false });
  $("#app").innerHTML = topBar(T("vsub")) + `<div class="scroll" style="padding:10px 14px">
    <p class="s" style="color:var(--mut)">${esc(T("vsubSub"))}</p>
    <div class="vbox"><video id="vv" controls playsinline ${v.url ? `src="${esc(v.url)}"` : ""}></video><div class="vcap" id="vcap"></div></div>
    <div class="vctl" style="padding:10px 0">
      <button class="btn alt" style="width:auto;margin:0" id="vpick">🎬 ${esc(T("vsubPick"))}</button>
      <select class="in" id="vl" style="flex:1;min-width:130px">${LANGS.map(([c, n]) => `<option value="${c}" ${c === v.lang ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
      <button class="btn grad" style="width:auto;margin:0" id="vgo" ${v.url && !v.busy ? "" : "disabled"}>✨ ${esc(T("vsubMake"))}</button></div>
    <div id="vprog" class="mut"></div>
    <div class="vctl" style="padding:6px 0" id="vtools" ${v.cues.length ? "" : "hidden"}>
      <label class="chip"><input type="checkbox" id="vorig" ${v.orig ? "checked" : ""}> ${esc(T("vsubOrig"))}</label>
      <label class="chip">A <input type="range" id="vsz" min="14" max="40" value="${v.size || 20}"></label>
      <button class="btn alt" style="width:auto;margin:0" id="vsrt">⬇ ${esc(T("vsubSrt"))}</button></div>
    <div id="vlist" class="vlist"></div><div style="height:60px"></div></div>
    <input type="file" id="vfile" accept="video/*,audio/*" hidden>`;
  bindBack(); const vv = $("#vv");
  $("#vpick").onclick = () => $("#vfile").click();
  $("#vfile").onchange = e => { const f = e.target.files[0]; if (!f) return; if (f.size > 400e6) return toast(T("vsubBig"), 4000);
    if (v.url?.startsWith("blob:")) URL.revokeObjectURL(v.url); Object.assign(v, { url: URL.createObjectURL(f), file: f, name: f.name, cues: [], busy: false }); renderVsub(); };
  $("#vl").onchange = e => { v.lang = e.target.value; };
  $("#vgo").onclick = () => makeSubs(v);
  $("#vorig") && ($("#vorig").onchange = e => { v.orig = e.target.checked; drawVcue(); });
  $("#vsz") && ($("#vsz").oninput = e => { v.size = +e.target.value; $("#vcap").style.fontSize = v.size + "px"; });
  $("#vsrt") && ($("#vsrt").onclick = () => { const p = n => String(n).padStart(2, "0"), f = s => `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(Math.floor(s % 60))},${String(Math.round((s % 1) * 1000)).padStart(3, "0")}`;
    const txt = v.cues.map((c, i) => `${i + 1}\n${f(c.s)} --> ${f(c.e)}\n${c.t}${v.orig && c.o ? "\n" + c.o : ""}\n`).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + txt], { type: "text/plain" })); a.download = (v.name || "video").replace(/\.[^.]+$/, "") + "." + v.lang + ".srt"; a.click(); });
  $("#vcap").style.fontSize = (v.size || 20) + "px";
  vv.ontimeupdate = drawVcue; vv.onseeked = drawVcue;
  $("#vlist").onclick = e => { const r = e.target.closest("[data-s]"); if (r) { vv.currentTime = +r.dataset.s + .05; vv.play().catch(() => {}); } };
  syncTrack(); drawVlist();
  if (v.busy) $("#vprog").textContent = v.prog || "";
}
function drawVcue() { const v = st.vsub, vv = $("#vv"), box = $("#vcap"); if (!v || !vv || !box) return; const t = vv.currentTime;
  const c = v.cues.find(x => t >= x.s && t <= x.e + .3); box.innerHTML = c ? `<span>${esc(c.t)}${v.orig && c.o ? `<small>${esc(c.o)}</small>` : ""}</span>` : "";
  document.querySelectorAll("#vlist [data-s]").forEach(r => r.classList.toggle("on", c && +r.dataset.s === c.s)); syncTrack(); }
// רצועת כתוביות אמיתית — כדי שיופיעו גם במסך מלא
function syncTrack() { const v = st.vsub, vv = $("#vv"); if (!v || !vv || !window.VTTCue) return;
  let tr = [...vv.textTracks].find(x => x.label === "ct"); if (!tr) { tr = vv.addTextTrack("subtitles", "ct", v.lang); }
  const fs = !!document.fullscreenElement || !!document.webkitFullscreenElement; tr.mode = fs ? "showing" : "hidden";
  if (tr._n !== v.cues.length || tr._o !== v.orig) { [...(tr.cues || [])].forEach(c => tr.removeCue(c)); v.cues.forEach(c => tr.addCue(new VTTCue(c.s, c.e + .3, c.t + (v.orig && c.o ? "\n" + c.o : "")))); tr._n = v.cues.length; tr._o = v.orig; } }
function drawVlist() { const v = st.vsub, box = $("#vlist"); if (!box) return; $("#vtools") && ($("#vtools").hidden = !v.cues.length);
  box.innerHTML = v.cues.map(c => `<div class="vrow" data-s="${c.s}"><small>${fmtDur(c.s)}</small><div class="grow"><b>${esc(c.t)}</b>${c.o && c.o !== c.t ? `<i>${esc(c.o)}</i>` : ""}</div></div>`).join(""); }
async function makeSubs(v) {
  if (v.busy || !v.url) return; v.busy = true; v.cues = []; const prog = s => { v.prog = s; const el = $("#vprog"); if (el) el.innerHTML = `<span class="typingdots"><i></i><i></i><i></i></span> ${esc(s)}`; };
  $("#vgo") && ($("#vgo").disabled = true); prog(T("vsubAudio"));
  try {
    const ab = v.file ? await v.file.arrayBuffer() : await (await fetch(v.url)).arrayBuffer();
    const ac = new (window.AudioContext || window.webkitAudioContext)(); const buf = await ac.decodeAudioData(ab); ac.close?.();
    const rate = 16000, off = new OfflineAudioContext(1, Math.ceil(buf.duration * rate), rate); const s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start();
    const pcm = (await off.startRendering()).getChannelData(0); const SEG = 30, n = Math.ceil(buf.duration / SEG);
    for (let i = 0; i < n; i++) {
      if (st.vsub !== v) return; prog(`${T("vsubWork")} ${i + 1}/${n}`);
      const part = pcm.subarray(i * SEG * rate, Math.min(pcm.length, (i + 1) * SEG * rate)); if (part.length < rate / 2) continue;
      let pk = 0; for (let j = 0; j < part.length; j += 50) pk = Math.max(pk, Math.abs(part[j])); if (pk < 0.01) continue;
      const data = await blobB64(pcmWav(part, rate)); let r = null;
      for (let tries = 0; tries < 3 && !r; tries++) { try { r = await B.ai("subs", { mime: "audio/wav", data, lang: v.lang }); } catch (e) { console.error(e); await sleep(2500 * (tries + 1)); } }
      (r?.lines || []).forEach(l => { const a = Math.max(0, +l.s || 0), b = Math.max(a + .8, +l.e || a + 2); if (!l.t && !l.o) return;
        v.cues.push({ s: i * SEG + Math.min(a, SEG), e: i * SEG + Math.min(b, SEG + 2), t: (l.t || l.o || "").trim(), o: (l.o || "").trim() }); });
      v.cues.sort((x, y) => x.s - y.s); drawVlist(); drawVcue();
    }
    prog(""); v.prog = ""; toast(v.cues.length ? "✅ " + T("vsubDone") : T("noText"), 3000);
  } catch (e) { console.error(e); prog(""); toast(T("vsubErr"), 4000); }
  v.busy = false; $("#vgo") && ($("#vgo").disabled = false); $("#vprog") && ($("#vprog").textContent = "");
}
function pcmWav(pcm, rate) {
  const dv = new DataView(new ArrayBuffer(44 + pcm.length * 2)); const w = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); dv.setUint32(4, 36 + pcm.length * 2, true); w(8, "WAVE"); w(12, "fmt "); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, "data"); dv.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 0x7fff, true);
  return new Blob([dv], { type: "audio/wav" });
}
document.addEventListener("click", e => { const b = e.target.closest("[data-vsub]"); if (!b) return; e.preventDefault(); e.stopPropagation();
  st.vsub = { lang: me.lang, cues: [], orig: false, url: b.dataset.vsub, name: b.dataset.vname || "video" }; nav("vsub"); }, true);
document.addEventListener("fullscreenchange", () => syncTrack());

// ===== כמה תגובות לאותה הודעה =====
const rxList = v => (v || "").split(",").filter(Boolean);

// ===== הודעה מתוזמנת =====
function schedSheet() {
  const c = cur; const d = new Date(Date.now() + 3600e3); d.setSeconds(0, 0);
  const loc = new Date(d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
  sheet(`<h2>⏰ ${esc(T("schedule"))}</h2><p class="s">${esc(T("scheduleSub"))}</p>
    <textarea class="in" id="sct" rows="3" placeholder="${esc(T("typeMsg"))}">${esc($("#tx")?.value || "")}</textarea>
    <div class="f"><label>${esc(T("sendAt"))}</label><input class="in" type="datetime-local" id="scw" value="${loc}"></div>
    <button class="btn grad" id="scs">⏰ ${esc(T("scheduleBtn"))}</button><h3 style="margin:16px 0 4px">${esc(T("scheduled"))}</h3><div id="scl"><span class="spin"></span></div>`, async () => {
    const draw = async () => { const l = await B.listSched(c.id).catch(() => []);
      $("#scl") && ($("#scl").innerHTML = l.length ? l.map(x => `<div class="row" style="border-radius:12px;margin-bottom:6px"><div class="grow"><div class="t1"><b>${esc(new Date(x.send_at).toLocaleString())}</b></div><div class="t2" style="white-space:normal">${esc(x.text)}</div></div><button class="ib" data-sdel="${x.id}">🗑️</button></div>`).join("") : `<p class="s">${esc(T("noScheduled"))}</p>`); };
    draw();
    $("#scl").onclick = async e => { const b = e.target.closest("[data-sdel]"); if (!b) return; await B.delSched(b.dataset.sdel).catch(() => toast(T("error"))); draw(); };
    $("#scs").onclick = async () => { const text = $("#sct").value.trim(), when = new Date($("#scw").value); if (!text) return need("#sct", T("writeFirst"));
      if (!(when > Date.now() + 30e3)) return toast(T("schedPast"));
      $("#scs").disabled = true; $("#scs").innerHTML = `<span class="spin"></span>`;
      try { const r = await translateOut(text, c).catch(() => ({ src_lang: me.lang, translations: {} }));
        await B.schedule({ chat_id: c.id, text, src_lang: r.src_lang || me.lang, translations: r.translations || {}, send_at: when.toISOString() });
        if ($("#tx") && $("#tx").value.trim() === text) $("#tx").value = ""; toast("⏰ " + T("schedOk") + " " + when.toLocaleString(), 3500); closeSheet();
      } catch (e) { console.error(e); toast(T("error")); $("#scs").disabled = false; $("#scs").textContent = "⏰ " + T("scheduleBtn"); } };
  });
}

// ===== סיכום שיחה כמפת חשיבה =====
async function showMindmap() {
  sheet(`<h2>🧠 ${esc(T("mindmap"))}</h2><div id="mmx"><span class="spin"></span> ${esc(T("mindmapWait"))}</div>`);
  try { const r = await B.ai("mindmap", { history: historyFor(cur, 150), lang: me.lang });
    const cols = ["#7c3aed", "#db2777", "#2563eb", "#059669", "#ea580c", "#0891b2", "#ca8a04"];
    const br = (r.branches || []).slice(0, 7);
    const html = `<div class="mm"><div class="mmc">${esc(r.center || chatTitle(cur))}</div><div class="mmb">${br.map((b, i) => `<div class="mmn" style="--c:${cols[i % cols.length]}"><b>${esc(b.title || "")}</b>${(b.items || []).slice(0, 6).map(t => `<span>${esc(t)}</span>`).join("")}</div>`).join("")}</div></div>
      <button class="btn alt" id="mmcp">📋 ${esc(T("copy"))}</button>`;
    $("#mmx") && ($("#mmx").innerHTML = html);
    $("#mmcp") && ($("#mmcp").onclick = () => { const t = `${r.center}\n` + br.map(b => `• ${b.title}\n` + (b.items || []).map(x => `   – ${x}`).join("\n")).join("\n");
      navigator.clipboard?.writeText(t).then(() => toast(T("copied"))).catch(() => {}); });
  } catch (e) { console.error(e); $("#mmx") && ($("#mmx").textContent = T("error")); }
}

// ===== הצעת שפה לפי המכשיר והאזור =====
function suggestLangs() {
  const TZ = { "Asia/Jerusalem": "he", "Asia/Tel_Aviv": "he", "Asia/Bangkok": "th", "Europe/Moscow": "ru", "Europe/Kiev": "uk", "Europe/Kyiv": "uk", "Asia/Manila": "tl", "Asia/Kolkata": "hi", "Asia/Shanghai": "zh",
    "Europe/Paris": "fr", "Europe/Berlin": "de", "Europe/Madrid": "es", "Europe/Rome": "it", "America/Mexico_City": "es", "America/Sao_Paulo": "pt", "Europe/Bucharest": "ro", "Asia/Tokyo": "ja", "Asia/Seoul": "ko",
    "Africa/Addis_Ababa": "am", "Asia/Tashkent": "uz", "Asia/Ho_Chi_Minh": "vi", "Asia/Jakarta": "id", "Europe/Istanbul": "tr", "Asia/Dubai": "ar", "Africa/Cairo": "ar", "Europe/Warsaw": "pl", "Asia/Kathmandu": "ne", "Asia/Colombo": "si" };
  const have = new Set(LANGS.map(([c]) => c)); const out = [];
  const add = l => { l = (l || "").toLowerCase().split("-")[0]; if (l === "iw") l = "he"; if (have.has(l) && !out.includes(l)) out.push(l); };
  (navigator.languages || [navigator.language]).forEach(add);
  try { add(TZ[Intl.DateTimeFormat().resolvedOptions().timeZone]); } catch {}
  return out.slice(0, 4);
}

// ===== הרצאה / כנס מתורגם — מרצה מדבר, כל מאזין מקבל כתוביות בשפה שלו =====
function leaveLecture() { const L = st.lect; if (!L) return; st.lect = null; try { L.vad?.stop(); } catch {} L.stream?.getTracks().forEach(t => t.stop()); clearInterval(L.hiT); L.ch?.close(); }
function renderLecture() {
  if (!st.lect && st.lectJoin) { const code = st.lectJoin; st.lectJoin = null; return joinLecture(code); }
  const L = st.lect;
  if (!L) {
    $("#app").innerHTML = topBar(T("lecture")) + `<div class="scroll" style="padding:12px 14px"><p class="s" style="color:var(--mut)">${esc(T("lectureSub"))}</p>
      <button class="btn grad" id="lcs">🎤 ${esc(T("lectureStart"))}</button>
      <h3 style="margin:18px 0 4px">${esc(T("lectureJoin"))}</h3><div style="display:flex;gap:6px"><input class="in" id="lcc" inputmode="numeric" maxlength="9" placeholder="123456789"><button class="btn" style="width:auto;margin:0" id="lcj">${esc(T("join"))}</button></div></div>`;
    bindBack(); $("#lcs").onclick = startLecture; $("#lcj").onclick = () => { const v = $("#lcc").value.trim(); if (v.length >= 4) joinLecture(v); else need("#lcc", T("lectureCode")); };
    return;
  }
  const link = `${APP_URL}?lecture=${L.code}`; let img = "";
  if (L.role === "host") { try { const q = qrcode(0, "M"); q.addData(link); q.make(); img = q.createDataURL(6, 6); } catch {} }
  $("#app").innerHTML = topBar(T("lecture")) + `<div class="lect">
    ${L.role === "host" ? `<div class="lhost"><img src="${img}" alt="QR"><div class="grow"><div class="s">${esc(T("lectureCode"))}</div><div class="lcode">${L.code}</div>
      <div class="s">🎤 <b>${esc(langName(me.lang))}</b> · 👥 <b id="lcn">${L.listeners?.size || 0}</b> ${esc(T("listeners"))}</div><button class="pill dark" id="lsh">📤 ${esc(T("invite"))}</button></div></div>`
    : `<div class="vctl" style="padding:8px 0"><label class="chip"><input type="checkbox" id="ltts" ${L.tts ? "checked" : ""}> 🔊 ${esc(T("callReadTr"))}</label><label class="chip">A <input type="range" id="lsz" min="16" max="44" value="${L.size || 24}"></label></div>`}
    <div class="lsegs" id="lsegs" style="--fs:${L.size || 24}px"></div>
    ${L.role === "host" ? `<div class="vctl" style="justify-content:center;padding:10px 0"><button class="cb ${L.paused ? "" : "on"}" id="lmic">${L.paused ? "🎙️" : "⏸️"}</button><button class="cb no" id="lend">■</button></div>` : ""}</div>`;
  bindBack(); drawLsegs();
  if (L.role === "host") {
    $("#lsh").onclick = async () => { const txt = T("lectureInvite", { link, code: L.code }); try { await navigator.share({ text: txt }); } catch { navigator.clipboard?.writeText(txt); toast(T("copied")); } };
    $("#lmic").onclick = () => { L.paused = !L.paused; L.stream?.getAudioTracks().forEach(t => t.enabled = !L.paused); renderLecture(); };
    $("#lend").onclick = () => { L.ch?.send({ t: "end" }); leaveLecture(); history.back(); };
  } else {
    $("#ltts").onchange = e => { L.tts = e.target.checked; if (!L.tts) speechSynthesis?.cancel?.(); };
    $("#lsz").oninput = e => { L.size = +e.target.value; $("#lsegs").style.setProperty("--fs", L.size + "px"); };
  }
  $("#lsegs").onclick = e => { const b = e.target.closest("[data-say]"); if (b) speak(b.dataset.say, L.role === "host" ? me.lang : me.lang); };
}
function drawLsegs() { const L = st.lect, box = $("#lsegs"); if (!L || !box) return;
  box.innerHTML = L.segs.length ? L.segs.slice(-60).map(x => `<div class="lseg ${x.pending ? "pend" : ""}"><b>${esc(x.tr || x.text)}</b>${x.tr && x.tr !== x.text ? `<i>${esc(x.text)}</i>` : ""}${x.tr || x.text ? `<button class="ib sm" data-say="${esc(x.tr || x.text)}">🔊</button>` : ""}</div>`).join("")
    : `<p class="s" style="text-align:center;color:var(--mut);margin-top:30px">${esc(L.role === "host" ? T("lectureSpeak") : T("lectureWait"))}</p>`;
  box.scrollTop = box.scrollHeight; }
async function startLecture() {
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch { return toast(T("micError")); }
  const code = String(1e8 + crypto.getRandomValues(new Uint32Array(1))[0] % 9e8);
  const L = st.lect = { role: "host", code, stream, segs: [], listeners: new Map(), langs: new Map() };
  L.ch = B.callCh("lecture-" + code, d => {
    if (d.t === "hi") { L.listeners.set(d.u, Date.now()); if (d.lang) L.langs.set(d.u, d.lang); for (const [u, t] of L.listeners) if (Date.now() - t > 45000) { L.listeners.delete(u); L.langs.delete(u); } $("#lcn") && ($("#lcn").textContent = L.listeners.size);
      if (d.first) L.ch.send({ t: "hist", to: d.u, segs: L.segs.filter(x => !x.pending).slice(-15).map(x => ({ id: x.id, text: x.text, lang: x.lang, trs: x.trs })) }); } });
  let chain = Promise.resolve();
  L.vad = speechCapture(stream, { isPaused: () => L.paused, silence: 900, softMs: 8000, maxMs: 18000, onSeg: blob => {
    const id = rid(), before = chain; L.segs.push({ id, text: "…", pending: true }); drawLsegs();
    // המשפטים הקודמים עוזרים למנוע להבין שמות ומילים שחוזרים
    const prev = L.segs.filter(x => !x.pending).slice(-3).map(x => ({ who: me.name, text: x.text }));
    const work = audioForAi(blob).then(a => hear({ ...a, targets: [], context: T("lectureCtx"), history: prev }, me.lang)); work.catch(() => {});
    chain = (async () => { await before; try { const r = await work, text = r.transcript, x = L.segs.find(s => s.id === id); if (!x) return;
      if (!text) { L.segs = L.segs.filter(s => s.id !== id); return drawLsegs(); }
      Object.assign(x, { text, lang: me.lang, pending: false }); drawLsegs(); const to = [...new Set([...L.langs.values()].filter(l => l.slice(0, 2) !== me.lang.slice(0, 2)))]; L.ch.send({ t: "seg", id, text, lang: me.lang, once: to });
      // תרגום אחד לכל שפה ונשלח לכולם, במקום שכל מאזין יתרגם לעצמו
      if (to.length) aiTranslate({ text, src_hint: me.lang, targets: to, context: T("lectureCtx"), history: prev }).then(r => { x.trs = r.translations || {}; L.ch.send({ t: "tr", id, trs: x.trs }); }).catch(e => { console.error(e); L.ch.send({ t: "tr", id, trs: {} }); });
    } catch (e) { console.error(e); const x = L.segs.find(s => s.id === id); if (x) Object.assign(x, { text: "⚠️ " + T("txFailed"), pending: true }); drawLsegs(); } })(); } });
  renderLecture();
}
function joinLecture(code) {
  leaveLecture(); const L = st.lect = { role: "listen", code, segs: [], tts: true, size: 24, trs: {}, wait: {} }; const u = me.id || rid();
  const add = async s => { if (L.segs.some(x => x.id === s.id)) return; const x = { ...s, pending: true }; L.segs.push(x); drawLsegs();
    let tr = s.text; if ((s.lang || "").slice(0, 2) !== me.lang.slice(0, 2)) { let got = s.trs?.[me.lang]; if (!got && s.once?.includes(me.lang)) got = L.trs[s.id] ? L.trs[s.id][me.lang] : (await new Promise(r => { L.wait[s.id] = r; setTimeout(r, 9000); }))?.[me.lang];
      if (got) tr = got; else try { const r = await aiTranslate({ text: s.text, src_hint: s.lang, targets: [me.lang], context: T("lectureCtx") }); tr = r.translations?.[me.lang] || s.text; } catch {} }
    x.tr = tr; x.pending = false; drawLsegs(); if (L.tts && st.lect === L && !s.old) speak(tr, me.lang); };
  L.ch = B.callCh("lecture-" + code, d => { if (st.lect !== L) return;
    if (d.t === "seg") add(d); else if (d.t === "tr") { L.trs[d.id] = d.trs || {}; L.wait[d.id]?.(L.trs[d.id]); } else if (d.t === "hist" && d.to === u && !L.gotHist) { L.gotHist = true; d.segs.forEach(s => add({ ...s, old: true })); }
    else if (d.t === "end") { toast(T("lectureEnded"), 4000); } });
  let first = true; const hi = () => { L.ch.send({ t: "hi", u, first, lang: me.lang }); first = false; }; setTimeout(hi, 800); L.hiT = setInterval(hi, 20000);
  if (view !== "lecture") nav("lecture"); else renderLecture();
}
// כמה הקטע דומה לקול אנושי (0 עד 1): בקול יש מחזוריות קבועה, ברעש, חבטה או רשרוש אין
function voiceness(p) { const n = p.length >> 1, x = new Float32Array(n); let m = 0; for (let i = 0; i < n; i++) { x[i] = (p[2 * i] + p[2 * i + 1]) / 2; m += x[i]; } m /= n; for (let i = 0; i < n; i++) x[i] -= m;
  let best = 0; const L = n - 115; if (L < 100) return 0; let e0 = 0; for (let i = 0; i < L; i++) e0 += x[i] * x[i]; if (e0 < 1e-9) return 0;
  for (let lag = 20; lag <= 114; lag++) { let c = 0, e = 0; for (let i = 0; i < L; i++) { c += x[i] * x[i + lag]; e += x[i + lag] * x[i + lag]; } const v = c / Math.sqrt(e0 * e + 1e-12); if (v > best) best = v; } return best; }
// זיהוי קטעי דיבור (שיחה, הרצאה). מתחיל רק כשיש קול אנושי רצוף, לא מכל רעש. שומר גם את הרגע שלפני ההתחלה, כדי שהמילה הראשונה לא תיחתך
function speechCapture(stream, { ac, isPaused, noisy, onSeg, onRaw, silence = 900, softMs = 1e9, maxMs = 12000 }) {
  const own = !ac; ac ||= newAc(); const bm = own ? boostMic(stream, ac) : null, src = ac.createMediaStreamSource(new MediaStream((bm ? bm.stream : stream).getAudioTracks())), sp = ac.createScriptProcessor(4096, 1, 1), R = 16000, ratio = ac.sampleRate / R;
  let pre = [], preN = 0, seg = null, segN = 0, voiced = 0, quiet = 0, noise = .003, pos = 0, done = false, hits = [], lastV = 1e9, cont = false;
  const flush = () => { if (!seg) return; const parts = seg, n = segN, v = voiced; seg = null; segN = voiced = quiet = 0; hits = [];
    if (v < .3 * R) return; const all = new Float32Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } onSeg(pcmWav(levelPcm(all), R)); };
  sp.onaudioprocess = e => { if (done) return; const x = e.inputBuffer.getChannelData(0); const out = []; let s = 0;
    for (; pos < x.length; pos += ratio) { const a = Math.floor(pos), b = Math.min(x.length, Math.max(a + 1, Math.floor(pos + ratio))); let t = 0; for (let i = a; i < b; i++) t += x[i]; t /= b - a; out.push(t); s += t * t; } pos -= x.length;
    const pcm = Float32Array.from(out), sec = pcm.length / R, rms = Math.sqrt(s / (pcm.length || 1));
    if (isPaused?.()) { onRaw?.(pcm, false); flush(); pre = []; preN = 0; cont = false; hits = []; return; }
    const echo = !!noisy?.(), gate = Math.max(.0035, noise * 3, echo ? .025 : 0), human = rms > gate && voiceness(pcm) > (echo ? .7 : .55);
    noise = rms < noise ? noise * .7 + rms * .3 : human ? noise : Math.min(.05, noise + (rms - noise) * .04);
    hits.push(human ? 1 : 0); if (hits.length > 6) hits.shift(); lastV = human ? 0 : lastV + sec;
    const start = hits.reduce((a, b) => a + b, 0) >= 3, active = seg ? lastV < .35 || (rms > gate * 1.2 && lastV < .7) : start;
    onRaw?.(pcm, active);
    if (!seg) { pre.push(pcm); preN += pcm.length; while (preN - pre[0].length > .85 * R) preN -= pre.shift().length;
      if (!start && !(cont && human)) { if (lastV > .4) cont = false; return; } seg = pre; segN = preN; pre = []; preN = 0; voiced = cont ? .3 * R : hits.reduce((a, b) => a + b, 0) * pcm.length; quiet = 0; cont = false; return; }
    seg.push(pcm); segN += pcm.length; if (human) voiced += pcm.length;
    if (active) quiet = 0; else quiet += pcm.length;
    if (quiet + Math.max(0, lastV - .1) * R * (active ? 0 : 1) > silence / 1000 * R) flush(); else if (segN > maxMs / 1000 * R || (segN > softMs / 1000 * R && lastV > .16)) { flush(); cont = true; } };
  const mute = ac.createGain(); mute.gain.value = 0; src.connect(sp); sp.connect(mute); mute.connect(ac.destination);
  return { stop() { if (done) return; done = true; flush(); try { src.disconnect(); sp.disconnect(); } catch {} bm?.stop(); if (own) ac.close?.().catch?.(() => {}); } };
}

// ===== מסכי היכרות בכניסה הראשונה =====
function showIntro(done) {
  const ar = document.documentElement.dir === "rtl" ? "←" : "→";
  const sl = [["✍️", "intro1t", "intro1s", ["שלום, מה שלומך?", ar, "Hello, how are you?"]], ["🌐", "intro2t", "intro2s", ["สวัสดี", "Привет", "مرحبا", "Hola"]], ["📞", "intro3t", "intro3s", ["🎤", ar, "💬"]]];
  let i = 0; const fin = () => { ls.set("introSeen", true); done(); };
  const draw = () => { const [ic, t, sub, demo] = sl[i];
    $("#app").innerHTML = `<div class="intro"><button class="iskip" id="isk">${esc(T("skip"))}</button>
      <div class="iart"><div class="iic">${ic}</div><div class="idemo">${demo.map(x => `<span>${esc(x)}</span>`).join("")}</div></div>
      <h1>${esc(T(t))}</h1><p>${esc(T(sub))}</p>
      <div class="idots">${sl.map((_, j) => `<i class="${j === i ? "on" : ""}"></i>`).join("")}</div>
      <button class="btn grad" id="inx">${esc(i < sl.length - 1 ? T("next") : T("start"))}</button></div>`;
    $("#isk").onclick = fin; $("#inx").onclick = () => { if (i < sl.length - 1) { i++; draw(); } else fin(); };
    let x0 = null; const box = $(".intro"); box.ontouchstart = e => x0 = e.touches[0].clientX;
    box.ontouchend = e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) < 50) return;
      const fwd = document.documentElement.dir === "rtl" ? dx > 0 : dx < 0; if (fwd && i < sl.length - 1) { i++; draw(); } else if (!fwd && i > 0) { i--; draw(); } }; };
  draw();
}

// ===== שעון עולמי: מה השעה אצל אנשי הקשר =====
function tzTime(tz) { try { return new Intl.DateTimeFormat(uiLang || "he", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz }).format(new Date()); } catch { return ""; } }
function tzHour(tz) { try { return +new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: tz }).format(new Date()); } catch { return 12; } }
const myTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ""; } };
function tzLabel(tz) { if (!tz || tz === myTz()) return ""; const t = tzTime(tz); if (!t) return ""; const h = tzHour(tz); return `🕐 ${T("theirTime", { t })}${h >= 22 || h < 6 ? " 🌙" : ""}`; }
function renderClock() {
  const ppl = []; const seen = new Set();
  chats.filter(c => c.kind === "direct").forEach(c => { const o = others(c)[0]; if (o && !seen.has(o.user_id)) { seen.add(o.user_id); ppl.push({ c, o }); } });
  const tz0 = myTz(); const row = (name, tz, lang, cid) => { const h = tzHour(tz), night = h >= 22 || h < 6, ok = h >= 8 && h < 21;
    return `<div class="crow" ${cid ? `data-c="${cid}"` : ""}><div class="cico">${!tz ? "🌐" : night ? "🌙" : h < 12 ? "🌅" : h < 18 ? "☀️" : "🌆"}</div><div class="grow"><b>${esc(name)}</b><small>${esc(tz ? tz.split("/").pop().replace(/_/g, " ") : T("tzUnknown"))}${lang ? " · " + esc(langName(lang)) : ""}</small></div>
      <div class="ctime"><b>${tz ? tzTime(tz) : "—"}</b><small>${tz && cid ? (ok ? "✅ " + T("goodToCall") : "😴 " + T("notNow")) : ""}</small></div></div>`; };
  $("#app").innerHTML = topBar(T("worldClock")) + `<div class="scroll" style="padding:12px 14px"><p class="s" style="color:var(--mut)">${esc(T("worldClockSub"))}</p>
    <div class="cmine">${row(T("me"), tz0, me.lang)}</div>
    ${ppl.map(({ c, o }) => row(chatTitle(c), o.timezone, o.lang, c.id)).join("") || `<div class="empty">${esc(T("noChats"))}</div>`}<div style="height:40px"></div></div>`;
  bindBack(); $(".scroll").onclick = e => { const r = e.target.closest("[data-c]"); if (r) openChat(r.dataset.c); };
  clearInterval(st.clockT); st.clockT = setInterval(() => { if (view === "clock") renderClock(); else clearInterval(st.clockT); }, 30000);
}

// ===== השם שלי בעולם — איך כותבים את השם ב-20 שפות =====
const NAME_LANGS = ["en", "ar", "ru", "th", "hi", "zh", "ja", "ko", "el", "am", "ka", "hy", "fa", "bn", "ta", "my", "km", "uk", "ur", "si"];
function renderNames() {
  const v = st.names || (st.names = { name: me.name || "", items: [] });
  $("#app").innerHTML = topBar(T("myNameWorld")) + `<div class="scroll" style="padding:12px 14px"><p class="s" style="color:var(--mut)">${esc(T("myNameWorldSub"))}</p>
    <div style="display:flex;gap:6px"><input class="in" id="nmw" value="${esc(v.name)}" placeholder="${esc(T("name"))}"><button class="btn grad" style="width:auto;margin:0" id="nmg">✨ ${esc(T("show"))}</button></div>
    <div id="nmr" class="ngrid">${v.items.map(x => `<div class="ncard"><small>${esc(langName(x.lang))}</small><b lang="${esc(x.lang)}">${esc(x.text)}</b><button class="ib sm" data-say="${esc(x.text)}" data-l="${esc(x.lang)}">🔊</button></div>`).join("")}</div>
    ${v.items.length ? `<button class="btn alt" id="nmc">📋 ${esc(T("copy"))}</button>` : ""}<div style="height:40px"></div></div>`;
  bindBack();
  $("#nmg").onclick = async () => { const n = $("#nmw").value.trim(); if (!n) return need("#nmw", T("name")); v.name = n; $("#nmr").innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:20px"><span class="morph"></span></div>`;
    try { const r = await B.ai("names", { name: n, langs: NAME_LANGS }); v.items = (r.items || []).filter(x => x.text); } catch (e) { console.error(e); toast(T("error")); } renderNames(); };
  $("#nmw").onkeydown = e => { if (e.key === "Enter") $("#nmg").click(); };
  $("#nmr").onclick = e => { const b = e.target.closest("[data-say]"); if (b) speak(b.dataset.say, b.dataset.l); };
  $("#nmc") && ($("#nmc").onclick = () => navigator.clipboard?.writeText(v.name + "\n" + v.items.map(x => `${langName(x.lang)}: ${x.text}`).join("\n")).then(() => toast(T("copied"))));
}

// ===== תשובות מוכנות מתחת להודעה האחרונה =====
function showReplies(m, box) {
  const r = st.sr?.[m.id];
  if (r) { if (!r.length) return; box.insertAdjacentHTML("beforeend", `<div class="sreplies">${r.map(x => `<button dir="auto" data-sr="${esc(x)}">${esc(x)}</button>`).join("")}<button class="srx" data-srx="1" title="${esc(T("close"))}">✕</button></div>`);
    box.querySelectorAll("[data-sr]").forEach(b => b.onclick = ev => { ev.stopPropagation(); const t = $("#tx"); if (!t) return; t.value = b.dataset.sr; t.dispatchEvent(new Event("input")); (st.sr ||= {})[m.id] = []; $("#sd")?.click(); });
    box.querySelector("[data-srx]").onclick = ev => { ev.stopPropagation(); st.sr[m.id] = []; renderMsgs(); }; return; }
  const text = msgText(m, cur); if (!text || st.srBusy === m.id) return; st.srBusy = m.id;
  B.ai("replies", { text, lang: me.lang, context: cur?.context || "" }).then(x => { (st.sr ||= {})[m.id] = (x.replies || []).filter(Boolean).slice(0, 3); })
    .catch(() => { (st.sr ||= {})[m.id] = []; }).finally(() => { st.srBusy = null; if (view === "chat" && msgs[msgs.length - 1]?.id === m.id) renderMsgs(); });
}

// הטעינה נכשלה, אבל המשתמש עדיין מחובר: לא מציגים מסך כניסה
function renderLoadErr(e) { me = null;
  $("#app").innerHTML = `<div class="center"><div style="text-align:center;padding:24px;max-width:360px"><h2>${esc(T("loadErr"))}</h2><p class="s">${esc(isNetErr(e) ? T("netErr") : T("loadErrSub"))}</p><button class="btn grad" id="ler">${esc(T("retry"))}</button><button class="btn alt" id="leo">${esc(T("logout"))}</button></div></div>`;
  $("#ler").onclick = () => location.reload(); $("#leo").onclick = async () => { await B.signOut().catch(() => {}); location.reload(); };
  addEventListener("online", () => location.reload(), { once: true }); }
// גרסה חדשה: הדף נטען מחדש לבד, ורק כשלא עושים בו כלום
let newVer = false;
const idle = () => !call && !st.rec && !st.live && !$("#ov") && !$("#xlock") && (!me || view === "home") && ![...document.querySelectorAll("input,textarea")].some(i => !/checkbox|radio|button|hidden|file/.test(i.type) && i.value);
const useNew = () => { if (newVer && idle()) { newVer = false; location.reload(); } };
function autoUpdate() { const sw = navigator.serviceWorker, had = !!sw.controller; let last = Date.now();
  sw.addEventListener("controllerchange", () => { if (had) { newVer = true; useNew(); } });
  sw.register("sw.js", { updateViaCache: "none" }).then(reg => { const chk = () => { if (Date.now() - last < 6e5) return; last = Date.now(); reg.update().catch(() => {}); };
    setInterval(chk, 9e5); document.addEventListener("visibilitychange", () => { if (!document.hidden) chk(); }); }).catch(() => {});
  setInterval(useNew, 2e4); }

(async function boot() {
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) autoUpdate();
  navigator.serviceWorker?.addEventListener("message", e => { if (e.data?.chat && me) openChat(e.data.chat); });
  speechSynthesis?.getVoices?.();
  const q = new URLSearchParams(location.search); if (q.get("add")) ls.set("pending_add", q.get("add")); if (q.get("lecture")) ls.set("pending_lecture", q.get("lecture"));
  if (/type=recovery/.test(location.hash)) ls.set("pw_recovery", true);
  await setUiLang(ls.get("ui_pick", null) || deviceLang());
  applyTheme(); applyLogo(); lockShow(); B.getSettings().then(st0 => { if ((st0.logo || null) !== APP_LOGO) { APP_LOGO = st0.logo || null; ls.set("app_logo", APP_LOGO); applyLogo();
    document.querySelectorAll(".logo,.logo2 img").forEach(i => i.src = logoSrc()); } }).catch(() => {});
  $("#app").innerHTML = `<div class="center"><div style="text-align:center"><span class="spin"></span></div></div>`;
  let u = null; try { u = await B.user(); if (!u) return renderLogin(); await afterLogin(u.email); }
  catch (e) { console.error(e); if (!u && !isNetErr(e)) return renderLogin(); if (/jwt|refresh token|session/i.test(e?.message || "") && !isNetErr(e)) { await B.signOut().catch(() => {}); return renderLogin(); } renderLoadErr(e); }
})();
