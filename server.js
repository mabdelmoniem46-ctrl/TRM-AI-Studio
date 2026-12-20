
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 8787);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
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
        reject(Object.assign(new Error('Request too large.'), { status: 413 }));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        reject(Object.assign(new Error('Invalid JSON.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204, {});

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' &&
      (url.pathname === '/' || url.pathname === '/TRM_AI_Studio.html')) {
    return fs.readFile(path.join(__dirname, 'TRM_AI_Studio.html'), (err, html) => {
      if (err) return send(res, 500, {
        ok: false,
        message: 'Could not load TRM AI Studio interface.'
      });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    });
  }

  if (req.method === 'GET' && url.pathname === '/api/health') {
    return send(res, 200, {
      ok: true,
      name: 'TRM AI Backend',
      providerConfigured: Boolean(GROQ_API_KEY),
      provider: GROQ_API_KEY ? 'Groq' : null,
      model: GROQ_MODEL,
      capabilities: {
        chat: Boolean(GROQ_API_KEY),
        image: false,
        enhance: false,
        talkingPhoto: false
      }
    });
  }

  if (req.method === 'POST' && url.pathname === '/api/ai/chat') {
    let payload;

    try {
      payload = await readJson(req);
    } catch (err) {
      return send(res, err.status || 400, {
        ok: false,
        message: err.message || 'Could not read request.'
      });
    }

    const message = typeof payload.message === 'string'
      ? payload.message.trim()
      : '';

    if (!message) return send(res, 400, {
      ok: false,
      message: 'Please enter a message.'
    });

    if (message.length > 12000) return send(res, 413, {
      ok: false,
      message: 'Message is too long.'
    });

    if (!GROQ_API_KEY) return send(res, 503, {
      ok: false,
      message: 'Groq API key is not configured.'
    });

    const mode = String(payload.mode || 'general');
    const locale = String(payload.locale || 'en').slice(0, 20);

    const instructionsByMode = {
      general: 'You are the helpful general-purpose assistant inside TRM AI Studio.',
      creative: 'You are a creative director inside TRM AI Studio. Help with visual concepts and design.',
      edit: 'You are the editing assistant inside TRM AI Studio. Do not claim edits were made unless they were.',
      script: 'You are a professional scriptwriter inside TRM AI Studio.'
    };

    try {
      const upstream = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: GROQ_MODEL,
            messages: [
              {
                role: 'system',
                content: `${instructionsByMode[mode] || instructionsByMode.general} Respond in the user's language. Interface locale: ${locale}.`
              },
              {
                role: 'user',
                content: message
              }
            ],
            max_tokens: 1200
          })
        }
      );

      const data = await upstream.json().catch(() => ({}));

      if (!upstream.ok) {
        const apiMessage = data?.error?.message ||
          `Groq request failed (HTTP ${upstream.status}).`;

        return send(res, upstream.status, {
          ok: false,
          code: 'GROQ_REQUEST_FAILED',
          message: upstream.status === 401
            ? 'Groq rejected the API key. Check the key in Render.'
            : upstream.status === 429
              ? 'Groq usage limit reached. Check your Groq limits.'
              : apiMessage
        });
      }

      const reply = data?.choices?.[0]?.message?.content?.trim();

      if (!reply) return send(res, 502, {
        ok: false,
        message: 'Groq returned an empty response.'
      });

      return send(res, 200, {
        ok: true,
        reply,
        provider: 'Groq',
        model: data.model || GROQ_MODEL,
        usage: data.usage || null
      });

    } catch (err) {
      return send(res, 502, {
        ok: false,
        code: 'GROQ_CONNECTION_FAILED',
        message: 'Could not connect to Groq. Please try again.'
      });
    }
  }

  if (req.method === 'POST' &&
      ['/api/ai/image', '/api/ai/enhance', '/api/ai/talking-photo'].includes(url.pathname)) {
    return send(res, 501, {
      ok: false,
      code: 'FEATURE_NOT_CONNECTED',
      message: 'This AI feature is not connected yet.'
    });
  }

  return send(res, 404, {
    ok: false,
    message: 'Route not found.'
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`TRM AI Backend listening on port ${PORT}`);
});
