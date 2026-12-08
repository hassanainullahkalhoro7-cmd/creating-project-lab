export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Sirf POST chalta hai" });
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    return res.status(500).json({ error: "GEMINI_API_KEY Vercel mein set nahi hai" });
  }
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const prompt = req.body && req.body.prompt;
  if (!prompt || typeof prompt !== "string" || prompt.length > 4000) {
    return res.status(400).json({ error: "Prompt theek nahi hai" });
  }
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      }
    );
    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({
        error: (data.error && data.error.message) || "Gemini ne error diya"
      });
    }
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.map((p) => p.text || "").join("").trim();
    if (!text) return res.status(502).json({ error: "Gemini ne khali jawab diya" });
    return res.status(200).json({ script: text });
  } catch (e) {
    return res.status(500).json({ error: "Server mein masla aaya" });
  }
}