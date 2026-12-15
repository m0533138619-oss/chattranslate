chrome.storage.sync.get("license", d => { lic.value = d.license || ""; });
save.onclick = async () => {
  const license = lic.value.trim().toUpperCase();
  await chrome.storage.sync.set({ license });
  st.textContent = "בודק…";
  chrome.runtime.sendMessage({ path: "/check", body: { license } }, r => {
    st.textContent = r?.ok ? "הקוד פעיל. אפשר להתחיל לתרגם." : (r?.error || "הקוד לא בתוקף");
  });
};
