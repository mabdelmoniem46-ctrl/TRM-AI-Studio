// TRM AI Studio v2.5 — secure OpenAI chat backend.
// Keep OPENAI_API_KEY on the server; never expose it to browser code.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const PORT = Number(process.env.PORT || 8787);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4.1-mini';
const MAX_BODY = 1_000_000;

function send(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(JSON.stringify(data));
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > MAX_BODY) {
        reject(Object.assign(new Error('Request is too large.'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolve(JSON.parse(body || '{}')); }
      catch { reject(Object.assign(new Error('Invalid JSON request.'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}
function extractOutputText(data) {
  if (typeof data.output_text === 'string' && data.output_text.trim()) return data.output_text.trim();
  const chunks = [];
  for (const item of (data.output || [])) {
    for (const part of (item.content || [])) {
      if (part.type === 'output_text' && part.text) chunks.push(part.text);
    }
  }
  return chunks.join('\n').trim();
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/TRM_AI_Studio.html')) {
  return fs.readFile(path.join(__dirname, 'TRM_AI_Studio.html'), (err, html) => {
    if (err) {
      return send(res, 500, { ok: false, message: 'Could not load TRM AI Studio interface.' });
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  });
}
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return send(res, 200, {
      ok: true,
      name: 'TRM AI Backend',
      providerConfigured: Boolean(OPENAI_API_KEY),
      provider: OPENAI_API_KEY ? 'OpenAI' : null,
      model: OPENAI_MODEL,
      capabilities: { chat: Boolean(OPENAI_API_KEY), image: false, enhance: false, talkingPhoto: false }
    });
  }
  if (req.method === 'POST' && url.pathname === '/api/ai/chat') {
    let payload;
    try { payload = await readJson(req); }
    catch (err) { return send(res, err.status || 400, { ok: false, message: err.message || 'Could not read request.' }); }
    const message = typeof payload.message === 'string' ? payload.message.trim() : '';
    if (!message) return send(res, 400, { ok: false, message: 'Please enter a message.' });
    if (message.length > 12000) return send(res, 413, { ok: false, message: 'Message is too long (maximum 12,000 characters).' });
    if (!OPENAI_API_KEY) return send(res, 503, { ok: false, code: 'OPENAI_NOT_CONFIGURED', message: 'OpenAI is not configured on the server. Add OPENAI_API_KEY to the server environment. No AI request was sent.' });

    const mode = String(payload.mode || 'general');
    const locale = String(payload.locale || 'en').slice(0, 20);
    const instructionsByMode = {
      general: 'You are the helpful general-purpose assistant inside TRM AI Studio.',
      creative: 'You are a creative director inside TRM AI Studio. Help with visual concepts, design, and production ideas.',
      edit: 'You are the editing assistant inside TRM AI Studio. Explain suggested edits clearly. Do not claim to have changed the project unless a tool actually did so.',
      script: 'You are a professional scriptwriter inside TRM AI Studio. Create engaging scripts and production-ready scene plans.'
    };
    try {
      const upstream = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          instructions: `${instructionsByMode[mode] || instructionsByMode.general} Respond in the user's language; interface locale is ${locale}.`,
          input: message,
          max_output_tokens: 1200
        })
      });
      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const apiMessage = data?.error?.message || `OpenAI request failed (HTTP ${upstream.status}).`;
        const code = data?.error?.code || 'OPENAI_REQUEST_FAILED';
        const safeMessage = upstream.status === 401
          ? 'OpenAI rejected the server API key. Check that the key is valid and active.'
          : upstream.status === 429
            ? 'OpenAI rate limit or API billing limit reached. Check your API usage and billing settings.'
            : apiMessage;
        return send(res, upstream.status === 401 ? 502 : upstream.status, { ok: false, code, message: safeMessage });
      }
      const reply = extractOutputText(data);
      if (!reply) return send(res, 502, { ok: false, code: 'EMPTY_AI_RESPONSE', message: 'OpenAI returned no text. Please try again.' });
      return send(res, 200, { ok: true, reply, provider: 'OpenAI', model: data.model || OPENAI_MODEL, usage: data.usage || null });
    } catch (err) {
      return send(res, 502, { ok: false, code: 'AI_CONNECTION_FAILED', message: 'Could not reach OpenAI. Check the server internet connection and try again.' });
    }
  }
  if (req.method === 'POST' && ['/api/ai/image', '/api/ai/enhance', '/api/ai/talking-photo'].includes(url.pathname)) {
    return send(res, 501, { ok: false, code: 'FEATURE_NOT_CONNECTED', message: 'This AI feature is not connected yet. No generation was performed.' });
  }
  return send(res, 404, { ok: false, message: 'Route not found.' });
});
server.listen(PORT, () => console.log(`TRM AI Backend listening on port ${PORT}`));
