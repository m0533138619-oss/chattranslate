// WhatsTranslate – שרת תרגום ורישיונות (Cloudflare Worker, חינמי)
// משתנים שמוגדרים ב-Cloudflare: GROQ_KEY (סוד), ADMIN_KEY (סוד), ו-KV בשם LIC

const MODEL = "llama-3.3-70b-versatile";
const LANGS = { he:"עברית", en:"אנגלית", ar:"ערבית", ru:"רוסית", fr:"צרפתית", es:"ספרדית", de:"גרמנית", it:"איטלקית", pt:"פורטוגזית", yi:"יידיש", th:"תאילנדית", zh:"סינית", hi:"הינדית", uk:"אוקראינית", am:"אמהרית", tr:"טורקית", ro:"רומנית", pl:"פולנית", tl:"פיליפינית", ja:"יפנית" };
const LANG_EN = { he:"Hebrew", en:"English", ar:"Arabic", ru:"Russian", fr:"French", es:"Spanish", de:"German", it:"Italian", pt:"Portuguese", yi:"Yiddish", th:"Thai", zh:"Chinese", hi:"Hindi", uk:"Ukrainian", am:"Amharic", tr:"Turkish", ro:"Romanian", pl:"Polish", tl:"Filipino", ja:"Japanese" };

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });

    if (url.pathname === "/langs") return json(LANGS);

    if (url.pathname === "/check" && req.method === "POST") {
      const { license } = await req.json();
      const lic = await getLic(env, license);
      return json({ ok: !!(lic && lic.active), name: lic?.name || null });
    }

    if (url.pathname === "/translate" && req.method === "POST") {
      const { license, text, target } = await req.json();
      const lic = await getLic(env, license);
      if (!lic || !lic.active) return json({ error: "קוד רישיון לא בתוקף" }, 403);
      if (!text || !LANG_EN[target]) return json({ error: "בקשה חסרה" }, 400);
      if (text.length > 4000) return json({ error: "ההודעה ארוכה מדי" }, 400);
      const out = await groq(env, text, LANG_EN[target]);
      lic.count = (lic.count || 0) + 1; lic.last = new Date().toISOString();
      await env.LIC.put("lic:" + license, JSON.stringify(lic));
      return json({ text: out });
    }

    // ---- ניהול (רק עם ADMIN_KEY) ----
    if (url.pathname.startsWith("/admin")) {
      const key = url.searchParams.get("key") || req.headers.get("x-admin");
      if (!env.ADMIN_KEY || key !== env.ADMIN_KEY) return new Response("אין גישה", { status: 401 });
      if (url.pathname === "/admin/new" && req.method === "POST") {
        const { name } = await req.json();
        const code = "WT-" + crypto.randomUUID().slice(0, 8).toUpperCase();
        await env.LIC.put("lic:" + code, JSON.stringify({ name: name || "", active: true, count: 0, created: new Date().toISOString() }));
        return json({ code });
      }
      if (url.pathname === "/admin/toggle" && req.method === "POST") {
        const { code } = await req.json();
        const lic = await getLic(env, code); if (!lic) return json({ error: "לא נמצא" }, 404);
        lic.active = !lic.active; await env.LIC.put("lic:" + code, JSON.stringify(lic));
        return json({ active: lic.active });
      }
      if (url.pathname === "/admin/list") {
        const list = await env.LIC.list({ prefix: "lic:" });
        const rows = await Promise.all(list.keys.map(async k => ({ code: k.name.slice(4), ...JSON.parse(await env.LIC.get(k.name)) })));
        return json(rows);
      }
      return new Response(ADMIN_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }
    return json({ ok: true, service: "WhatsTranslate" });
  }
};

async function getLic(env, code) {
  if (!code) return null;
  const v = await env.LIC.get("lic:" + String(code).trim().toUpperCase());
  return v ? JSON.parse(v) : null;
}

async function groq(env, text, lang) {
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + env.GROQ_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL, temperature: 0.2,
      messages: [
        { role: "system", content: `You are a chat translator. Translate the user's WhatsApp message into ${lang}. Keep the tone, emojis, names and numbers. Return ONLY the translation, nothing else. If it is already in ${lang}, return it unchanged.` },
        { role: "user", content: text }
      ]
    })
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d?.error?.message || "Groq error");
  return d.choices[0].message.content.trim();
}

const ADMIN_HTML = `<!DOCTYPE html><html dir="rtl" lang="he"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>ניהול WhatsTranslate</title>
<style>body{font:16px system-ui;margin:0;background:#f4f6f5;color:#111}header{background:#075e54;color:#fff;padding:18px}main{padding:16px;max-width:900px;margin:auto}
table{width:100%;border-collapse:collapse;background:#fff}td,th{padding:10px;border-bottom:1px solid #ddd;text-align:right}button,input{font:inherit;padding:10px 14px}
button{background:#25d366;border:0;color:#fff;border-radius:6px;cursor:pointer}.off{background:#c0392b}</style>
<header><h1 style="margin:0">ניהול לקוחות – WhatsTranslate</h1></header><main>
<p><input id="nm" placeholder="שם הלקוח"> <button id="add">צור קוד רישיון חדש</button></p>
<p id="msg"></p><table><thead><tr><th>קוד</th><th>לקוח</th><th>תרגומים</th><th>שימוש אחרון</th><th>מצב</th></tr></thead><tbody id="tb"></tbody></table></main>
<script>{const k=new URLSearchParams(location.search).get('key');const h={'Content-Type':'application/json','x-admin':k};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function load(){const r=await (await fetch('/admin/list',{headers:h})).json();tb.innerHTML=r.map(x=>'<tr><td>'+esc(x.code)+'</td><td>'+esc(x.name)+'</td><td>'+esc(x.count)+'</td><td>'+esc((x.last||'').slice(0,16).replace('T',' '))+'</td><td><button class="'+(x.active?'':'off')+'" data-c="'+esc(x.code)+'">'+(x.active?'פעיל – לחץ לכיבוי':'כבוי – לחץ להפעלה')+'</button></td></tr>').join('')}
tb.onclick=async e=>{const c=e.target.dataset.c;if(!c)return;await fetch('/admin/toggle',{method:'POST',headers:h,body:JSON.stringify({code:c})});load()};
add.onclick=async()=>{const r=await (await fetch('/admin/new',{method:'POST',headers:h,body:JSON.stringify({name:nm.value})})).json();msg.textContent='נוצר קוד: '+r.code;nm.value='';load()};load()}</script></html>`;
