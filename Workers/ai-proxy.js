/* =====================================================================
   Fardin's Anime Hub - AI proxy (Cloudflare Worker)
   ---------------------------------------------------------------------
   Keeps Groq / Gemini keys on the server. The browser only ever sees
   this Worker URL.

   Setup:
   1. Cloudflare dashboard -> Workers & Pages -> Create Worker.
   2. Paste this file into the worker editor and deploy.
   3. Worker -> Settings -> Variables and Secrets -> add secrets:
        GROQ_KEYS   = key1,key2,key3        (comma separated)
        GEMINI_KEYS = key1,key2             (comma separated, optional)
   4. Copy the worker URL, e.g. https://fardin-ai-proxy.<account>.workers.dev
   5. GitHub repo -> Settings -> Secrets and variables -> Actions:
        AI_PROXY_URL = <that worker URL>
   6. Re-run the Pages deploy. When AI_PROXY_URL is set, the workflow
      stops injecting keys into script.js.
   ===================================================================== */

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';

function keys(env, name) {
  return String(env[name] || '').split(',').map(function (k) { return k.trim(); }).filter(Boolean);
}

async function groq(env, action, payload) {
  const list = keys(env, 'GROQ_KEYS');
  if (!list.length) return json({ error: 'No GROQ_KEYS configured on the Worker' }, 500);
  const url = action === 'models' ? GROQ_MODELS_URL : GROQ_URL;
  let lastStatus = 500;
  for (const key of list) {
    const res = await fetch(url, {
      method: action === 'models' ? 'GET' : 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json'
      },
      body: action === 'models' ? undefined : JSON.stringify(payload)
    });
    if (res.ok) {
      const data = await res.json();
      return json({ ok: true, provider: 'groq', data: data }, 200);
    }
    lastStatus = res.status;
    if (res.status === 429 || res.status === 401 || res.status === 403 || res.status >= 500) continue;
    const data = await res.json().catch(function () { return { error: 'Groq error' }; });
    return json({ ok: false, provider: 'groq', error: data }, res.status);
  }
  return json({ ok: false, provider: 'groq', error: 'All Groq keys exhausted' }, lastStatus);
}

async function gemini(env, action, payload, model) {
  const list = keys(env, 'GEMINI_KEYS');
  if (!list.length) return json({ error: 'No GEMINI_KEYS configured on the Worker' }, 500);
  const useModel = String(model || 'gemini-3.6-flash').replace(/^models\//, '');
  const base = 'https://generativelanguage.googleapis.com/v1beta/models/';
  let lastStatus = 500;
  for (const key of list) {
    const url = action === 'models'
      ? 'https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(key)
      : base + encodeURIComponent(useModel) + ':generateContent?key=' + encodeURIComponent(key);
    const res = await fetch(url, {
      method: action === 'models' ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: action === 'models' ? undefined : JSON.stringify(payload)
    });
    if (res.ok) {
      const data = await res.json();
      return json({ ok: true, provider: 'gemini', data: data }, 200);
    }
    lastStatus = res.status;
    if (res.status === 429 || res.status === 401 || res.status === 403 || res.status >= 500) continue;
    const data = await res.json().catch(function () { return { error: 'Gemini error' }; });
    return json({ ok: false, provider: 'gemini', error: data }, res.status);
  }
  return json({ ok: false, provider: 'gemini', error: 'All Gemini keys exhausted' }, lastStatus);
}

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return json({ ok: true }, 200);
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
    let body;
    try { body = await request.json(); } catch (e) { return json({ error: 'Invalid JSON' }, 400); }
    const provider = body.provider === 'gemini' ? 'gemini' : 'groq';
    const action = body.action === 'models' ? 'models' : 'chat';
    try {
      if (provider === 'groq') return await groq(env, action, body.payload);
      return await gemini(env, action, body.payload, body.model);
    } catch (e) {
      return json({ error: String(e && e.message ? e.message : e) }, 500);
    }
  }
};
