// ================================================================
//  challenge-admin  -  "Challenge Admin" for Fardin's Anime Hub
//
//  One Edge Function, two jobs:
//    1. Browser POST { action:"send", gameKey, gameName, email, note,
//       userName, turnstileToken }
//       -> saves the challenge and sends a Telegram message to the admin
//          with [Accept] [Decline] buttons.
//       -> if Telegram is not configured, emails the admin through Resend
//          (the same mail path as the sign-in codes).
//    2. Telegram webhook POST (header X-Telegram-Bot-Api-Secret-Token)
//       -> handles callback_query challenge:accept:<id> / challenge:decline:<id>
//       -> emails the player (decline / accept + game link) through Resend
//       -> edits the Telegram message to show Accepted / Declined and
//          removes the buttons (a second tap cannot send a second mail).
//
//  Secrets (project -> Edge Functions -> Secrets):
//    SUPABASE_URL                (already set for auth-otp)
//    SUPABASE_SERVICE_ROLE_KEY   (already set)
//    TURNSTILE_SECRET_KEY        (already set)
//    TELEGRAM_BOT_TOKEN          BotFather token
//    TELEGRAM_ADMIN_CHAT_ID      admin chat id (e.g. 7756230668)
//    RESEND_API_KEY              for the player reply / admin fallback mail
//    ADMIN_EMAIL                 admin email (fallback when Telegram is off)
//    TELEGRAM_WEBHOOK_SECRET     any long random string
//  Optional:
//    CHALLENGE_FROM              "Fardin Anime Hub <no-reply@your-domain.com>"
//                                (falls back to OTP_FROM, then onboarding@resend.dev)
//    SITE_URL                    public site url (game link in the accept mail)
//    TURNSTILE_REQUIRED          "false" only for local tests
// ================================================================

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-telegram-bot-api-secret-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });

const env = (k: string) => Deno.env.get(k) || "";
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
  );
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ---------------------------------------------------------------- turnstile
async function turnstileOk(token: string, ip: string): Promise<boolean> {
  const secret = env("TURNSTILE_SECRET_KEY");
  if (!secret) {
    if (env("TURNSTILE_REQUIRED").toLowerCase() === "false") return true;
    console.error("TURNSTILE_SECRET_KEY missing");
    return false;
  }
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form,
  });
  const j = await r.json().catch(() => ({ success: false }));
  if (!j.success) console.warn("turnstile said no:", j["error-codes"]);
  return !!j.success;
}

// -------------------------------------------------------------------- supabase
function service() {
  return {
    url: env("SUPABASE_URL"),
    key: env("SUPABASE_SERVICE_ROLE_KEY"),
  };
}

async function sb(path: string, opts: RequestInit = {}): Promise<any> {
  const { url, key } = service();
  if (!url || !key) throw new Error("supabase service env missing");
  const r = await fetch(`${url}/rest/v1/${path}`, {
    ...opts,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(opts.headers || {}),
    },
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`supabase ${path} -> ${r.status} ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}

// ------------------------------------------------------------------- resend
function mailShell(title: string, inner: string): string {
  return `<div style="background:#0a0a0f;padding:28px 16px;font-family:Poppins,Segoe UI,sans-serif">
  <div style="max-width:520px;margin:0 auto;background:#12121c;border:1px solid rgba(0,229,255,.28);border-radius:16px;padding:28px">
    <div style="font-size:11px;letter-spacing:3px;color:#00e5ff;font-weight:700">FARDIN'S ANIME HUB</div>
    <div style="font-size:22px;color:#fff;margin:10px 0 18px;font-weight:700">${title}</div>
    ${inner}
    <p style="color:#7d7d95;font-size:12px;line-height:1.7;margin:20px 0 0">
      This mail was sent because a challenge was submitted on Fardin's Anime Hub.</p>
  </div>
</div>`;
}

async function sendMail(to: string, subject: string, html: string, replyTo?: string): Promise<void> {
  const key = env("RESEND_API_KEY");
  if (!key) throw new Error("RESEND_API_KEY missing");
  const from = env("CHALLENGE_FROM") || env("OTP_FROM") || "Fardin Anime Hub <onboarding@resend.dev>";
  const payload: Record<string, unknown> = { from, to: [to], subject, html };
  if (replyTo) payload.reply_to = [replyTo];
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    console.error("resend refused the challenge mail:", r.status, t.slice(0, 300));
    if (r.status === 403 && /only send testing emails/i.test(t)) {
      const e: any = new Error("owner only");
      e.ownerOnly = true;
      throw e;
    }
    throw new Error("mail could not be sent");
  }
}

function siteBase(): string {
  const u = env("SITE_URL") || "https://fardinsenpai.github.io/my-anime-list/";
  return u.endsWith("/") ? u : u + "/";
}

// ------------------------------------------------------------------- telegram
async function tgCall(method: string, payload: unknown): Promise<any> {
  const token = env("TELEGRAM_BOT_TOKEN");
  if (!token) return null;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await r.json().catch(() => null);
  } catch (e) {
    console.error(`telegram ${method} error:`, e);
    return null;
  }
}

// -------------------------------------------------------------- 1. send
async function handleSend(body: any, ip: string) {
  const email = String(body.email || "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return json({ ok: false, message: "That email address does not look right." }, 400);
  }
  if (!(await turnstileOk(String(body.turnstileToken || ""), ip))) {
    return json({ ok: false, message: "The human check did not pass - please try again." }, 400);
  }

  const userName = (String(body.userName || "").trim() || "A player").slice(0, 60);
  const gameName = (String(body.gameName || "").trim() || "Anime Game").slice(0, 80);
  const gameKey = String(body.gameKey || "").trim().slice(0, 60);
  const note = String(body.note || "").trim().slice(0, 300);

  // light abuse guard (per connection and per email address)
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  try {
    if (ip) {
      const byIp = await sb(
        `game_challenges?ip=eq.${encodeURIComponent(ip)}&select=id&created_at=gte.${hourAgo}`,
      );
      if (Array.isArray(byIp) && byIp.length >= 15) {
        return json({ ok: false, message: "Too many challenges from this connection. Try again later." }, 429);
      }
    }
    const byMail = await sb(
      `game_challenges?user_email=eq.${encodeURIComponent(email)}&select=id&created_at=gte.${hourAgo}`,
    );
    if (Array.isArray(byMail) && byMail.length >= 5) {
      return json({ ok: false, message: "Too many challenges for this email. Try again later." }, 429);
    }
  } catch (e) {
    console.error("challenge rate check failed:", e);
  }

  let row: any = null;
  try {
    const rows = await sb("game_challenges", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_name: userName,
        user_email: email,
        game_key: gameKey,
        game_name: gameName,
        note,
        ip: ip || null,
      }),
    });
    row = Array.isArray(rows) ? rows[0] : rows;
  } catch (e) {
    console.error("challenge insert failed:", e);
  }
  if (!row || !row.id) {
    return json({ ok: false, fallback: true, message: "The challenge service is not ready yet." }, 502);
  }
  const id = row.id;

  const message =
    `${userName} sent you a challenge to play ${gameName} with you. Note: ${note || "(no note)"}`;

  const tgToken = env("TELEGRAM_BOT_TOKEN");
  const tgChat = env("TELEGRAM_ADMIN_CHAT_ID");
  if (tgToken && tgChat) {
    const sent = await tgCall("sendMessage", {
      chat_id: tgChat,
      text: message,
      reply_markup: {
        inline_keyboard: [[
          { text: "✅ Accept", callback_data: `challenge:accept:${id}` },
          { text: "❌ Decline", callback_data: `challenge:decline:${id}` },
        ]],
      },
    });
    const mid = sent && sent.ok && sent.result ? sent.result.message_id : null;
    if (mid) {
      await sb(`game_challenges?id=eq.${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          telegram_message_id: mid,
          telegram_chat_id: String((sent.result.chat && sent.result.chat.id) || tgChat),
        }),
      }).catch(() => {});
      return json({ ok: true, channel: "telegram" });
    }
    console.error("telegram send failed:", sent ? JSON.stringify(sent).slice(0, 200) : "no answer");
  }

  // fallback: notify the admin by email (same Resend path as the sign-in codes)
  const adminMail = env("ADMIN_EMAIL").trim().toLowerCase();
  if (adminMail) {
    try {
      const html = mailShell(
        "New game challenge",
        `<p style="color:#b8b9c9;font-size:14px;line-height:1.7;margin:0 0 16px">${esc(message)}</p>
         <div style="background:#0e1820;border:1px solid rgba(0,229,255,.3);border-radius:12px;padding:14px;color:#d7f4ff;font-size:13px;line-height:1.8">
           <b>Player:</b> ${esc(userName)}<br>
           <b>Game:</b> ${esc(gameName)}<br>
           <b>Player email:</b> ${esc(email)}
         </div>
         <p style="color:#b8b9c9;font-size:13px;line-height:1.7;margin:16px 0 0">
           Telegram is not configured yet, so reply to this mail to answer the player directly.</p>`,
      );
      await sendMail(adminMail, `Challenge from ${userName} — ${gameName}`, html, email);
      return json({ ok: true, channel: "email" });
    } catch (e) {
      console.error("admin fallback mail failed:", e);
    }
  }

  return json({ ok: false, fallback: true, message: "The challenge could not be sent right now." }, 502);
}

// ------------------------------------------------- 2. telegram callback webhook
async function handleTelegram(update: any) {
  const cb = update && update.callback_query;
  if (!cb) return json({ ok: true });
  const cbId = cb.id;
  const data = String(cb.data || "");
  const msg = cb.message || {};
  const chatId = (msg.chat && msg.chat.id) || env("TELEGRAM_ADMIN_CHAT_ID");
  const msgId = msg.message_id;

  const answer = (text: string) =>
    tgCall("answerCallbackQuery", { callback_query_id: cbId, text });

  const adminChat = env("TELEGRAM_ADMIN_CHAT_ID");
  if (adminChat && String(chatId) !== String(adminChat)) {
    await answer("Not allowed.");
    return json({ ok: true });
  }

  // callback_data: challenge:accept:<id> / challenge:decline:<id>
  const parts = data.split(":");
  const action = parts[1];
  const id = parts[2];
  if (parts[0] !== "challenge" || (action !== "accept" && action !== "decline") || !/^\d+$/.test(id || "")) {
    await answer("Unknown action.");
    return json({ ok: true });
  }

  let row: any = null;
  try {
    const rows = await sb(`game_challenges?id=eq.${id}&limit=1`);
    row = Array.isArray(rows) ? rows[0] : null;
  } catch (e) {
    console.error("challenge lookup failed:", e);
  }
  if (!row) {
    await answer("Challenge not found.");
    return json({ ok: true });
  }
  if (row.status !== "pending") {
    await answer(`Already ${row.status}.`);
    return json({ ok: true });
  }

  const status = action === "accept" ? "accepted" : "declined";
  // claim the row atomically so a double tap can never send two mails
  let claimed: any = null;
  try {
    const updated = await sb(
      `game_challenges?id=eq.${id}&status=eq.pending`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ status, responded_at: new Date().toISOString() }),
      },
    );
    claimed = Array.isArray(updated) ? updated[0] : updated;
  } catch (e) {
    console.error("challenge claim failed:", e);
  }
  if (!claimed) {
    await answer("This challenge is already handled.");
    return json({ ok: true });
  }

  const gameName = row.game_name || "Anime Game";
  const userName = row.user_name || "Player";
  const key = String(row.game_key || "").trim();
  const link = siteBase() + (key ? "games/" + encodeURIComponent(key) : "");

  let mailOk = false;
  try {
    if (status === "accepted") {
      const html = mailShell(
        "Challenge accepted!",
        `<p style="color:#b8b9c9;font-size:14px;line-height:1.7;margin:0 0 18px">
           Hi ${esc(userName)}, the admin accepted your challenge. Come and play <b>${esc(gameName)}</b>!</p>
         <div style="text-align:center;margin:0 0 18px">
           <a href="${esc(link)}" style="display:inline-block;background:linear-gradient(135deg,#00f2fe,#0a8cff);color:#04121a;font-weight:700;font-size:14px;text-decoration:none;padding:13px 26px;border-radius:12px">
             Open ${esc(gameName)} ▶</a>
         </div>
         <p style="color:#7d7d95;font-size:12px;line-height:1.7;margin:0">
           Or copy this link: <a href="${esc(link)}" style="color:#00e5ff">${esc(link)}</a></p>`,
      );
      await sendMail(row.user_email, `Challenge accepted — ${gameName}`, html);
    } else {
      const html = mailShell(
        "Challenge declined",
        `<p style="color:#b8b9c9;font-size:14px;line-height:1.7;margin:0 0 14px">
           Hi ${esc(userName)}, thank you for your challenge to play <b>${esc(gameName)}</b>.</p>
         <p style="color:#b8b9c9;font-size:14px;line-height:1.7;margin:0">
           The admin cannot play right now. Maybe next time! Till then, enjoy all the other games on Fardin's Anime Hub.</p>`,
      );
      await sendMail(row.user_email, `Your challenge — ${gameName}`, html);
    }
    mailOk = true;
  } catch (e) {
    console.error("player reply mail failed:", e);
  }

  if (mailOk) {
    await sb(`game_challenges?id=eq.${id}`, {
      method: "PATCH",
      body: JSON.stringify({ email_sent: true }),
    }).catch(() => {});
  }

  // update the Telegram message: show the status and remove the buttons
  if (msgId) {
    const statusLine = status === "accepted" ? "✅ Accepted" : "❌ Declined";
    const text =
      `${userName} sent you a challenge to play ${gameName} with you. Note: ${row.note || "(no note)"}\n\nStatus: ${statusLine}`;
    await tgCall("editMessageText", {
      chat_id: chatId,
      message_id: msgId,
      text,
      reply_markup: { inline_keyboard: [] },
    });
  }

  const label = status === "accepted" ? "Accepted" : "Declined";
  await answer(mailOk ? `${label} — the player got an email.` : `${label} — the player email failed.`);
  return json({ ok: true });
}

// --------------------------------------------------------------------- main
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, message: "POST only" }, 405);

  let body: any = {};
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, message: "bad request" }, 400);
  }

  // Telegram webhook updates carry the secret header (and callback_query)
  const tgHeader = req.headers.get("x-telegram-bot-api-secret-token") || "";
  const isTelegram = !!(body && body.callback_query) || !!tgHeader;
  if (isTelegram) {
    const tgSecret = env("TELEGRAM_WEBHOOK_SECRET");
    if (!tgSecret || tgHeader !== tgSecret) {
      console.warn("telegram webhook rejected: bad or missing secret");
      return json({ ok: false }, 401);
    }
    try {
      return await handleTelegram(body);
    } catch (e) {
      console.error("telegram webhook failed:", e);
      return json({ ok: false }, 500);
    }
  }

  const ip =
    (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    req.headers.get("cf-connecting-ip") ||
    "";

  if (body.action === "send") {
    try {
      return await handleSend(body, ip);
    } catch (e) {
      console.error("challenge-admin failed:", e);
      return json({ ok: false, fallback: true, message: "Something went wrong. Please try again." }, 502);
    }
  }
  return json({ ok: false, message: "unknown action" }, 400);
});
