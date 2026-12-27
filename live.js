/* ניסיון: בשיחה קולית שומעים את הצד השני מתורגם בקול, תוך כדי דיבור. קובץ נפרד, נטען אחרי extras.js ולפני app.js.
   כל צד מתרגם אצלו את הקול שהוא שומע. בלי אישור מהשרת, או כשמשהו נתקע, השיחה ממשיכה כרגיל עם הכתוביות וההקראה הקיימות.
   הקול של הצד השני נשלח לגוגל רק אחרי שהוא הסכים. */
Object.assign(S.en, { lvOpt: "Live translated voice (trial)", lvOn: "Live translation is on", lvOff: "Continuing with regular translation", lvLimit: "Today's live translation minutes are used up. Continuing with regular translation", lvAskT: "{name} wants to hear you in live translation. Your voice will be sent to Google during the call, and Google may use it to improve its products.", lvYes: "I agree", lvNo: "I don't agree", lvWaitP: "Waiting for {name} to agree…", lvNoP: "No agreement was given. Continuing with regular translation", lvGiven: "Your voice is being sent to Google for live translation", lvStopB: "Stop" });
Object.assign(S.he, { lvOpt: "תרגום חי בקול (ניסיון)", lvOn: "התרגום החי פועל", lvOff: "ממשיכים בתרגום הרגיל", lvLimit: "נגמרו להיום הדקות של התרגום החי. ממשיכים בתרגום הרגיל", lvAskT: "{name} רוצה לשמוע אותך בתרגום חי. הקול שלך יישלח לגוגל בזמן השיחה, וגוגל יכולה להשתמש בו כדי לשפר את המוצרים שלה.", lvYes: "מסכים", lvNo: "לא מסכים", lvWaitP: "מחכים להסכמה של {name}…", lvNoP: "לא התקבלה הסכמה. ממשיכים בתרגום הרגיל", lvGiven: "הקול שלך נשלח לגוגל לתרגום חי", lvStopB: "הפסק" });
const LV = { gate: .006, tail: 1.5, idle: 1800, stuck: 9000, tries: 2 };
const lvPlaying = k => !!k?.lv?.on && k.ac && k.lv.loudTo > k.ac.currentTime; // גוגל שולחת גם שקט, והוא לא נחשב השמעה
const lvCan = k => prefs.liveVoice && !DEMO && !k.group && !k.lvDead && k.peer.lang && k.peer.lang.slice(0, 2) !== me.lang.slice(0, 2);
// ----- הסכמה: הקול של הצד השני נשלח לגוגל רק אחרי שהוא לחץ "מסכים", ורק לשיחה הזאת -----
function lvAsk(k) { if (call !== k || !k.t0 || k.lvOk || k.lvQ || !lvCan(k)) return lvStart(k); const n = rid(), end = Date.now() + 45000; k.lvQ = n;
  const send = () => { if (call !== k || k.lvQ !== n) return clearInterval(k.lvQt); if (Date.now() > end) return lvAnswer(k, { n, ok: false }); k.ch?.send({ t: "lvask", n, name: me.name }); }; send(); k.lvQt = setInterval(send, 3000); lvDraw(k); }
function lvAnswer(k, d) { if (d.ok === true ? k.lvQ !== d.n : k.lvQ !== d.n && k.lvOk !== d.n) return; clearInterval(k.lvQt); k.lvQ = null;
  if (d.ok === true) { k.lvOk = d.n; lvDraw(k); return lvStart(k); }
  k.lvOk = null; const was = !!k.lv; lvStop(k); if (was) k.ch?.send({ t: "lv", on: false }); k.lvDead = true; lvTick(); lvDraw(k); callVol(k); toast(T("lvNoP"), 4000); }
function lvCancel(k) { clearInterval(k.lvQt); if (k.lvQ || k.lvOk) k.ch?.send({ t: "lvask", n: k.lvQ || k.lvOk, off: true }); k.lvQ = k.lvOk = null; lvDraw(k); }
// הצד שהקול שלו יישלח: שואלים אותו, ומכבדים גם חרטה באמצע
function lvAsked(k, d) { if (!d.n) return; if (d.off) { if (k.lvG?.n === d.n) { k.lvG = null; lvDraw(k); } return; }
  if (k.lvG?.n === d.n) { if (k.lvG.ok !== undefined) k.ch?.send({ t: "lvans", n: d.n, ok: k.lvG.ok }); return; }
  if ((k.lvNos || 0) >= 2) return k.ch?.send({ t: "lvans", n: d.n, ok: false }); k.lvG = { n: d.n, name: k.peer.name || d.name || "" }; vibrate(120); lvDraw(k); }
function lvReply(k, ok) { if (!k.lvG) return; k.lvG.ok = ok; if (!ok) k.lvNos = (k.lvNos || 0) + 1; k.ch?.send({ t: "lvans", n: k.lvG.n, ok }); lvDraw(k); }
const lvTick = () => { const c = $("#calllvx"); if (c) c.checked = !!prefs.liveVoice && !call?.lvDead; };
function lvDraw(k) { const el = $("#lvbar"); if (!el || call !== k) return; const g = k.lvG, ask = g && g.ok === undefined; el.hidden = !(ask || g?.ok || k.lvQ); el.classList.toggle("ask", !!ask);
  el.innerHTML = ask ? `<p>${esc(T("lvAskT", { name: g.name }))}</p><div><button data-lva="1">${esc(T("lvYes"))}</button><button data-lva="0">${esc(T("lvNo"))}</button></div>` : `${g?.ok ? `<div class="r"><span>🌐 ${esc(T("lvGiven"))}</span><button data-lva="0">${esc(T("lvStopB"))}</button></div>` : ""}${k.lvQ ? `<span>⏳ ${esc(T("lvWaitP", { name: k.peer.name || "" }))}</span>` : ""}`;
  el.onclick = e => { const b = e.target.closest("[data-lva]"); if (b) lvReply(k, b.dataset.lva === "1"); }; }
async function lvStart(k) {
  if (call !== k || k.lv || !k.ac || !k.lvOk || !lvCan(k)) return; const v = k.lv = { on: false, playAt: 0, pre: [], quiet: 9, srcs: new Set(), at: Date.now(), n: (k.lvN || 0) };
  try { await k.lvRel; if (k.lv !== v) return; k.lvTok = await B.token(); k.lvHeld = true; // מכאן נשמרות דקות מהמכסה, וחייבים להחזיר אותן
    const ask = B.ai("livetoken", { target: me.lang, call: k.id }); ask.then(() => { if (k.lv !== v) { k.lvHeld = true; lvRelease(k); } }, () => {}); const r = await within(ask, 12000); if (call !== k || k.lv !== v) return;
    if (!/^wss:\/\//.test(r?.url || "") || !r.setup) throw new Error("no live token");
    const ws = v.ws = new WebSocket(r.url); ws.binaryType = "arraybuffer";
    v.openT = setTimeout(() => lvFail(k, v, "setup"), 8000);
    ws.onopen = () => ws.send(JSON.stringify(r.setup.setup ? r.setup : { setup: r.setup }));
    ws.onmessage = e => { if (call !== k || k.lv !== v) return; let d; try { d = JSON.parse(typeof e.data === "string" ? e.data : new TextDecoder().decode(e.data)); } catch { return; } lvMsg(k, v, d); };
    ws.onclose = () => lvFail(k, v, "closed"); ws.onerror = () => lvFail(k, v, "error");
  } catch (e) { lvFail(k, v, await lvWhy(e)); }
}
// השגיאות מהשרת: limit, blocked, auth, quota, google, server
async function lvWhy(e) { let m = String(e?.message || e || ""); try { const j = await e?.context?.json?.(); if (j?.error) m = String(j.error); } catch {} return m; }
// מחזיר לשרת את הדקות שלא נוצלו. keepalive: נשלח גם כשסוגרים את הדף באמצע שיחה
function lvRelease(k) { if (!k.lvHeld) return k.lvRel; k.lvHeld = false; return k.lvRel = Promise.race([B.liveEnd(k.id, k.lvTok).catch(e => console.warn("live end", e)), sleep(4000)]); }
function lvMsg(k, v, d) {
  if (d.setupComplete) { clearTimeout(v.openT); v.on = true; v.upAt = Date.now(); lvTap(k, v); k.ch?.send({ t: "lv", on: true }); if (!k.lvSaid) { k.lvSaid = true; toast("🌐 " + T("lvOn")); } v.wd = setInterval(() => lvWatch(k, v), 1000); return; }
  if (d.goAway) return lvFail(k, v, "goAway", true);
  const c = d.serverContent; if (!c) return; v.at = Date.now(); v.wait = 0;
  if (c.inputTranscription?.text) lvCap(k, v, "o", c.inputTranscription.text); if (c.outputTranscription?.text) lvCap(k, v, "tr", c.outputTranscription.text);
  for (const p of c.modelTurn?.parts || []) if (p.inlineData?.data && k.tts) lvPlay(k, v, p.inlineData.data);
  if (c.turnComplete) lvEnd(k, v);
}
// כתובית אחת לכל משפט, והיא מתמלאת תוך כדי דיבור
function lvCap(k, v, f, t) { if (!v.cap) { v.cap = { id: rid(), o: "", tr: "" }; addCap({ id: v.cap.id, who: "them", o: "", tr: "" }); } v.cap[f] += t; v.capAt = Date.now(); updCap(v.cap.id, { o: v.cap.o.trim(), tr: v.cap.tr.trim() }); }
function lvEnd(k, v) { const c = v.cap; if (!c) return; v.cap = null; if (!c.o.trim() && !c.tr.trim()) return dropCap(c.id); k.ch?.send({ t: "lvcap", o: c.o.trim(), tr: c.tr.trim() }); }
function lvPlay(k, v, b64) { const s = atob(b64), n = s.length >> 1; if (!n) return; const buf = k.ac.createBuffer(1, n, 24000), ch = buf.getChannelData(0); let e = 0;
  for (let i = 0; i < n; i++) { let x = s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8; if (x > 32767) x -= 65536; ch[i] = x / 32768; e += ch[i] * ch[i]; }
  const now = k.ac.currentTime, loud = Math.sqrt(e / n) > .004; if (!loud && v.playAt > now + .6) return; if (v.playAt < now + .02) v.playAt = now + .12; const q = k.ac.createBufferSource(); q.buffer = buf; q.connect(k.ac.destination); q.start(v.playAt); v.playAt += buf.duration; if (loud) v.loudTo = v.playAt + .25; v.srcs.add(q); q.onended = () => v.srcs.delete(q); callVol(k); }
function lvHush(k) { const v = k?.lv; if (!v) return; v.srcs.forEach(q => { try { q.stop(); } catch {} }); v.srcs.clear(); v.playAt = v.loudTo = 0; }
// לוקח את הקול של הצד השני. כשהוא שותק לא שולחים כלום, כדי לא לבזבז מהמכסה
function lvTap(k, v) { if (!k.remote || v.of === k.remote || !k.remote.getAudioTracks().length) return; v.of = k.remote; try { v.src?.disconnect(); v.sp?.disconnect(); } catch {}
  v.src = k.ac.createMediaStreamSource(new MediaStream(k.remote.getAudioTracks())); const sp = v.sp = k.ac.createScriptProcessor(4096, 1, 1), mute = k.ac.createGain(), ratio = k.ac.sampleRate / 16000; let pos = 0; mute.gain.value = 0;
  sp.onaudioprocess = e => { if (call !== k || k.lv !== v || !v.on || v.ws.readyState !== 1) return; const x = e.inputBuffer.getChannelData(0), out = []; let s = 0;
    for (; pos < x.length; pos += ratio) { const a = Math.floor(pos), b = Math.min(x.length, Math.max(a + 1, Math.floor(pos + ratio))); let t = 0; for (let i = a; i < b; i++) t += x[i]; t /= b - a; out.push(t); s += t * t; } pos -= x.length;
    const loud = Math.sqrt(s / (out.length || 1)) > LV.gate, was = v.quiet < LV.tail; v.quiet = loud ? 0 : v.quiet + out.length / 16000; const pack = lvB64(out);
    if (v.quiet >= LV.tail) { v.pre = [...v.pre, pack].slice(-4); return; } if (!was) { v.pre.forEach(p => lvSend(v, p)); v.pre = []; } lvSend(v, pack); if (loud) v.wait = (v.wait || 0) + out.length / 16; };
  v.src.connect(sp); sp.connect(mute); mute.connect(k.ac.destination); }
function lvB64(f) { const b = new Uint8Array(f.length * 2); for (let i = 0; i < f.length; i++) { const x = Math.max(-1, Math.min(1, f[i])) * 32767 | 0; b[i * 2] = x & 255; b[i * 2 + 1] = x >> 8 & 255; } return btoa(String.fromCharCode(...b)); }
const lvSend = (v, data) => { v.sent = (v.sent || 0) + 1; v.ws.send(JSON.stringify({ realtimeInput: { audio: { data, mimeType: "audio/pcm;rate=16000" } } })); };
function lvWatch(k, v) { if (call !== k || k.lv !== v) return clearInterval(v.wd); lvTap(k, v); if (v.cap && Date.now() - v.capAt > LV.idle && !lvPlaying(k)) lvEnd(k, v); if (v.wait > LV.stuck) return lvFail(k, v, "stuck"); v.beat = (v.beat || 0) + 1; if (v.beat % 5 === 0) k.ch?.send({ t: "lv", on: true }); callVol(k); }
function lvClose(k, v) { clearTimeout(v.openT); clearInterval(v.wd); if (v.ws) { v.ws.onclose = v.ws.onerror = v.ws.onmessage = null; try { v.ws.close(); } catch {} } try { v.src?.disconnect(); v.sp?.disconnect(); } catch {} v.on = false; if (v.cap) lvEnd(k, v); lvRelease(k); }
// נפל? מנסים שוב, ואז חוזרים לדרך הרגילה בלי לנתק את השיחה
function lvFail(k, v, why, soft) { if (k.lv !== v) return; console.warn("live voice", why); const was = v.on; lvClose(k, v); k.lv = null; if (call !== k) return; k.ch?.send({ t: "lv", on: false });
  const no = /\b(limit|blocked|auth|quota)\b/.exec(String(why))?.[1]; if (soft) return lvStart(k); if (was && Date.now() - v.upAt > 6e4) k.lvN = 0; k.lvN = (k.lvN || 0) + 1;
  if (was && !no && k.lvN <= LV.tries) return setTimeout(() => lvStart(k), 800); k.lvDead = true; if (no === "limit") toast(T("lvLimit"), 4000); else if (was || k.lvAsk) toast(T("lvOff")); k.lvAsk = false; lvTick(); lvCancel(k); callVol(k); }
function lvStop(k) { if (call !== k) clearInterval(k.lvQt); const v = k.lv; if (!v) return; lvClose(k, v); lvHush(k); k.lv = null; }
// הצד השני הודיע שהוא מתרגם אצלו: אין צורך לתמלל ולתרגם גם מכאן
function lvSig(k, d) { if (d.t === "lvask") { lvAsked(k, d); return true; } if (d.t === "lvans") { lvAnswer(k, d); return true; } if (d.t === "lv") { k.peerLive = !!d.on && k.lvG?.ok === true; k.peerLiveAt = Date.now(); if (d.on && k.lvG && k.lvG.ok === false) k.ch?.send({ t: "lvans", n: k.lvG.n, ok: false }); return true; } if (d.t === "lvcap") { const c = k.caps.slice().reverse().find(x => x.who === "me" && x.lvw && Date.now() - x.t < 2e4); c ? updCap(c.id, { tr: d.tr, o: c.o || d.o, lvw: false }) : addCap({ id: rid(), who: "me", o: d.o, tr: d.tr }); return true; } return d.t === "cap" && !!k.lv?.on; }
const lvPeer = k => k.peerLive && Date.now() - k.peerLiveAt < 15000;
