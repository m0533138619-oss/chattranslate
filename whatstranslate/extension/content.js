// WhatsTranslate – מוסיף כפתור תרגום לכל צ'אט בוואטסאפ ווב
{
  const LANGS = { off:"ללא תרגום", en:"אנגלית", ar:"ערבית", ru:"רוסית", fr:"צרפתית", es:"ספרדית", de:"גרמנית", it:"איטלקית", pt:"פורטוגזית", yi:"יידיש", th:"תאילנדית", zh:"סינית", hi:"הינדית", uk:"אוקראינית", am:"אמהרית", tr:"טורקית", ro:"רומנית", pl:"פולנית", tl:"פיליפינית", ja:"יפנית" };
  const MY_LANG = "he";
  const cache = new Map();
  let contactLangs = {};
  chrome.storage.local.get("contactLangs", d => { contactLangs = d.contactLangs || {}; });

  const ask = (path, body) => new Promise(res => chrome.runtime.sendMessage({ path, body }, res));
  const chatName = () => document.querySelector("#main header span[dir='auto']")?.textContent?.trim() || "";
  const langFor = () => contactLangs[chatName()] || "off";

  async function translate(text, target) {
    const k = target + "|" + text;
    if (cache.has(k)) return cache.get(k);
    const r = await ask("/translate", { text, target });
    if (r?.text) cache.set(k, r.text);
    return r;
  }

  // ---- כפתור בחירת שפה בראש הצ'אט ----
  function addHeaderButton() {
    const header = document.querySelector("#main header");
    if (!header || header.querySelector(".wt-lang")) return;
    const sel = document.createElement("select");
    sel.className = "wt-lang"; sel.title = "שפת התרגום לאיש קשר זה";
    sel.innerHTML = Object.entries(LANGS).map(([c, n]) => `<option value="${c}">${c === "off" ? n : "תרגום: " + n}</option>`).join("");
    sel.value = langFor();
    sel.onchange = () => {
      contactLangs[chatName()] = sel.value;
      chrome.storage.local.set({ contactLangs });
      document.querySelectorAll(".wt-tr").forEach(e => e.remove());
      document.querySelectorAll("[data-wt]").forEach(e => delete e.dataset.wt);
      scanMessages();
    };
    header.appendChild(sel);
  }

  // ---- תרגום הודעות נכנסות לעברית, מתחת להודעה ----
  function scanMessages() {
    if (langFor() === "off") return;
    document.querySelectorAll("#main .message-in span.selectable-text:not([data-wt])").forEach(async span => {
      span.dataset.wt = "1";
      const text = span.innerText.trim(); if (!text) return;
      const r = await translate(text, MY_LANG);
      if (!r?.text || r.text === text) return;
      const d = document.createElement("div");
      d.className = "wt-tr"; d.textContent = r.text;
      span.closest(".copyable-text")?.appendChild(d) || span.after(d);
    });
  }

  // ---- כפתור "תרגם" ליד שדה הכתיבה ----
  function addSendButton() {
    const footer = document.querySelector("#main footer");
    if (!footer || footer.querySelector(".wt-send")) return;
    const b = document.createElement("button");
    b.className = "wt-send"; b.type = "button"; b.textContent = "תרגם";
    b.onclick = async () => {
      const lang = langFor();
      if (lang === "off") return toast("קודם בחר שפה למעלה, בראש הצ'אט");
      const box = footer.querySelector("div[contenteditable='true']");
      const text = box?.innerText.trim(); if (!text) return;
      b.textContent = "מתרגם…";
      const r = await translate(text, lang);
      b.textContent = "תרגם";
      if (!r?.text) return toast(r?.error || "התרגום נכשל");
      preview(r.text, () => { box.focus(); document.execCommand("selectAll"); document.execCommand("insertText", false, r.text); });
    };
    footer.appendChild(b);
  }

  function preview(text, onOk) {
    document.querySelector(".wt-pop")?.remove();
    const p = document.createElement("div"); p.className = "wt-pop";
    p.innerHTML = `<div class="wt-pop-t"></div><div class="wt-pop-b"><button class="ok">אשר והכנס</button><button class="no">ביטול</button></div>`;
    p.querySelector(".wt-pop-t").textContent = text;
    p.querySelector(".ok").onclick = () => { onOk(); p.remove(); };
    p.querySelector(".no").onclick = () => p.remove();
    document.body.appendChild(p);
  }
  function toast(t) { const d = document.createElement("div"); d.className = "wt-toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3000); }

  new MutationObserver(() => { addHeaderButton(); addSendButton(); scanMessages(); })
    .observe(document.body, { childList: true, subtree: true });
}
