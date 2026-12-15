// מעביר בקשות תרגום לשרת (כדי לעקוף את ההגבלות של דף הוואטסאפ)
const DEFAULT_SERVER = "https://whatstranslate.SUBDOMAIN.workers.dev";

// תרגום חינמי בלי חשבון (גוגל) – פועל כל עוד לא הוגדר שרת משלך
async function freeTranslate(text, target) {
  const u = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&dt=t&tl=" + encodeURIComponent(target) + "&q=" + encodeURIComponent(text);
  const d = await (await fetch(u)).json();
  return { text: d[0].map(x => x[0]).join("") };
}

chrome.runtime.onMessage.addListener((msg, _s, reply) => {
  (async () => {
    const { server = DEFAULT_SERVER, license = "" } = await chrome.storage.sync.get(["server", "license"]);
    if (server.includes("SUBDOMAIN")) {
      try {
        if (msg.path === "/check") return reply({ ok: true });
        reply(await freeTranslate(msg.body.text, msg.body.target));
      } catch (e) { reply({ error: "התרגום נכשל" }); }
      return;
    }
    try {
      const r = await fetch(server + msg.path, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ license, ...msg.body })
      });
      reply(await r.json());
    } catch (e) { reply({ error: "אין חיבור לשרת" }); }
  })();
  return true;
});
