/* ==========================================================================
   message-admin — Supabase Edge Function (NEW, separate from challenge-admin)
   --------------------------------------------------------------------------
   Sends a logged-in user's chat message to the admin's Telegram bot
   (@fardin_anime_hub_bot) with sender identity so the admin can reply/track.

   Actions (POST JSON):
     { action: "send", message: "..." }

   Auth:
     - The caller must send their Supabase access token as
       "Authorization: Bearer <user access token>". The function checks it
       against Supabase Auth (/auth/v1/user) and never trusts client data.
     - The admin can also send a signed-in admin probe with action "ping".

   Secrets (set once, same names as challenge-admin):
     TELEGRAM_BOT_TOKEN       BotFather token for @fardin_anime_hub_bot
     TELEGRAM_ADMIN_CHAT_ID   admin chat id (e.g. 7756230668) — required;
                              "ADMIN_CHAT_ID" is accepted as a fallback name.
   SUPABASE_URL / SUPABASE_ANON_KEY are provided automatically by Supabase.

   Rate limit (per user id, in-memory): 8 messages per 10 minutes.
   Message size: 1..1500 characters. HTML is escaped before Telegram.

   Deploy (JWT verification OFF so the function does its own auth):
     npx supabase functions deploy message-admin --no-verify-jwt \
       --project-ref ldzlefdklcgvqcbqibtt
   ========================================================================== */

const env = (k: string) => Deno.env.get(k) || "";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(obj: unknown, status = 200): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" },
  });
}

function escHtml(s: string): string {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ------------------------------------------------------------------ rate limit */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 8;
const tries: Record<string, { count: number; since: number }> = {};

function rateCheck(key: string): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  let rec = tries[key];
  if (!rec || now - rec.since >= WINDOW_MS) {
    rec = { count: 0, since: now };
    tries[key] = rec;
  }
  if (rec.count >= MAX_PER_WINDOW) {
    return { ok: false, retryAfter: Math.ceil((WINDOW_MS - (now - rec.since)) / 1000) };
  }
  rec.count++;
  /* tiny housekeeping so the map cannot grow without limit */
  const keys = Object.keys(tries);
  if (keys.length > 5000) {
    for (const k of keys) {
      if (now - tries[k].since >= WINDOW_MS) delete tries[k];
    }
  }
  return { ok: true, retryAfter: 0 };
}

/* ------------------------------------------------------------------ telegram */
const TG_API = "https://api.telegram.org";

function botToken(): string {
  return env("TELEGRAM_BOT_TOKEN");
}
function adminChatId(): string {
  return env("TELEGRAM_ADMIN_CHAT_ID") || env("ADMIN_CHAT_ID");
}
function chatIdOk(id: string): boolean {
  /* private chat id, group id (-100...) or @channel name; must look real */
  return /^-?\d{5,20}$/.test(id) || /^@[A-Za-z0-9_]{4,64}$/.test(id);
}

async function tgSend(text: string): Promise<{ ok: boolean; messageId?: number; error?: string }> {
  const token = botToken();
  const chat = adminChatId();
  if (!token) return { ok: false, error: "TELEGRAM_BOT_TOKEN is not set." };
  if (!chat || !chatIdOk(chat)) return { ok: false, error: "ADMIN_CHAT_ID / TELEGRAM_ADMIN_CHAT_ID is missing or invalid." };
  try {
    const r = await fetch(`${TG_API}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chat,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || j.ok === false) {
      console.error("telegram sendMessage failed:", j && j.description);
      return { ok: false, error: (j && j.description) || "Telegram rejected the message." };
    }
    return { ok: true, messageId: j.result && j.result.message_id };
  } catch (e) {
    console.error("telegram sendMessage error:", e);
    return { ok: false, error: "Telegram request failed." };
  }
}

/* ------------------------------------------------------------------ authenticate */
type UserInfo = { id: string; email: string; name: string };
async function authUser(req: Request): Promise<UserInfo | null> {
  const auth = req.headers.get("Authorization") || req.headers.get("authorization") || "";
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  if (!m) return null;
  const token = m[1].trim();
  if (!token) return null;
  const base = env("SUPABASE_URL");
  const anon = env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY") || "";
  if (!base || !anon) return null;
  try {
    const r = await fetch(`${base}/auth/v1/user`, {
      headers: { apikey: anon, Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return null;
    const u = await r.json().catch(() => null);
    if (!u || !u.id) return null;
    const meta = u.user_metadata || {};
    const fn = String(meta.first_name || "").trim();
    const ln = String(meta.last_name || "").trim();
    const name = String(meta.full_name || meta.name || meta.user_name || ((fn || ln) ? `${fn} ${ln}`.trim() : "") || "").trim();
    return {
      id: String(u.id),
      email: String(u.email || meta.email || ""),
      name,
    };
  } catch (e) {
    console.error("auth lookup failed:", e);
    return null;
  }
}

/* ------------------------------------------------------------------ handler */
export default async function (req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return json({ ok: false, message: "Method not allowed." }, 405);

  const url = new URL(req.url);
  let body: any = null;
  try { body = await req.json(); } catch (_) { body = null; }
  if (!body && url.searchParams.get("action")) body = { action: url.searchParams.get("action") };
  const action = String((body && body.action) || "send");
  if (action !== "send" && action !== "ping") {
    return json({ ok: false, message: "Unknown action." }, 400);
  }

  const user = await authUser(req);
  if (!user) {
    return json({ ok: false, message: "Please log in to chat with the admin." }, 401);
  }
  if (action === "ping") {
    return json({ ok: true, user: { id: user.id, name: user.name, email: user.email } });
  }

  /* message text */
  const raw = String((req.method === "POST" && body && body.message) || "");
  const message = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  if (!message) return json({ ok: false, message: "Write a message first." }, 400);
  if (message.length > 1500) return json({ ok: false, message: "Message is too long (max 1500 characters)." }, 400);

  /* chat id / bot checks before we count the try */
  if (!botToken()) return json({ ok: false, message: "Chat is not set up yet. Please try later." }, 503);
  const chat = adminChatId();
  if (!chat || !chatIdOk(chat)) return json({ ok: false, message: "ADMIN_CHAT_ID is not configured." }, 503);

  /* rate limit per account */
  const rl = rateCheck(user.id);
  if (!rl.ok) {
    return json({
      ok: false,
      message: `Too many messages. Wait ${rl.retryAfter} seconds and try again.`,
      retryAfter: rl.retryAfter,
    }, 429);
  }

  const when = new Date().toISOString();
  const shownName = user.name || (user.email ? user.email.split("@")[0] : "User");
  const text =
    "💬 <b>CHAT TO ADMIN</b>\n" +
    `<b>From:</b> ${escHtml(shownName)}\n` +
    `<b>Email:</b> ${escHtml(user.email || "—")}\n` +
    `<b>User ID:</b> <code>${escHtml(user.id)}</code>\n` +
    `<b>Time:</b> ${escHtml(when)}\n` +
    "────────────\n" +
    escHtml(message);

  const sent = await tgSend(text);
  if (!sent.ok) {
    console.error("message-admin send failed:", sent.error);
    return json({ ok: false, message: "Could not deliver your message. Please try again." }, 502);
  }
  return json({ ok: true, ticket: sent.messageId || null, sentAt: when });
}
