# Challenge Admin — setup guide

A player taps **🏆 CHALLENGE ADMIN** on any game start screen, enters an email
(auto-filled for email logins), an optional note and the Cloudflare Turnstile
check. The request goes to the **`challenge-admin`** Supabase Edge Function:

1. It saves the challenge in `public.game_challenges`.
2. It sends this Telegram message to the admin with **[Accept]** and
   **[Decline]** buttons:
   `<user name> sent you a challenge to play <game name> with you. Note: <note>`
3. If Telegram is not configured, it emails `ADMIN_EMAIL` through Resend
   (the same mail path as the sign-in codes). The browser also falls back to the
   old Anime Suggestion Formspree form when the function is not reachable.
4. When the admin taps a button, the Telegram webhook answers:
   - **Decline** → a polite decline email goes to the player.
   - **Accept** → an acceptance email goes to the player with the game link.
   - The Telegram message is edited to show `Status: ✅ Accepted` /
     `Status: ❌ Declined`, and the buttons are removed. A second tap cannot
     send a second email (the row is claimed atomically).

The Telegram Bot Token never reaches the browser.

---

## 1. Run the SQL (once)

Supabase → **SQL Editor** → paste `supabase/challenge-admin.sql` → **Run**.
It creates `public.game_challenges` (RLS on, no public policy).

## 2. Deploy the Edge Function

Dashboard → **Edge Functions → Deploy a new function → name: `challenge-admin`**
and paste `supabase/functions/challenge-admin/index.ts`.
**Turn OFF "Enforce JWT verification"** (JWT verification off). Telegram calls the
function without a Supabase login token, so it fails with 401 if this is on. The
function checks the Telegram secret header itself.

Or with the CLI (`--no-verify-jwt` is required):
```bash
npx supabase functions deploy challenge-admin --no-verify-jwt --project-ref ldzlefdklcgvqcbqibtt
```

## 3. Secrets

Project → **Edge Functions → Secrets**. Already set from the OTP setup:
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`.

Add:

| secret | value |
|---|---|
| `TELEGRAM_BOT_TOKEN` | BotFather token |
| `TELEGRAM_ADMIN_CHAT_ID` | your chat id, e.g. `7756230668` |
| `RESEND_API_KEY` | Resend API key (player reply + admin fallback mail) |
| `ADMIN_EMAIL` | your admin email (fallback when Telegram is off) |
| `TELEGRAM_WEBHOOK_SECRET` | any long random string |

Optional: `CHALLENGE_FROM` (sender, defaults to `OTP_FROM` then
`onboarding@resend.dev`), `SITE_URL` (defaults to
`https://fardinsenpai.github.io/my-anime-list/`).

## 4. Register the Telegram webhook (once)

Telegram only sends button taps to the function after you set the webhook.
Replace `<TELEGRAM_BOT_TOKEN>` and `<TELEGRAM_WEBHOOK_SECRET>` with the secret
values above:

```bash
curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
  -d "url=https://ldzlefdklcgvqcbqibtt.supabase.co/functions/v1/challenge-admin" \
  -d "secret_token=<TELEGRAM_WEBHOOK_SECRET>" \
  -d "allowed_updates=[\"callback_query\",\"message\"]"
```

Check it with:
```bash
curl "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/getWebhookInfo"
```

The function rejects any webhook call whose `X-Telegram-Bot-Api-Secret-Token`
header does not match `TELEGRAM_WEBHOOK_SECRET`. If you change
`TELEGRAM_WEBHOOK_SECRET` in Supabase later, run `setWebhook` again with the new
value, or the buttons stop working.

## 5. Turnstile

The pop-up uses the same Cloudflare Turnstile site key as the login page
(`CF_SITE_KEY` in `JS/login-otp.js`, currently in
`CHALLENGE_TURNSTILE_KEY` in `JS/anime-games.js`), and the function verifies the
token with `TURNSTILE_SECRET_KEY`. Change both if you make a new widget.

## 6. Test

1. Open any game start screen → tap **CHALLENGE ADMIN**.
2. Enter email (or use the auto-filled one), add a note, pass the human check,
   tap **SEND CHALLENGE**.
3. The modal shows: *"Sent to admin! Please wait for his response, and till then
   enjoy all games."*
4. The admin gets the Telegram message with **Accept** / **Decline**.
5. Tap **Accept** → the player gets the acceptance email with the game link, and
   the Telegram message changes to `Status: ✅ Accepted` without buttons.
6. Tap again → "Already accepted." and no second mail.

If the Telegram secrets are missing, the same message arrives in
`ADMIN_EMAIL` with the player's email as Reply-To.
