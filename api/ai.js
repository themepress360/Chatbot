// api/ai.js

export const config = {
  runtime: "nodejs18.x"
};

export default async function handler(req, res) {
  // --- FIXED CORS HEADER BLOCK ---
  const allowedOrigins = [
    "https://growpixel.co",
    "https://www.growpixel.co",
    "https://growpixel.webflow.io", // Webflow preview domain
    "http://localhost:3000",
    "http://127.0.0.1:3000"
  ];

  const origin = req.headers.origin;
  const allowOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

  res.setHeader("Access-Control-Allow-Origin", allowOrigin);
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization, Accept"
  );

  // OPTIONS request MUST end here
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  // ---------------------------------------------------

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Parse body
  let body;
  try {
    body = typeof req.body === "object" ? req.body : JSON.parse(req.body);
  } catch (e) {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  const { prompt, context } = body;

  if (!prompt) {
    return res.status(400).json({ error: "Missing prompt" });
  }

  // Get env var
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing GROQ_API_KEY" });
  }

  // Build Groq request
  const payload = {
    model: "gemma-2.1-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that rewrites and summarizes project briefs."
      },
      {
        role: "user",
        content: `Context: ${JSON.stringify(context)}\n\nPrompt: ${prompt}`
      }
    ],
    temperature: 0.2,
    max_tokens: 800
  };

  try {
    const groqResp = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(payload)
      }
    );

    const data = await groqResp.json();

    return res.status(200).json({
      ok: true,
      text: data?.choices?.[0]?.message?.content || "",
      raw: data
    });
  } catch (err) {
    return res.status(500).json({ error: "Groq failure", detail: String(err) });
  }
}
