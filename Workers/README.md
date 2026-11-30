# AI Proxy (Cloudflare Worker)

This keeps your Groq / Gemini keys **off the website**. The browser only knows the Worker URL.

## One-time setup

1. Cloudflare dashboard → **Workers & Pages** → **Create Worker** → paste `ai-proxy.js` → Deploy.
2. Open the Worker → **Settings → Variables and Secrets** → add secrets:
   - `GROQ_KEYS` = your keys separated by commas: `gsk_...,gsk_...,gsk_...`
   - `GEMINI_KEYS` = `AQ...,AQ...` (optional, only if you use Gemini)
3. Copy the Worker URL (e.g. `https://fardin-ai-proxy.your-name.workers.dev`).
4. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
   - Name: `AI_PROXY_URL`
   - Value: the Worker URL from step 3.
5. Re-run the **Deploy to GitHub Pages** workflow.

After that, the deploy no longer injects keys into `JS/script.js` — the only thing in the browser is the proxy URL.

## Verify

Open the live site, open DevTools → Network, send a chat message. You should see a POST to your `workers.dev` URL, and no request directly to `api.groq.com` or `generativelanguage.googleapis.com`.

If you remove `AI_PROXY_URL`, the site falls back to the old build-time key injection (less secure).
