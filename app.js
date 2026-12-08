const $ = (id) => document.getElementById(id);
const WORDS_PER_SECOND = 2.5; // andaza: Roman Urdu bolne ki raftar

let ratio = "9:16";

// ---- Settings save/load (sirf is phone ke browser mein) ----
function saveSettings() {
  try {
    localStorage.setItem("cpl_settings", JSON.stringify({
      topic: $("topic").value,
      mood: $("mood").value,
      duration: $("duration").value,
      ratio,
      script: $("script").value
    }));
  } catch (e) {}
}

function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem("cpl_settings") || "null");
    if (!s) return;
    $("topic").value = s.topic || "";
    $("mood").value = s.mood || "Motivational";
    $("duration").value = s.duration || "60";
    $("script").value = s.script || "";
    setRatio(s.ratio || "9:16");
  } catch (e) {}
}

// ---- Format (9:16 / 16:9) ----
function setRatio(r) {
  ratio = r;
  document.querySelectorAll(".fmt").forEach((b) =>
    b.classList.toggle("active", b.dataset.ratio === r)
  );
  const p = $("preview");
  p.className = "preview " + (r === "9:16" ? "r916" : "r169");
  p.firstElementChild.textContent = r;
}

document.querySelectorAll(".fmt").forEach((b) =>
  b.addEventListener("click", () => { setRatio(b.dataset.ratio); saveSettings(); })
);

// ---- Prompt banana ----
$("makePrompt").addEventListener("click", () => {
  const topic = $("topic").value.trim();
  if (!topic) { alert("Pehle topic likhein."); return; }
  const seconds = Number($("duration").value);
  const words = Math.round(seconds * WORDS_PER_SECOND);
  const scenes = Math.max(3, Math.round(seconds / (ratio === "9:16" ? 8 : 15)));
  const kind = ratio === "9:16" ? "YouTube Short" : "lambi YouTube video";

  $("promptOut").value =
`Tum ek mahir Roman Urdu story writer ho.
Ek ${$("mood").value} kahani likho ${kind} ke liye.

Topic: ${topic}
Zaban: Sirf Roman Urdu (Urdu alfaaz English huroof mein)
Lambai: taqreeban ${words} alfaaz
Scenes: ${scenes} scenes

Qawaid:
- Shuru ke pehle 3 second mein mazboot hook ho.
- Har scene alag paragraph mein ho, scenes ke darmiyan ek khali line.
- Seedhi, asaan zaban, voice-over ke liye munasib.
- Aakhir mein ek chhota sa motivational paigham.
- Kisi scene ke aage "Scene 1" jaisa label na likho, sirf kahani likho.`;
  saveSettings();
});

$("copyPrompt").addEventListener("click", async () => {
  const text = $("promptOut").value;
  if (!text) { alert("Pehle prompt banayein."); return; }
  try {
    await navigator.clipboard.writeText(text);
    alert("Prompt copy ho gaya.");
  } catch (e) {
    $("promptOut").select();
    alert("Text select ho gaya, ab manually copy karein.");
  }
});

// ---- Script ko scenes mein todna ----
$("split").addEventListener("click", () => {
  const raw = $("script").value.trim();
  const box = $("scenes");
  box.innerHTML = "";
  if (!raw) { $("stats").textContent = "Pehle script paste karein."; return; }

  const parts = raw.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
  let totalWords = 0;

  parts.forEach((text, i) => {
    const words = text.split(/\s+/).length;
    totalWords += words;
    const sec = Math.max(1, Math.round(words / WORDS_PER_SECOND));

    const card = document.createElement("div");
    card.className = "scene";
    const h = document.createElement("h3");
    h.textContent = "Scene " + (i + 1);
    const p = document.createElement("p");
    p.textContent = text;
    const s = document.createElement("small");
    s.textContent = words + " alfaaz, taqreeban " + sec + " second";
    card.append(h, p, s);
    box.appendChild(card);
  });

  const total = Math.round(totalWords / WORDS_PER_SECOND);
  $("stats").textContent =
    parts.length + " scenes, " + totalWords + " alfaaz, taqreeban " +
    total + " second (" + (total / 60).toFixed(1) + " minute). Yeh sirf andaza hai.";
  saveSettings();
});

["topic", "mood", "duration", "script"].forEach((id) =>
  $(id).addEventListener("change", saveSettings)
);

loadSettings();
$("genScript").addEventListener("click", async () => {
  const prompt = $("promptOut").value.trim();
  if (!prompt) { alert("Pehle Prompt banayein."); return; }
  const btn = $("genScript");
  const st = $("genStatus");
  btn.disabled = true;
  st.textContent = "Script ban rahi hai, intezar karein...";
  try {
    const r = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt })
    });
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Masla aaya");
    $("script").value = d.script;
    saveSettings();
    st.textContent = "Script aa gayi. Neeche 'Scenes mein todein' dabayein.";
  } catch (e) {
    st.textContent = "Error: " + e.message;
  }
  btn.disabled = false;
});