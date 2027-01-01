export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const messages = [];
    const sys = body.systemInstruction?.parts?.map(p => p.text).join('\n');
    if (sys) messages.push({ role: 'system', content: sys });
    for (const c of body.contents || []) {
      const text = (c.parts || []).map(p => p.text || '').join('\n');
      if (text) messages.push({ role: c.role === 'model' ? 'assistant' : 'user', content: text });
    }
    if (!messages.length) messages.push({ role: 'user', content: 'Olá' });
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + process.env.GROQ_API_KEY
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages,
        temperature: body.generationConfig?.temperature ?? 0.7,
        max_tokens: body.generationConfig?.maxOutputTokens ?? 1024
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json(data);
    const text = data.choices?.[0]?.message?.content || '';
    return res.status(200).json({
      candidates: [{ content: { role: 'model', parts: [{ text }] } }]
    });
  } catch (e) {
    return res.status(500).json({ error: String(e) });
  }
}
