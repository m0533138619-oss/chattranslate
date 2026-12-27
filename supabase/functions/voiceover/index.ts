// תרגום הודעה קולית בקול של מי ששלח אותה (Gemini Live Translate).
// קלט: { message_id, lang, pcm }  pcm = PCM16 mono 16kHz ב-base64. פלט: { pcm } = PCM16 mono 24kHz ב-base64
// סודות: GEMINI_API_KEY. רשות: VO_MODEL להחלפת הדגם
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const out = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const MODEL = Deno.env.get("VO_MODEL") || "gemini-3.5-live-translate-preview", RATE = 32000, MAX_SEC = 120, CH = 3200;
const dec = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const enc = (a: Uint8Array) => { let s = ""; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };

function translate(pcm: Uint8Array, lang: string): Promise<Uint8Array> {
  return new Promise((res, rej) => {
    const ws = new WebSocket(`wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${Deno.env.get("GEMINI_API_KEY")}`);
    const parts: Uint8Array[] = []; let quiet = 0, sent = false, over = false; const sec = pcm.length / RATE;
    const end = (e?: Error) => { if (over) return; over = true; clearTimeout(hard); clearTimeout(quiet); try { ws.close(); } catch { /* סגור */ }
      const n = parts.reduce((x, p) => x + p.length, 0); if (e && !n) return rej(e); if (!n) return rej(new Error("no audio"));
      const o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } res(o); };
    const hard = setTimeout(() => end(new Error("timeout")), (sec + 25) * 1000);
    const still = () => { clearTimeout(quiet); if (sent) quiet = setTimeout(() => end(), 3500); };
    ws.onopen = () => ws.send(JSON.stringify({ setup: { model: `models/${MODEL}`, generationConfig: { responseModalities: ["AUDIO"], translationConfig: { targetLanguageCode: lang, echoTargetLanguage: true } } } }));
    ws.onerror = () => end(new Error("connection")); ws.onclose = () => end(new Error("closed"));
    ws.onmessage = async ev => {
      const m = JSON.parse(typeof ev.data === "string" ? ev.data : await new Response(ev.data).text());
      if (m.setupComplete) { // שקט קצר בסוף עוזר לדגם לסיים את המשפט האחרון
        const all = new Uint8Array(pcm.length + RATE * 2); all.set(pcm);
        for (let i = 0; i < all.length && !over; i += CH) { ws.send(JSON.stringify({ realtimeInput: { audio: { data: enc(all.subarray(i, i + CH)), mimeType: "audio/pcm;rate=16000" } } })); await new Promise(r => setTimeout(r, 95)); }
        if (!over) { ws.send(JSON.stringify({ realtimeInput: { audioStreamEnd: true } })); sent = true; still(); } return; }
      for (const p of m.serverContent?.modelTurn?.parts || []) if (p.inlineData?.data) { parts.push(dec(p.inlineData.data)); still(); }
    };
  });
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: req.headers.get("Authorization") || "" } } });
    const { data: u } = await sb.auth.getUser(); if (!u?.user) return out({ error: "auth" }, 401);
    const { message_id, lang, pcm } = await req.json(); if (!/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(lang || "")) return out({ error: "lang" }, 400);
    // הרשאות מסד הנתונים מחזירות את ההודעה רק למי שנמצא בשיחה. בלי אישור של השולח לא יוצרים קול
    const { data: m } = await sb.from("messages").select("id,kind,meta").eq("id", message_id).maybeSingle();
    if (!m || m.kind !== "voice") return out({ error: "message" }, 404); if (!m.meta?.vc) return out({ error: "consent" }, 403);
    const a = dec(pcm || ""); if (a.length < RATE / 2 || a.length > RATE * MAX_SEC) return out({ error: "length" }, 400);
    return out({ pcm: enc(await translate(a, lang)) });
  } catch (e) { console.error(e); return out({ error: "failed" }, 500); }
});
