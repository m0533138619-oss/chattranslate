/* הקראה: קול גבר או אישה. נטען אחרי account.js ולפני app.js.
   קודם מחפשים במכשיר קול מתאים. אם אין קול גבר, בלחיצה על "השמעה" הקול מוכן בשרת ונשמר במכשיר.
   בשיחה חיה ובהרצאה אין זמן לחכות לשרת, ולכן שם מנמיכים את קול המכשיר. */
Object.assign(S.en, { gvTitle: "Who reads messages aloud", gvF: "Woman", gvM: "Man", gvWait: "Preparing the voice…", gvFail: "The man's voice is not available right now. Playing the phone's voice." });
Object.assign(S.he, { gvTitle: "מי מקריא את ההודעות", gvF: "אישה", gvM: "גבר", gvWait: "מכין את הקול…", gvFail: "קול הגבר לא זמין כרגע. מושמע הקול של הטלפון." });
const V_MAN = /\b(male|man|avri|asaf|david|mark|guy|ryan|george|james|daniel|christopher|eric|roger|steffan|andrew|brian|pavel|dmitry|yuri|ostap|niwat|hamed|naayf|shakir|maged|tarik|majed|jorge|pablo|alvaro|raul|diego|juan|henri|paul|claude|thomas|nicolas|madhur|hemant|rishi|prabhat|yunxi|yunyang|yunjian|kangkang|conrad|stefan|killian|florian)/i, V_WOMAN = /female|woman/i;
const isMan = v => V_MAN.test(v.name) && !V_WOMAN.test(v.name), wantMan = () => prefs.voiceG === "m";
const voicesFor = lang => ("speechSynthesis" in window ? speechSynthesis.getVoices() : []).filter(x => { const l = x.lang.toLowerCase().replace("_", "-"); return l.startsWith(lang) || (lang === "he" && l.startsWith("iw")); });
function pickVoice(lang) { const vs = voicesFor(lang), cp = cur ? chatPref(cur.id) : {}, own = cp.voice && vs.find(x => x.name === cp.voice); if (own) return { v: own, ok: true };
  const v = vs.find(x => isMan(x) === wantMan()); return v ? { v, ok: true } : { v: vs[0], ok: !wantMan() }; }
function speak(text, lang, queue) {
  if (!("speechSynthesis" in window) || !text) return;
  if (!queue) { speechSynthesis.cancel(); sayStop(); } const u = new SpeechSynthesisUtterance(text), p = pickVoice(lang); u.lang = lang; u.rate = +(cur ? chatPref(cur.id) : {}).rate || 1;
  if (p.v) u.voice = p.v; if (!p.ok) u.pitch = .6;
  speechSynthesis.speak(u);
}
const SAY = { a: null, n: 0, mem: new Map() };
function sayStop() { SAY.n++; if (SAY.a) SAY.a.pause(); }
function wavOf(b64, rate) { const s = atob(b64), n = s.length, d = new DataView(new ArrayBuffer(44 + n)), w = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); d.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); w(36, "data"); d.setUint32(40, n, true);
  for (let i = 0; i < n; i++) d.setUint8(44 + i, s.charCodeAt(i)); return new Blob([d.buffer], { type: "audio/wav" }); }
async function sayBlob(text, lang) { const k = lang + "|" + text; if (SAY.mem.has(k)) return SAY.mem.get(k); let c = null, key = "";
  try { key = "https://tts.local/" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(k)))].map(x => x.toString(16).padStart(2, "0")).join(""); c = await caches.open("tts-1"); const h = await c.match(key); if (h) { const b = await h.blob(); SAY.mem.set(k, b); return b; } } catch {}
  const r = await B.ai("tts", { text, lang, g: "m" }); if (!r?.pcm) throw new Error("tts"); const b = wavOf(r.pcm, r.rate || 24000); SAY.mem.set(k, b);
  try { const ks = await c.keys(); for (const x of ks.slice(0, Math.max(0, ks.length - 39))) await c.delete(x); await c.put(key, new Response(b)); } catch {} return b; }
// השמעה בלחיצה. לחיצה נוספת על אותו טקסט עוצרת
async function sayIt(text, lang) {
  if (!text) return; const busy = SAY.now === text && SAY.a && !SAY.a.paused; sayStop(); if (busy) return; if (pickVoice(lang).ok || text.length > 600) return speak(text, lang);
  window.speechSynthesis?.cancel?.(); const n = SAY.n, a = SAY.a ||= new Audio(); SAY.now = text; a.src = URL.createObjectURL(wavOf("AAAAAAAAAAA=", 24000)); a.play().catch(() => {}); // פותח את הרמקול בזמן הלחיצה
  const t = setTimeout(() => { if (SAY.n === n) toast(T("gvWait")); }, 500);
  try { const b = await sayBlob(text, lang); clearTimeout(t); if (SAY.n !== n) return; a.src = URL.createObjectURL(b); a.playbackRate = +(cur ? chatPref(cur.id) : {}).rate || 1; await a.play(); }
  catch (e) { clearTimeout(t); console.error(e); if (SAY.n !== n) return; toast(T("gvFail")); speak(text, lang); } }
const gvHtml = () => `<div class="f gv"><label>🔊 ${esc(T("gvTitle"))}</label><div class="gvb">${[["f", "👩", "gvF"], ["m", "👨", "gvM"]].map(([k, e, l]) => `<button type="button" data-gv="${k}" aria-pressed="${(prefs.voiceG || "f") === k}">${e} ${esc(T(l))}</button>`).join("")}</div></div>`;
// הבחירה חלה על כל השיחות, ולכן מנקה קול שנבחר לשיחה מסוימת
document.addEventListener("click", e => { const b = e.target.closest?.("[data-gv]"); if (!b) return; prefs.voiceG = b.dataset.gv; savePrefs(); chats.forEach(c => chatPref(c.id).voice && setChatPref(c.id, { voice: "" })); const s = document.getElementById("tvc"); if (s) s.value = "";
  document.querySelectorAll("[data-gv]").forEach(x => x.setAttribute("aria-pressed", x.dataset.gv === prefs.voiceG)); sayIt(T("hello", { name: me.name }), me.lang); });
