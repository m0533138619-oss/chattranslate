/* תוספות ל-ChatTranslate, בקובץ נפרד: סקרים, מדבקות, מיקום חי, שפה שנייה, תצוגה לפני שליחה, תמלול שיחה, נעילה בקוד.
   נטען אחרי i18n.js ולפני app.js. כל הפונקציות נקראות מתוך app.js. */
Object.assign(S.en, { xPoll: "Poll", xPollQ: "Question", xPollO: "Options, one per line (2 to 5)", xPollNeed: "Write a question and at least two options", xVotes: "Votes", xStk: "Stickers", xLive: "Live location", xLiveFor: "Share my location for", xMin: "{n} minutes", xLiveNote: "Works while the app is open on the screen.", xLiveTill: "Live until {t}", xLiveEnd: "Live location ended", xStop: "Stop sharing", xAlt: "Second language", xAltSub: "Every message is also shown in this language.", xOff: "Off", xPrev: "See the translation before sending", xPrevSub: "The translation appears above the text box while you write.", xLog: "Last call transcript", xLogNone: "No transcript saved on this device", xLogNote: "Saved on this device only.", xSum: "Summarize", xLock: "Lock with a code", xLockOn: "App lock is on", xLockSet: "Choose a code of 4 to 8 digits", xLockAgain: "Type the code again", xLockBad: "Wrong code", xLockDiff: "The codes do not match", xLockOff: "Remove the lock", xLockForgot: "Forgot the code? Sign out", xLockWait: "Too many tries. Wait {n} seconds", xLockSub: "The code is asked for when the app opens and after a minute away. It locks the screen; it does not encrypt the data.", xOpen: "Open", xPriv: "Privacy and terms" });
Object.assign(S.he, { xPoll: "סקר", xPollQ: "השאלה", xPollO: "אפשרויות, כל אחת בשורה (2 עד 5)", xPollNeed: "צריך שאלה ולפחות שתי אפשרויות", xVotes: "הצבעות", xStk: "מדבקות", xLive: "מיקום חי", xLiveFor: "לשתף את המיקום שלי למשך", xMin: "{n} דקות", xLiveNote: "עובד כל עוד האפליקציה פתוחה על המסך.", xLiveTill: "מיקום חי עד {t}", xLiveEnd: "המיקום החי הסתיים", xStop: "הפסקת השיתוף", xAlt: "שפה שנייה", xAltSub: "כל הודעה מוצגת גם בשפה הזאת.", xOff: "כבוי", xPrev: "לראות את התרגום לפני השליחה", xPrevSub: "התרגום מופיע מעל תיבת הכתיבה בזמן שכותבים.", xLog: "תמלול השיחה האחרונה", xLogNone: "אין תמלול שמור במכשיר הזה", xLogNote: "נשמר במכשיר הזה בלבד.", xSum: "סיכום", xLock: "נעילה בקוד", xLockOn: "הנעילה פעילה", xLockSet: "בחר קוד של 4 עד 8 ספרות", xLockAgain: "הקלד את הקוד שוב", xLockBad: "הקוד שגוי", xLockDiff: "הקודים לא זהים", xLockOff: "הסרת הנעילה", xLockForgot: "שכחת את הקוד? יציאה מהחשבון", xLockWait: "יותר מדי ניסיונות. חכה {n} שניות", xLockSub: "הקוד נדרש בפתיחת האפליקציה ואחרי דקה שלא היית בה. הוא נועל את המסך, ולא מצפין את הנתונים.", xOpen: "פתיחה", xPriv: "פרטיות ותנאי שימוש" });

/* ---------- מדבקות: ציורים מקוריים, והכיתוב מתורגם לכל צד ---------- */
const STK = {
  thanks: ["תודה רבה", "Thank you", '<path d="M60 96C22 70 16 50 26 36c9-12 26-10 34 4 8-14 25-16 34-4 10 14 4 34-34 60z" fill="#e11d48"/><path d="M36 44c2-6 8-8 13-6" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>'],
  morning: ["בוקר טוב", "Good morning", '<g stroke="#f59e0b" stroke-width="7" stroke-linecap="round"><path d="M60 12v12M60 96v12M12 60h12M96 60h12M26 26l8 8M86 86l8 8M94 26l-8 8M34 86l-8 8"/></g><circle cx="60" cy="60" r="26" fill="#fbbf24"/>'],
  night: ["לילה טוב", "Good night", '<path d="M76 98A42 42 0 1 1 64 18a34 34 0 1 0 12 80z" fill="#4f46e5"/><path d="M88 30l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM98 62l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fbbf24"/>'],
  great: ["כל הכבוד", "Well done", '<path d="M60 12l14 30 33 4-24 23 6 33-29-16-29 16 6-33-24-23 33-4z" fill="#facc15" stroke="#ca8a04" stroke-width="4" stroke-linejoin="round"/>'],
  ok: ["בסדר גמור", "All good", '<circle cx="60" cy="60" r="44" fill="#16a34a"/><path d="M38 62l15 15 30-33" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  way: ["אני בדרך", "On my way", '<path d="M14 72V58l14-4 12-20h36l16 20 14 5v13z" fill="#0ea5e9"/><path d="M46 41h12v13H38zM64 41h9l10 13H64z" fill="#e0f2fe"/><g fill="#1e293b"><circle cx="36" cy="74" r="12"/><circle cx="84" cy="74" r="12"/></g><g fill="#cbd5e1"><circle cx="36" cy="74" r="5"/><circle cx="84" cy="74" r="5"/></g>'],
  wait: ["רגע, אני חוזר אליך", "One moment, I will get back to you", '<circle cx="60" cy="60" r="44" fill="#fff" stroke="#7c3aed" stroke-width="9"/><path d="M60 34v27l18 11" stroke="#7c3aed" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  mazal: ["מזל טוב", "Congratulations", '<path d="M22 58h76v40H22z" fill="#db2777"/><path d="M16 44h88v18H16z" fill="#f472b6"/><path d="M53 44h14v54H53z" fill="#fde047"/><path d="M60 44C40 44 34 20 48 20c9 0 12 14 12 24 0-10 3-24 12-24 14 0 8 24-12 24z" fill="none" stroke="#fde047" stroke-width="7"/>'],
  shabbat: ["שבת שלום", "Shabbat shalom", '<g fill="#e2e8f0" stroke="#94a3b8" stroke-width="3"><path d="M32 46h16v40H32zM72 46h16v40H72z"/></g><path d="M22 88h36v10H22zM62 88h36v10H62z" fill="#a16207"/><path d="M40 14c10 12 9 24 0 28-9-4-10-16 0-28zM80 14c10 12 9 24 0 28-9-4-10-16 0-28z" fill="#f97316"/>'],
  heal: ["רפואה שלמה", "Get well soon", '<path d="M60 62v42" stroke="#16a34a" stroke-width="7" stroke-linecap="round"/><path d="M60 88c12 0 20-6 22-16-12 0-20 6-22 16z" fill="#22c55e"/><g fill="#f9a8d4"><circle cx="60" cy="24" r="14"/><circle cx="40" cy="38" r="14"/><circle cx="80" cy="38" r="14"/><circle cx="48" cy="58" r="14"/><circle cx="72" cy="58" r="14"/></g><circle cx="60" cy="43" r="11" fill="#facc15"/>'],
  call: ["תתקשר אליי", "Call me", '<path d="M34 16l16 4 5 20-11 9c5 11 13 19 24 24l9-11 20 5 4 16c-2 13-12 20-24 18C46 94 24 70 18 42c-2-13 4-24 16-26z" fill="#0d9488"/>'],
  coffee: ["בוא נשתה קפה", "Let us have a coffee", '<path d="M22 46h62v28c0 14-10 24-24 24H46c-14 0-24-10-24-24z" fill="#92400e"/><path d="M84 54h8c14 0 14 24 0 24h-9" stroke="#92400e" stroke-width="8" fill="none"/><path d="M40 34c-6-8 6-10 0-20M62 34c-6-8 6-10 0-20" stroke="#a8a29e" stroke-width="6" fill="none" stroke-linecap="round"/>'] };
const stkSvg = k => `<svg class="stk" viewBox="0 0 120 120" aria-hidden="true">${STK[k][2]}</svg>`;
const isStk = m => Object.prototype.hasOwnProperty.call(STK, m.meta?.stk ?? "") && m.kind === "text";
function stickerSheet() {
  const he = me.lang === "he";
  sheet(`<h2>${esc(T("xStk"))}</h2><div class="stkg">${Object.keys(STK).map(k => `<button data-stk="${k}">${stkSvg(k)}<span>${esc(STK[k][he ? 0 : 1])}</span></button>`).join("")}</div>`, o => o.onclick = e => {
    const b = e.target.closest("[data-stk]"); if (!b) return; closeSheet(); sendSticker(b.dataset.stk); });
}
async function sendSticker(k) {
  if (me.blocked) return toast(T("blockedMsg")); const c = cur, src = me.lang === "he" ? "he" : "en", text = STK[k][src === "he" ? 0 : 1];
  const all = ls.get("stk_tr", {}), have = { he: STK[k][0], en: STK[k][1], ...(all[k] || {}) }, want = [...new Set([...targetLangs(c), me.lang])], miss = want.filter(l => !have[l]);
  if (miss.length) try { const r = await aiTranslate({ text, src_hint: src, targets: miss, context: "Short friendly sticker caption" }); Object.assign(have, r.translations || {}); all[k] = have; ls.set("stk_tr", all); } catch (e) { console.error(e); }
  try { addMsg(await sendMsg({ chat_id: c.id, kind: "text", text, src_lang: src, translations: Object.fromEntries(want.filter(l => have[l]).map(l => [l, have[l]])), meta: { stk: k } })); } catch (e) { console.error(e); toast(T("error")); }
}

/* ---------- סקר: הודעה רגילה עם שורות, וההצבעה היא תגובה 1️⃣ עד 5️⃣ ---------- */
const PN = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"];
const isPoll = m => m.kind === "text" && m.meta?.poll >= 2 && m.meta.poll <= 5;
function pollSheet() {
  sheet(`<h2>${esc(T("xPoll"))}</h2><div class="f"><label for="pq">${esc(T("xPollQ"))}</label><input class="in" id="pq" maxlength="160"></div><div class="f"><label for="po">${esc(T("xPollO"))}</label><textarea class="in" id="po" rows="4"></textarea></div><button class="btn" id="ps">${esc(T("send"))}</button>`, () => {
    $("#ps").onclick = async () => { const q = $("#pq").value.replace(/\s+/g, " ").trim(), o = $("#po").value.split("\n").map(x => x.trim()).filter(Boolean).slice(0, 5); if (!q || o.length < 2) return toast(T("xPollNeed"));
      const c = cur, b = $("#ps"), text = [q, ...o].join("\n"); b.disabled = true; b.innerHTML = `<span class="spin"></span>`; let r = {}; try { r = await translateOut(text, c); } catch (e) { console.error(e); }
      try { const m = await sendMsg({ chat_id: c.id, kind: "text", text, src_lang: r.src_lang || me.lang, translations: r.translations || {}, meta: { poll: o.length } }); closeSheet(); addMsg(m); } catch (e) { console.error(e); toast(T("error")); b.disabled = false; b.textContent = T("send"); } }; });
}
function pollHtml(m, main) {
  const L = s => String(s || "").split("\n").map(x => x.trim()).filter(Boolean), n = m.meta.poll; let l = L(main); if (l.length !== n + 1) l = L(m.text); // תרגום ששינה את מספר השורות: מציגים את המקור
  const v = PN.slice(0, n).map(e => Object.values(m.reactions || {}).filter(x => rxList(x).includes(e)).length), sum = v.reduce((a, b) => a + b, 0), mine = rxList((m.reactions || {})[me.id]);
  return `<div class="poll" dir="auto"><b>${esc(l[0])}</b>${v.map((c, i) => `<button data-vote="${i}" data-id="${m.id}" aria-pressed="${mine.includes(PN[i])}" style="--w:${sum ? Math.round(c / sum * 100) : 0}%"><span>${mine.includes(PN[i]) ? "✓ " : ""}${esc(l[i + 1] || i + 1)}</span><i>${c}</i></button>`).join("")}<small>${esc(T("xVotes"))}: ${sum}</small></div>`;
}
async function pollVote(id, i) { const m = msgs.find(x => x.id === id); if (!m || !isPoll(m) || me.blocked) return; const old = m.reactions || {}, mine = rxList(old[me.id]), r = { ...old }, nv = mine.includes(PN[i]) ? "" : PN[i];
  if (nv) r[me.id] = nv; else delete r[me.id]; m.reactions = r; renderMsgs(); try { m.reactions = await B.react(id, nv) || r; } catch (e) { console.error(e); m.reactions = old; toast(T("error")); } renderMsgs(); }

/* ---------- מיקום חי ---------- */
function liveSheet() {
  sheet(`<h2>${esc(T("xLive"))}</h2><p class="s">${esc(T("xLiveFor"))}</p>${[15, 60].map(n => `<button class="btn ${n > 15 ? "alt" : ""}" data-lv="${n}">${esc(T("xMin", { n }))}</button>`).join("")}<p class="s">${esc(T("xLiveNote"))}</p>`, o => o.onclick = e => { const b = e.target.closest("[data-lv]"); if (b) { closeSheet(); liveStart(+b.dataset.lv); } });
}
function liveStart(min) {
  if (!navigator.geolocation) return toast(T("error")); liveStop(); const c = cur, until = Date.now() + min * 6e4, L = st.live = { until, last: 0 };
  L.w = navigator.geolocation.watchPosition(async p => { if (st.live !== L) return; if (Date.now() > until) return liveStop(); if (L.busy || Date.now() - L.last < 20000) return; L.busy = true; L.last = Date.now();
    const meta = { lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), live: until, at: Date.now() };
    try { if (!L.id) { const m = await sendMsg({ chat_id: c.id, kind: "location", text: "", meta }); L.id = m.id; L.meta = meta; if (cur?.id === c.id) addMsg(m); if (st.live !== L) liveEnd(L); }
      else { L.meta = meta; await B.updateMessage(L.id, { meta }); livePut(L.id, meta); } } catch (e) { console.error(e); } L.busy = false; },
    () => { if (st.live === L && !L.id) { liveStop(); toast(T("error")); } }, { enableHighAccuracy: true, maximumAge: 15000 });
  L.t = setTimeout(() => { if (st.live === L) liveStop(); }, min * 6e4 + 500);
}
const livePut = (id, meta) => { const m = msgs.find(x => x.id === id); if (m) { m.meta = meta; renderMsgs(); } };
function liveEnd(L) { if (!L.id) return; const meta = { ...L.meta, live: 1 }; livePut(L.id, meta); B.updateMessage(L.id, { meta }).catch(e => console.error(e)); }
function liveStop() { const L = st.live; if (!L) return; st.live = null; navigator.geolocation.clearWatch(L.w); clearTimeout(L.t); liveEnd(L); }
const liveHtml = m => { if (!m.meta?.live) return ""; const on = m.meta.live > Date.now(); return `<div class="livel ${on ? "on" : ""}">${on ? esc(T("xLiveTill", { t: fmtTime(m.meta.live) })) + " · " + fmtTime(m.meta.at) : esc(T("xLiveEnd"))}</div>${on && m.sender_id === me.id && st.live?.id === m.id ? `<button class="retry" data-lvx="1">${esc(T("xStop"))}</button>` : ""}`; };

/* ---------- שפה שנייה לכל שיחה, ותצוגה לפני שליחה ---------- */
function altHtml(m, c, main) { const l = c.kind !== "self" && chatPref(c.id).alt; if (!l || l === me.lang || !m.text || m.meta?.call || isPoll(m)) return ""; const t = m.src_lang === l ? m.text : m.translations?.[l];
  if (!t) { if (msgs.slice(-15).includes(m) && !st.trFail.has(m.id + l)) ensureTr(m, c, l); return ""; } return t === main ? "" : `<div class="orig" dir="auto">${esc(langName(l))} · ${esc(t)}</div>`; }
function langMore() { const p = chatPref(cur.id);
  sheet(`<h2>${esc(T("xAlt"))}</h2><p class="s">${esc(T("xAltSub"))}</p><select class="in" id="xal" aria-label="${esc(T("xAlt"))}"><option value="">${esc(T("xOff"))}</option>${LANGS.filter(l => l[0] !== me.lang).map(([k, n]) => `<option value="${k}" ${p.alt === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>
    <label class="chk" style="margin-top:14px"><input type="checkbox" id="xpv" ${p.prev ? "checked" : ""}><span class="grow">${esc(T("xPrev"))}<small style="display:block;color:var(--mut)">${esc(T("xPrevSub"))}</small></span></label>`, () => {
    $("#xal").onchange = e => { setChatPref(cur.id, { alt: e.target.value }); renderMsgs(); }; $("#xpv").onchange = e => { setChatPref(cur.id, { prev: e.target.checked }); xPreview($("#tx")?.value || ""); }; });
}
// התרגום של התצוגה נשמר ומשמש גם לשליחה, כך שאותו טקסט לא מתורגם פעמיים
function xPreview(v) { clearTimeout(st.pvT); const box = $("#xpvb"), c = cur, text = v.trim(); if (box && st.pv?.text !== text) box.hidden = true; if (!c || c.kind === "self" || !chatPref(c.id).prev || text.length < 3) return;
  st.pvT = setTimeout(async () => { if (cur !== c || $("#tx")?.value.trim() !== text) return; const p = translateOut(text, c); st.pv = { c: c.id, text, p };
    try { const r = await p, b = $("#xpvb"), t = Object.entries(r.translations || {}).filter(([l]) => l !== me.lang); if (cur === c && b && t.length && $("#tx")?.value.trim() === text) { b.innerHTML = t.map(([l, x]) => `<div dir="auto"><small>${esc(langName(l))}</small> ${esc(x)}</div>`).join(""); b.hidden = false; } } catch { if (st.pv?.p === p) st.pv = null; } }, 1400); }
const xCached = (text, c) => { const p = st.pv; if (p && p.c === c.id && p.text === text) { st.pv = null; return p.p; } return null; };

/* ---------- תמלול אחרי שיחה ---------- */
const capRows = caps => (caps || []).filter(c => c.o && c.o !== "…" && !c.bad);
function callLogSheet(id, peer) { const c = chats.find(x => x.id === id), rows = capRows(ls.get("calllog_" + id, [])), nm = r => r.who === "me" ? me.name : r.name || peer || (c ? chatTitle(c) : "");
  if (!rows.length) return toast(T("xLogNone")); const plain = rows.map(r => `[${fmtTime(r.t)}] ${nm(r)}: ${r.o}${r.tr && r.tr !== r.o ? "\n   " + r.tr : ""}`).join("\n");
  sheet(`<h2>${esc(T("xLog"))}</h2><p class="s">${esc(T("xLogNote"))}</p><div class="clog">${rows.map(r => `<div dir="auto"><small>${fmtTime(r.t)} · ${esc(nm(r))}</small><b>${esc(r.who === "me" ? r.o : r.tr || r.o)}</b>${r.who !== "me" && r.tr && r.tr !== r.o ? `<i>${esc(r.o)}</i>` : ""}</div>`).join("")}</div><div id="cls" style="white-space:pre-wrap"></div><button class="btn" id="clb">${esc(T("xSum"))}</button><button class="btn alt" id="clc">${esc(T("copy"))}</button>`, () => {
    $("#clc").onclick = async () => { await copyText(plain); toast(T("copied")); };
    $("#clb").onclick = async e => { const b = e.currentTarget; b.disabled = true; b.innerHTML = `<span class="spin"></span>`; try { const r = await B.ai("summary", { history: rows.map(r => ({ who: nm(r), text: r.o })), lang: me.lang }); if ($("#cls")) $("#cls").textContent = r.text; b.remove(); } catch { toast(T("error")); b.disabled = false; b.textContent = T("xSum"); } }; }); }
const xAfterCall = k => { if (k.chatId && k.t0 && capRows(k.caps).length > 2) setTimeout(() => { if (!call && !$("#ov") && !$("#tx")?.value) callLogSheet(k.chatId, k.peer?.name); }, 1800); };

/* ---------- נעילה בקוד: נשמר רק גיבוב של הקוד ---------- */
const lockHash = async (pin, salt) => { const e = new TextEncoder(), k = await crypto.subtle.importKey("raw", e.encode(pin), "PBKDF2", false, ["deriveBits"]); return [...new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: e.encode(salt), iterations: 200000 }, k, 256))].map(x => x.toString(16).padStart(2, "0")).join(""); };
const PIN_IN = id => `<input class="in" id="${id}" type="password" inputmode="numeric" autocomplete="off" maxlength="8" style="text-align:center;letter-spacing:8px" dir="ltr">`;
function lockSheet() { const on = ls.get("x_lock", null);
  sheet(`<h2>${esc(T(on ? "xLockOn" : "xLock"))}</h2><p class="s">${esc(T("xLockSub"))}</p>${on ? `<button class="btn alt" id="lkx">${esc(T("xLockOff"))}</button>` : `<div class="f"><label for="lk1">${esc(T("xLockSet"))}</label>${PIN_IN("lk1")}</div><div class="f"><label for="lk2">${esc(T("xLockAgain"))}</label>${PIN_IN("lk2")}</div><button class="btn" id="lks">${esc(T("save"))}</button>`}`, () => {
    if (on) { $("#lkx").onclick = () => { ls.set("x_lock", null); closeSheet(); toast("✓"); }; return; }
    $("#lks").onclick = async () => { const p = $("#lk1").value; if (!/^\d{4,8}$/.test(p)) return toast(T("xLockSet")); if (p !== $("#lk2").value) return toast(T("xLockDiff")); const salt = rid(); ls.set("x_lock", { salt, h: await lockHash(p, salt) }); closeSheet(); toast(T("xLockOn")); }; }); }
function lockShow() { const L = ls.get("x_lock", null); if (!L || document.getElementById("xlock")) return; const d = document.createElement("div"); d.id = "xlock"; d.setAttribute("role", "dialog");
  d.innerHTML = `<form><img src="icon-192.png" alt="" width="72" height="72"><h2>${esc(T("xLock"))}</h2>${PIN_IN("xpin")}<p id="xmsg" role="alert"></p><button class="btn">${esc(T("xOpen"))}</button><button type="button" class="btn alt" id="xout">${esc(T("xLockForgot"))}</button></form>`; document.body.appendChild(d); const i = d.querySelector("#xpin"), app = document.getElementById("app"); app.inert = true; i.focus();
  d.querySelector("form").onsubmit = async e => { e.preventDefault(); const f = ls.get("x_lockf", { n: 0, t: 0 }), w = f.n >= 5 ? Math.ceil((f.t + 30000 - Date.now()) / 1000) : 0; if (w > 0) return void (d.querySelector("#xmsg").textContent = T("xLockWait", { n: w }));
    if (await lockHash(i.value, L.salt) === L.h) { ls.set("x_lockf", { n: 0, t: 0 }); app.inert = false; d.remove(); return; } ls.set("x_lockf", { n: f.n + 1, t: Date.now() }); i.value = ""; d.querySelector("#xmsg").textContent = T("xLockBad"); };
  d.querySelector("#xout").onclick = async () => { try { await B.signOut(); } catch {} ls.set("x_lock", null); ls.set("x_lockf", { n: 0, t: 0 }); location.reload(); }; }
{ let away = 0; document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") away = Date.now(); else if (away && Date.now() - away > 60000 && !call) lockShow(); }); }

/* ---------- חיבורים לתפריטים ---------- */
const xAttach = { poll: pollSheet, stk: stickerSheet, live: liveSheet };
const xAttachHtml = () => cur.kind === "self" ? "" : `<button data-k="stk"><span class="e">🌟</span>${esc(T("xStk"))}</button><button data-k="poll"><span class="e">📊</span>${esc(T("xPoll"))}</button><button data-k="live"><span class="e">🛰️</span>${esc(T("xLive"))}</button>`;
const xMenuHtml = () => cur.kind === "self" ? "" : `<button data-k="xal"><span class="e">🔤</span>${esc(T("xAlt"))}</button><button data-k="xlog"><span class="e">🗒️</span>${esc(T("xLog"))}</button>`;
function xClick(e) { const v = e.target.closest("[data-vote]"); if (v) { pollVote(v.dataset.id, +v.dataset.vote); return true; } if (e.target.closest("[data-lvx]")) { liveStop(); return true; } return false; }
