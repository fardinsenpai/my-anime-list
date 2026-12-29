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
//    ADMIN_KEY                   Admin Key for Password & Security PIN changes
//                                (aliases also accepted: ADMIN_SECRET_KEY,
//                                 ADMIN_SECURITY_KEY, MY_FIRST_ANIME,
//                                 MY_FIRST_ANIME_ADMIN_KEY)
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
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------------------------------------------------------------- names / text
// Admin display name used in notification texts. Change ADMIN_DISPLAY_NAME in
// the Edge Function secrets to edit all of them in one place.
const adminName = () => env("ADMIN_DISPLAY_NAME") || "Fardin";
// Text templates - edit here if the wording must change later.
const welcomeTitle = (name: string) => `Welcome! ${name}`;
const welcomeBody = (name: string) =>
  `Welcome to Fardin Anime Hub, ${name}! Enjoy the website. Do not forget to check all sidebar Option & Anime Web games!`;
const newCardText = (n: number | string, name: string) =>
  `New Anime #${n} Added on list. ${name} Let's Check it.`;
// Clean, editable challenge answer texts.
const challengeDecisionText = (accepted: boolean, gameName: string) =>
  accepted
    ? `${adminName()}/Admin accepted your ${gameName} challenge.`
    : `${adminName()}/Admin declined your ${gameName} challenge.`;
const reactionText = (like: boolean) =>
  `Admin/${adminName()} read your reply and sent a ${like ? "like" : "dislike"}.`;

function userNameFrom(u: any): string {
  const m = (u && u.user_metadata) || {};
  const fn = String(m.first_name || "").trim();
  const ln = String(m.last_name || "").trim();
  const full = String(m.full_name || m.user_name || m.name || ((fn || ln) ? `${fn} ${ln}`.trim() : "")).trim();
  if (full) return full.slice(0, 80);
  const mail = String((u && u.email) || "").trim();
  return (mail ? mail.split("@")[0] : "Player").slice(0, 80);
}

async function sbSafe(path: string, opts: RequestInit = {}): Promise<any> {
  try { return await sb(path, opts); } catch (e) { console.error("sbSafe", path, e); return null; }
}

// Verify a signed-in user from the Authorization: Bearer <access_token> header.
async function verifyJwt(req: Request): Promise<any | null> {
  const h = req.headers.get("authorization") || "";
  const token = h.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;
  const url = env("SUPABASE_URL");
  const anon = env("SUPABASE_ANON_KEY") || env("SUPABASE_PUBLISHABLE_KEY");
  if (!url || !anon) return null;
  try {
    const r = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: anon, Authorization: `Bearer ${token}` },
    });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u : null;
  } catch {
    return null;
  }
}

// All real (non-anonymous) accounts - used for broadcasts and new-card alerts.
async function listAuthUsers(): Promise<any[]> {
  const { url, key } = service();
  if (!url || !key) return [];
  const out: any[] = [];
  for (let page = 1; page <= 50; page++) {
    try {
      const r = await fetch(`${url}/auth/v1/admin/users?page=${page}&per_page=1000`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
      });
      if (!r.ok) break;
      const j = await r.json();
      const users = (j && j.users) || [];
      out.push(...users);
      if (users.length < 1000) break;
    } catch (e) {
      console.error("listAuthUsers failed:", e);
      break;
    }
  }
  return out.filter((u) => u && u.id && !u.is_anonymous && u.email);
}

async function findAuthUserByEmail(email: string): Promise<any | null> {
  const want = String(email || "").trim().toLowerCase();
  if (!want) return null;
  const users = await listAuthUsers();
  return users.find((u) => String(u.email || "").toLowerCase() === want) || null;
}

async function adminPinOk(body: any): Promise<boolean> {
  const supplied = String((body && body.pin) || "");
  if (!supplied) return false;
  try {
    /* the saved PIN is the only valid one; when no row exists yet the
       fallback is SECURITY_DEFAULT_PINS.admin_pin (114477) */
    return supplied === (await getSecurityPin("admin_pin"));
  } catch (e) {
    console.error("admin pin lookup failed:", e);
  }
  const expected = env("ADMIN_PANEL_PIN") || SECURITY_DEFAULT_PINS.admin_pin;
  return supplied === expected;
}

/* public gate check for the Admin Panel: yes/no only, the PIN is never sent
   back. A small per-IP limit stops a simple brute-force loop. */
const ADMIN_PIN_TRY_LIMIT = 12;
const ADMIN_PIN_TRY_WINDOW = 10 * 60 * 1000;
const adminPinTries: Record<string, { count: number; since: number }> = {};
async function handleAdminPinCheck(body: any, ip: string) {
  const key = ip || "unknown";
  const now = Date.now();
  const rec = adminPinTries[key];
  if (rec && now - rec.since < ADMIN_PIN_TRY_WINDOW && rec.count >= ADMIN_PIN_TRY_LIMIT) {
    return json({ ok: false, message: "Too many tries. Wait a few minutes." }, 429);
  }
  const ok = await adminPinOk(body);
  if (ok) {
    delete adminPinTries[key];
    return json({ ok: true });
  }
  const next = rec && now - rec.since < ADMIN_PIN_TRY_WINDOW ? rec : { count: 0, since: now };
  next.count++;
  adminPinTries[key] = next;
  return json({ ok: false, message: "Wrong admin PIN." }, 401);
}

async function insertNotifications(rows: any[]): Promise<number> {
  let done = 0;
  for (let i = 0; i < rows.length; i += 150) {
    const chunk = rows.slice(i, i + 150);
    const res = await sbSafe("user_notifications", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(chunk),
    });
    if (res !== null) done += chunk.length;
  }
  return done;
}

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
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      // Resend sits behind Cloudflare: a direct fetch with no User-Agent can
      // get 403 code 1010 (Access denied). Always send one.
      "User-Agent": "Fardin-Anime-Hub/1.0",
    },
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
    if (r.status === 403 && /(not verified|verify a domain)/i.test(t)) {
      throw new Error("from domain is not verified in Resend");
    }
    if (r.status === 401 || r.status === 403) {
      throw new Error(`Resend refused the mail (${r.status}) - check RESEND_API_KEY`);
    }
    throw new Error(`mail could not be sent (${r.status})`);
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
    const claimedUid = UUID_RE.test(String(body.userAuthId || "")) ? String(body.userAuthId) : null;
    const rows = await sb("game_challenges", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        user_name: userName,
        user_email: email,
        user_auth_id: claimedUid,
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

// ------------------------------------------- 1b. admin reply -> chat user
// The admin answers a "CHAT TO ADMIN" message with Telegram's Reply. The reply
// is saved on the matching admin_chat_messages row; the site shows it there.
async function handleAdminChatReply(msg: any) {
  const adminChat = env("TELEGRAM_ADMIN_CHAT_ID");
  const chatId = msg && msg.chat && msg.chat.id;
  if (!adminChat || String(chatId) !== String(adminChat)) return json({ ok: true });
  const text = String(msg.text || msg.caption || "").trim();
  if (!text) return json({ ok: true });
  const replyTo = msg.reply_to_message;
  const replyToId = replyTo && replyTo.message_id;
  if (!replyToId) {
    await tgCall("sendMessage", {
      chat_id: chatId,
      text: "To answer a user, use Reply on a CHAT TO ADMIN message.",
      reply_to_message_id: msg.message_id,
    });
    return json({ ok: true });
  }
  let row: any = null;
  try {
    const rows = await sb(`admin_chat_messages?telegram_message_id=eq.${replyToId}&limit=1`);
    row = Array.isArray(rows) ? rows[0] : null;
  } catch (e) {
    console.error("chat message lookup failed:", e);
  }
  if (!row) {
    await tgCall("sendMessage", {
      chat_id: chatId,
      text: "That message is not a CHAT TO ADMIN message, so no reply was sent.",
      reply_to_message_id: msg.message_id,
    });
    return json({ ok: true });
  }
  const reply = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, 1500);
  if (!reply) return json({ ok: true });
  const nowIso = new Date().toISOString();
  try {
    await sb(`admin_chat_messages?id=eq.${encodeURIComponent(row.id)}`, {
      method: "PATCH",
      headers: { Prefer: "return:minimal" },
      body: JSON.stringify({ reply_text: reply, replied_at: nowIso }),
    });
  } catch (e) {
    console.error("chat reply save failed:", e);
    await tgCall("sendMessage", {
      chat_id: chatId,
      text: "Could not save the reply. Please try again.",
      reply_to_message_id: msg.message_id,
    });
    return json({ ok: true });
  }
  // in-app notification for the user account
  try {
    if (row.user_auth_id) {
      await sb("user_notifications", {
        method: "POST",
        headers: { Prefer: "return:minimal" },
        body: JSON.stringify({
          user_auth_id: row.user_auth_id,
          type: "admin_chat",
          title: "Admin replied to your message",
          body: `${adminName()}/Admin replied to your message: ${reply}`,
          data: { chat_message_id: row.id },
          is_read: false,
          allow_reply: false,
        }),
      });
    }
  } catch (e) {
    console.error("chat reply notification failed:", e);
  }
  await tgCall("sendMessage", {
    chat_id: chatId,
    text: `✅ Reply sent to ${row.user_name || row.user_email || "the user"}. It shows on the Chat to Admin page.`,
    reply_to_message_id: msg.message_id,
  });
  return json({ ok: true });
}

// ------------------------------------------------- 2. telegram callback webhook
async function handleTelegram(update: any) {
  const chatMsg = update && update.message;
  if (chatMsg) return await handleAdminChatReply(chatMsg);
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

  const parts = data.split(":");
  const action = parts[1];
  const id = parts[2];

  // ── notification reply reactions: notif:like:<replyId> / notif:dislike:<replyId>
  if (parts[0] === "notif") {
    if ((action !== "like" && action !== "dislike") || !UUID_RE.test(id || "")) {
      await answer("Unknown action.");
      return json({ ok: true });
    }
    let replyRow: any = null;
    try {
      const rows = await sb(`notification_replies?id=eq.${id}&limit=1`);
      replyRow = Array.isArray(rows) ? rows[0] : null;
    } catch (e) {
      console.error("reply lookup failed:", e);
    }
    if (!replyRow) {
      await answer("Reply not found.");
      return json({ ok: true });
    }
    if (replyRow.admin_reaction) {
      await answer(`Already handled (${replyRow.admin_reaction}).`);
      return json({ ok: true });
    }
    const like = action === "like";
    const nowIso = new Date().toISOString();
    let claimedReply: any = null;
    try {
      const updated = await sb(`notification_replies?id=eq.${id}&admin_reaction=is.null`, {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          admin_acknowledged: true,
          admin_reaction: action,
          admin_replied_at: nowIso,
        }),
      });
      claimedReply = Array.isArray(updated) ? updated[0] : updated;
    } catch (e) {
      console.error("reply claim failed:", e);
    }
    if (!claimedReply) {
      await answer("This reply is already handled.");
      return json({ ok: true });
    }
    const bodyText = reactionText(like);
    try {
      await sb("user_notifications", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          user_auth_id: replyRow.user_auth_id,
          type: like ? "reply_like" : "reply_dislike",
          title: like ? "Admin sent a Like" : "Admin sent a Dislike",
          body: bodyText,
          data: { reply_id: replyRow.id, notification_id: replyRow.notification_id, reaction: action },
          is_read: false,
          allow_reply: false,
          reaction: action,
        }),
      });
      await sb(`user_notifications?id=eq.${encodeURIComponent(replyRow.notification_id)}`, {
        method: "PATCH",
        body: JSON.stringify({ reaction: action }),
      }).catch(() => {});
    } catch (e) {
      console.error("reaction notification failed:", e);
    }
    if (msgId) {
      const base = String((msg && msg.text) || "Player reply").replace(/\n\nStatus:.*$/s, "");
      await tgCall("editMessageText", {
        chat_id: chatId,
        message_id: msgId,
        text: `${base}\n\nStatus: ${like ? "👍 Liked" : "👎 Disliked"} — the player got a notification.`,
        reply_markup: { inline_keyboard: [] },
      });
    }
    await answer(like ? "Sent a like to the player." : "Sent a dislike to the player.");
    return json({ ok: true });
  }

  // callback_data: challenge:accept:<id> / challenge:decline:<id>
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
  const accepted = status === "accepted";

  // In-app notification for the challenged account (DB + Realtime).
  try {
    let targetUid: string = UUID_RE.test(String(row.user_auth_id || "")) ? String(row.user_auth_id) : "";
    if (!targetUid && row.user_email) {
      const acc = await findAuthUserByEmail(String(row.user_email));
      if (acc && acc.id) targetUid = String(acc.id);
    }
    if (targetUid) {
      await sb("user_notifications", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          user_auth_id: targetUid,
          type: accepted ? "challenge_accept" : "challenge_decline",
          title: accepted ? "Challenge Accepted" : "Challenge Declined",
          body: challengeDecisionText(accepted, gameName),
          data: { challenge_id: row.id, game_key: key, game_name: gameName, link, accepted },
          is_read: false,
          allow_reply: true,
        }),
      });
    } else {
      console.warn("challenge decision: no account found for", row.user_email);
    }
  } catch (e) {
    console.error("challenge notification failed:", e);
  }

  let mailOk = false;
  let mailErr = "";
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
  } catch (e: any) {
    console.error("player reply mail failed:", e);
    mailErr = (e && (e.ownerOnly ? "Resend test sender can only mail the account owner - verify a domain and set CHALLENGE_FROM" : e.message)) || "";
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
  await answer(mailOk ? `${label} — the player got an email.` : `${label} — the player email failed${mailErr ? ": " + mailErr : ""}.`);
  return json({ ok: true });
}

// ------------------------------------------------ 3. first-time welcome only
async function handleSession(req: Request) {
  const user = await verifyJwt(req);
  if (!user) return json({ ok: false, message: "Sign in required." }, 401);
  const uid = String(user.id);
  const name = userNameFrom(user);
  try {
    const welcomes = await sb(
      `user_notifications?user_auth_id=eq.${uid}&type=eq.welcome&select=id&limit=1`,
    );
    if (!Array.isArray(welcomes) || welcomes.length === 0) {
      await sb("user_notifications", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          user_auth_id: uid,
          type: "welcome",
          title: welcomeTitle(name),
          body: welcomeBody(name),
          data: { user_name: name },
          is_read: false,
          allow_reply: true,
        }),
      });
      return json({ ok: true, type: "welcome" });
    }
    // Existing users: no "Welcome Back" notification. Also clean up any old
    // welcome_back rows that were previously created for this account.
    await sbSafe(
      `user_notifications?user_auth_id=eq.${uid}&type=eq.welcome_back`,
      { method: "DELETE", headers: { Prefer: "return=minimal" } },
    );
    return json({ ok: true, type: "none" });
  } catch (e) {
    console.error("session welcome failed:", e);
    return json({ ok: false, message: "Could not save the welcome message." }, 500);
  }
}

// ------------------------------------------------- 4. player reply -> Telegram
async function handleReply(body: any, req: Request) {
  const user = await verifyJwt(req);
  if (!user) return json({ ok: false, message: "Sign in required." }, 401);
  const uid = String(user.id);
  const notifId = String(body.notification_id || "");
  const text = String(body.reply_text || "").trim().slice(0, 1000);
  if (!UUID_RE.test(notifId)) return json({ ok: false, message: "Notification not found." }, 400);
  if (!text) return json({ ok: false, message: "Write a reply first." }, 400);

  let notif: any = null;
  try {
    const rows = await sb(
      `user_notifications?id=eq.${notifId}&user_auth_id=eq.${uid}&select=*&limit=1`,
    );
    notif = Array.isArray(rows) ? rows[0] : null;
  } catch (e) {
    console.error("reply notification lookup failed:", e);
  }
  if (!notif) return json({ ok: false, message: "Notification not found." }, 404);
  if (notif.allow_reply === false || notif.type === "reply_like" || notif.type === "reply_dislike") {
    return json({ ok: false, message: "This notification does not accept replies." }, 403);
  }

  // light abuse guard: max 15 replies per account per 10 minutes
  try {
    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const recent = await sb(
      `notification_replies?user_auth_id=eq.${uid}&replied_at=gte.${since}&select=id`,
    );
    if (Array.isArray(recent) && recent.length >= 15) {
      return json({ ok: false, message: "Too many replies. Try again in a few minutes." }, 429);
    }
  } catch (e) {
    console.error("reply rate check failed:", e);
  }

  const playerName = userNameFrom(user);
  const notifTitle = String(notif.title || "your");
  let replyRow: any = null;
  try {
    const rows = await sb("notification_replies", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        notification_id: notifId,
        user_auth_id: uid,
        user_name: playerName,
        notification_title: notifTitle,
        reply_text: text,
      }),
    });
    replyRow = Array.isArray(rows) ? rows[0] : rows;
  } catch (e) {
    console.error("reply insert failed:", e);
    return json({ ok: false, message: "Could not save your reply." }, 502);
  }
  if (!replyRow || !replyRow.id) return json({ ok: false, message: "Could not save your reply." }, 502);

  await sbSafe(`user_notifications?id=eq.${notifId}`, {
    method: "PATCH",
    body: JSON.stringify({ replied: true, reply_text: text, replied_at: new Date().toISOString() }),
  });

  // Telegram message to the admin with inline reaction buttons.
  let tgOk = false;
  const tgToken = env("TELEGRAM_BOT_TOKEN");
  const tgChat = env("TELEGRAM_ADMIN_CHAT_ID");
  if (tgToken && tgChat) {
    const sent = await tgCall("sendMessage", {
      chat_id: tgChat,
      text: `${playerName} Replayed on your ${notifTitle} Notification. Replayed Text is: ${text}`,
      reply_markup: {
        inline_keyboard: [[
          { text: "Read and Like", callback_data: `notif:like:${replyRow.id}` },
          { text: "Read and Dislike", callback_data: `notif:dislike:${replyRow.id}` },
        ]],
      },
    });
    const mid = sent && sent.ok && sent.result ? sent.result.message_id : null;
    if (mid) {
      tgOk = true;
      await sbSafe(`notification_replies?id=eq.${replyRow.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          telegram_message_id: mid,
          telegram_chat_id: String((sent.result.chat && sent.result.chat.id) || tgChat),
        }),
      });
    } else {
      console.error("telegram reply send failed:", sent ? JSON.stringify(sent).slice(0, 200) : "no answer");
    }
  }
  return json({ ok: true, reply_id: replyRow.id, telegram: tgOk });
}

// ------------------------------------------------- 5. admin broadcast (all users)
async function handleBroadcast(body: any, ip: string) {
  if (!(await adminPinOk(body))) return json({ ok: false, message: "Wrong admin PIN." }, 401);
  if (!(await turnstileOk(String(body.turnstileToken || ""), ip))) {
    return json({ ok: false, message: "The human check did not pass - please try again." }, 400);
  }
  const raw = String(body.text || "").trim().slice(0, 2000);
  if (!raw) return json({ ok: false, message: "Type a notification first." }, 400);
  const cardNo = String(body.card_number || "").replace(/\D/g, "").slice(0, 6);

  const users = await listAuthUsers();
  if (!users.length) return json({ ok: true, count: 0, message: "No signed-in accounts yet." });

  const rows = users.map((u) => {
    const name = userNameFrom(u);
    const first = name.split(/\s+/)[0] || name;
    const text = raw
      .replace(/<user_name>/gi, name)
      .replace(/<first_name>/gi, first)
      .replace(/<card_number>/gi, cardNo || "");
    return {
      user_auth_id: u.id,
      type: "admin",
      title: "Announcement",
      body: text,
      data: { source: "admin", card_number: cardNo || null },
      is_read: false,
      allow_reply: true,
    };
  });
  const done = await insertNotifications(rows);
  return json({ ok: true, count: done });
}

// ------------------------------------------------- 6. new anime card alert
async function handleNewCard(body: any) {
  if (!(await adminPinOk(body))) return json({ ok: false, message: "Wrong admin PIN." }, 401);
  const n = String(body.card_number || "").replace(/\D/g, "");
  if (!n) return json({ ok: false, message: "Card number missing." }, 400);
  const animeName = String(body.anime_name || "").trim().slice(0, 160);
  const text = newCardText(n, adminName());

  const users = await listAuthUsers();
  if (!users.length) return json({ ok: true, count: 0 });
  const nowIso = new Date().toISOString();
  const rows = users.map((u) => ({
    user_auth_id: u.id,
    type: "new_card",
    title: `New Anime #${n} Added`,
    body: text,
    data: { card_number: Number(n), anime_name: animeName || null },
    is_read: false,
    allow_reply: true,
    created_at: nowIso,
  }));
  const done = await insertNotifications(rows);
  return json({ ok: true, count: done });
}

// ------------------------------------------------- 7. password & security (Admin Key via Supabase secrets)
const SECURITY_DEFAULT_PINS: Record<string, string> = {
  admin_pin: "114477",
  hot_takes_pin: "112233",
  game_pin: "112233",
  login_pin: "112233",
};

function adminKeyOk(body: any): boolean {
  // Supports the common secret names the admin may have saved in Supabase.
  const expected =
    env("MY_FIRST_ANIME") ||
    env("MY_FIRST_ANIME_ADMIN_KEY") ||
    env("ADMIN_KEY") ||
    env("ADMIN_SECRET_KEY") ||
    env("ADMIN_SECURITY_KEY") ||
    "";
  const supplied = String((body && body.adminKey) || "").trim();
  return !!expected && supplied.length > 0 && supplied === expected;
}

async function getSecurityPin(type: string): Promise<string> {
  const key = String(type || "").trim();
  const fallback = SECURITY_DEFAULT_PINS[key];
  if (!fallback) throw new Error("Unknown security option.");
  const rows = await sbSafe(`site_security?key=eq.${encodeURIComponent(key)}&select=value`);
  const stored = Array.isArray(rows) && rows[0] ? String(rows[0].value || "") : "";
  /* the old SQL seed saved the login PIN as 114477; the real test PIN is
     112233, so move that old default once and use 112233 from now on */
  if (key === "login_pin" && stored === "114477" && fallback === "112233") {
    try { await setSecurityPin(key, fallback); } catch (e) { console.error("login_pin repair failed:", e); }
    return fallback;
  }
  return stored || fallback;
}

async function setSecurityPin(type: string, value: string): Promise<void> {
  const key = String(type || "").trim();
  if (!SECURITY_DEFAULT_PINS[key]) throw new Error("Unknown security option.");
  await sb("site_security?on_conflict=key", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }),
  });
}

async function handleSecurityVerify(body: any, ip: string) {
  if (!(await turnstileOk(String(body.turnstileToken || ""), ip))) {
    return json({ ok: false, message: "The human check did not pass - please try again." }, 400);
  }
  if (!adminKeyOk(body)) return json({ ok: false, message: "Wrong Admin Key." }, 401);
  const type = String(body.pinType || "").trim();
  const current = String(body.currentPin || "").trim();
  const expectedCurrent = await getSecurityPin(type);
  if (current !== expectedCurrent) return json({ ok: false, message: "Current PIN is wrong." }, 401);
  return json({ ok: true, message: "Admin Key verified." });
}

async function handleSecurityUpdate(body: any, ip: string) {
  if (!(await turnstileOk(String(body.turnstileToken || ""), ip))) {
    return json({ ok: false, message: "The human check did not pass - please try again." }, 400);
  }
  if (!adminKeyOk(body)) return json({ ok: false, message: "Wrong Admin Key." }, 401);
  const type = String(body.pinType || "").trim();
  const current = String(body.currentPin || "").trim();
  const next = String(body.newPin || "").trim();
  const confirm = String(body.confirmPin || "").trim();
  if (!SECURITY_DEFAULT_PINS[type]) return json({ ok: false, message: "Unknown security option." }, 400);
  if (!next || next.length < 4 || next.length > 12 || !/^[0-9]+$/.test(next)) {
    return json({ ok: false, message: "New PIN must be 4-12 digits." }, 400);
  }
  if (next !== confirm) return json({ ok: false, message: "New PIN and Confirm PIN do not match." }, 400);
  const expectedCurrent = await getSecurityPin(type);
  if (current !== expectedCurrent) return json({ ok: false, message: "Current PIN is wrong." }, 401);
  await setSecurityPin(type, next);
  return json({ ok: true, message: "PIN updated." });
}

// public: the three game-side PINs, so those gates follow what the admin
// saved. The Admin Panel PIN is a secret and is never returned here.
const PUBLIC_PIN_TYPES = ["hot_takes_pin", "game_pin", "login_pin"];
async function handleSecurityPins() {
  const pins: Record<string, string> = {};
  for (const type of PUBLIC_PIN_TYPES) {
    try {
      pins[type] = await getSecurityPin(type);
    } catch {
      pins[type] = SECURITY_DEFAULT_PINS[type];
    }
  }
  return json({ ok: true, pins });
}

// ------------------------------------------------- 9. sync telegram webhook
// Re-registers the bot webhook with the secret and allowed updates
// ["callback_query", "message"]. Without "message", Telegram does not send the
// admin's Reply messages to this function, so chat replies never arrive.
async function handleWebhookSync(body: any) {
  if (!(await adminPinOk(body))) return json({ ok: false, message: "Wrong admin PIN." }, 401);
  const token = env("TELEGRAM_BOT_TOKEN");
  if (!token) return json({ ok: false, message: "TELEGRAM_BOT_TOKEN is not set." }, 503);
  const base = env("SUPABASE_URL").replace(/\/+$/, "");
  const url = `${base}/functions/v1/challenge-admin`;
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  const payload: Record<string, unknown> = {
    url,
    allowed_updates: ["callback_query", "message"],
    drop_pending_updates: false,
  };
  if (secret) payload.secret_token = secret;
  const set = await tgCall("setWebhook", payload);
  const info = await tgCall("getWebhookInfo", {});
  return json({ ok: !!(set && set.ok), set, info: info && info.result ? info.result : info });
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
  const isTelegram = !!(body && (body.callback_query || body.message)) || !!tgHeader;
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
  if (body.action === "session") {
    try { return await handleSession(req); } catch (e) {
      console.error("session action failed:", e);
      return json({ ok: false, message: "Something went wrong." }, 502);
    }
  }
  if (body.action === "reply") {
    try { return await handleReply(body, req); } catch (e) {
      console.error("reply action failed:", e);
      return json({ ok: false, message: "Something went wrong." }, 502);
    }
  }
  if (body.action === "broadcast") {
    try { return await handleBroadcast(body, ip); } catch (e) {
      console.error("broadcast action failed:", e);
      return json({ ok: false, message: "Broadcast failed." }, 502);
    }
  }
  if (body.action === "new-card") {
    try { return await handleNewCard(body); } catch (e) {
      console.error("new-card action failed:", e);
      return json({ ok: false, message: "New-card alert failed." }, 502);
    }
  }
  if (body.action === "admin-pin-check") {
    try { return await handleAdminPinCheck(body, ip); } catch (e) {
      console.error("admin-pin-check failed:", e);
      return json({ ok: false, message: "Could not check the PIN." }, 502);
    }
  }
  if (body.action === "security-pins") {
    try { return await handleSecurityPins(); } catch (e) {
      console.error("security-pins failed:", e);
      return json({ ok: false }, 502);
    }
  }
  if (body.action === "security-verify") {
    try { return await handleSecurityVerify(body, ip); } catch (e) {
      console.error("security-verify failed:", e);
      return json({ ok: false, message: "Verification failed." }, 502);
    }
  }
  if (body.action === "webhook-sync") {
    try { return await handleWebhookSync(body); } catch (e) {
      console.error("webhook-sync failed:", e);
      return json({ ok: false, message: "Webhook sync failed." }, 502);
    }
  }
  if (body.action === "security-update") {
    try { return await handleSecurityUpdate(body, ip); } catch (e) {
      console.error("security-update failed:", e);
      return json({ ok: false, message: "PIN update failed." }, 502);
    }
  }
  return json({ ok: false, message: "unknown action" }, 400);
});
