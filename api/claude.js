/* ─────────────────────────────────────────────────────────
   Vercel Serverless Function: /api/claude
   This runs on Vercel's server (not the browser), so it can
   call the Anthropic API without CORS issues.
   The webapp calls /api/claude instead of api.anthropic.com
───────────────────────────────────────────────────────── */

export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // CORS headers — allow your Vercel app to call this
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const CLAUDE_KEY   = process.env.VITE_CLAUDE_KEY;
  const CLAUDE_MODEL = process.env.VITE_CLAUDE_MODEL || 'claude-haiku-4-5-20251001';

  if (!CLAUDE_KEY) {
    return res.status(500).json({
      error: 'VITE_CLAUDE_KEY not set in Vercel environment variables'
    });
  }

  try {
    const { prompt, max_tokens = 700 } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'prompt is required' });
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type':      'application/json',
        'x-api-key':         CLAUDE_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model:      CLAUDE_MODEL,
        max_tokens,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error?.message || `Anthropic API error: ${response.status}`
      });
    }

    // Return the text content directly
    return res.status(200).json({
      content: data.content[0].text
    });

  } catch (err) {
    console.error('[Claude proxy error]', err);
    return res.status(500).json({ error: err.message || 'Proxy error' });
  }
}
