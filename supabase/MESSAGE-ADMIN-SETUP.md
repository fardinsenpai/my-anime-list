# message-admin — setup and deploy

`message-admin` is a **new** Supabase Edge Function. It is separate from
`challenge-admin` and does not change it. The "Chat to Admin" page uses it to
send a logged-in user's message to the admin's Telegram bot
(`@fardin_anime_hub_bot`) with the sender's name, email, user id and time.

## Files

- `supabase/functions/message-admin/index.ts` — the function (single TS file, no imports).
- `HTML/chat-admin.html` — full message page (sidebar item "Chat to Admin").
- `CSS/chat-admin.css`, `JS/chat-admin.js` — page style and logic.

## Request shape

```http
POST /functions/v1/message-admin
apikey: <supabase anon key>
Authorization: Bearer <user access token>
Content-Type: application/json

{ "action": "send", "message": "Hello admin" }
```

Response (success): `{ "ok": true, "ticket": <telegram message_id>, "sentAt": "<iso>" }`

Errors: `401` not logged in, `400` empty/too long, `429` rate limited
(8 messages per 10 minutes per account), `503` bot/chat id not set, `502`
Telegram failed.

The function checks the user token its self with Supabase Auth
(`/auth/v1/user`). It never trusts a name or email sent by the client.

## Secrets

Set these in Supabase Dashboard → Edge Functions → Secrets (or CLI):

| Secret | Value |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | BotFather token of `@fardin_anime_hub_bot` (same as challenge-admin) |
| `TELEGRAM_ADMIN_CHAT_ID` | Admin chat id, e.g. `7756230668` (same as challenge-admin). `ADMIN_CHAT_ID` is also accepted. |

`SUPABASE_URL` and `SUPABASE_ANON_KEY` are injected by Supabase automatically.
The function checks the chat id format before it sends anything, so a wrong
value fails with a clear setup error instead of spamming.

## Deploy

```bash
npx supabase functions deploy message-admin --no-verify-jwt \
  --project-ref ldzlefdklcgvqcbqibtt
```

`--no-verify-jwt` is required because the function does its own login check
(the same reason `challenge-admin` uses it). You can also paste
`index.ts` in Dashboard → Edge Functions → Create a function → `message-admin`
and turn "Verify JWT" OFF.

## Quick test

```bash
curl -s -X POST "https://ldzlefdklcgvqcbqibtt.supabase.co/functions/v1/message-admin" \
  -H "apikey: <anon>" -H "Authorization: Bearer <user access token>" \
  -H "Content-Type: application/json" \
  -d '{"action":"send","message":"Test from curl"}'
```

Without a valid user token the answer is `401 Please log in to chat with the admin.`

## Safety notes

- Rate limit: 8 messages per 10 minutes per user id (in-memory, per isolate).
- Max length: 1500 characters. Control characters are removed and HTML is
  escaped before Telegram sees it.
- The admin chat id is checked (`ADMIN_CHAT_ID` / `TELEGRAM_ADMIN_CHAT_ID`) on
  every call; if it is missing or malformed the function refuses to send.
- Admin replies happen in Telegram. Each message carries the sender's name,
  email, user id and time so the admin can track and answer the right person.
