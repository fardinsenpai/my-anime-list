# Notification Center — setup

Everything is coded. These 3 steps switch it on in Supabase. No Git push is needed from this task.

## 1. Database

Supabase → SQL Editor → New query → paste `supabase/user-notifications.sql` → **Run**.
It is safe to run again. It creates / updates `user_notifications`,
`notification_replies`, adds `game_challenges.user_auth_id`, RLS for own rows,
and turns on Realtime for `user_notifications`.

## 2. Edge Function (Telegram bot `@fardin_anime_hub_bot`)

The bot can have only ONE webhook, so all Telegram work is inside the existing
`challenge-admin` function (challenge buttons + reply buttons + reactions).

Deploy with the same command as before:

```bash
npx supabase functions deploy challenge-admin --no-verify-jwt --project-ref ldzlefdklcgvqcbqibtt
```

Secrets (Project → Edge Functions → Secrets). Most already exist from the
challenge setup:

| Secret | Needed for | Default if missing |
|---|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` | all actions (auto-set by Supabase) | — |
| `TELEGRAM_BOT_TOKEN` | reply → Telegram, reactions, challenge status | — |
| `TELEGRAM_ADMIN_CHAT_ID` | admin chat that gets replies and challenge buttons | — |
| `TELEGRAM_WEBHOOK_SECRET` | webhook check (already set) | — |
| `TURNSTILE_SECRET_KEY` | Cloudflare bot check on the NOTIFY tab | — |
| `ADMIN_PANEL_PIN` | server-side check of the admin panel PIN | `114477` |
| `ADMIN_DISPLAY_NAME` | name used in texts ("Fardin") | `Fardin` |

The webhook URL stays the same (`.../functions/v1/challenge-admin`). No new
`setWebhook` call is needed if it was already set.

## 3. Front-end cache

`index.html` and `HTML/admin.html` already load the new files with new `?v=`
versions. `sw.js` version is `fardin-hub-v167`.

## What each action does

| Action (POST JSON) | Who calls it | What it does |
|---|---|---|
| `session` + `Authorization: Bearer <user JWT>` | `notification-center.js` on sign-in / page load | First welcome ever → `Welcome! <name>` + `Welcome to Fardin Anime Hub, <name>! …`. Later sign-ins → `Welcome Back, <name>! …` (once per sign-in, checked with `last_sign_in_at`). |
| `new-card` `{card_number, anime_name, pin}` | `admin.js` after `commitAddAnime` succeeds | One notification per account: `New Anime #N Added on list. Fardin Let's Check it.` (change the name with `ADMIN_DISPLAY_NAME`). |
| `broadcast` `{text, card_number, turnstileToken, pin}` | Admin panel → 🔔 NOTIFY tab | Replaces `<user_name>`, `<first_name>`, `<card_number>` for each account and inserts one row per account. |
| `reply` `{notification_id, reply_text}` + Bearer JWT | User taps Reply → Send | Saves the reply in `notification_replies`, marks the notification replied, sends Telegram message: `<user_name> Replayed on your <Notification> Notification. Replayed Text is: <Reply>` with **Read and Like** / **Read and Dislike** buttons. |
| Telegram callback `notif:like:<replyId>` / `notif:dislike:<replyId>` | Admin taps the Telegram button | Saves the reaction and sends the user: `Admin/Fardin read your reply and sent a like.` (or `dislike`). That notification has `allow_reply = false`, so it has no Reply button. |
| Telegram callback `challenge:accept:<id>` / `challenge:decline:<id>` | Existing challenge buttons | Also sends the user an in-app notification: `Fardin/Admin accepted your <Game> challenge.` / `declined`. |

## Admin NOTIFY tab placeholders

- `<user_name>` → each recipient's name
- `<first_name>` → first word of the recipient's name (extra identifier)
- `<card_number>` → the Card # field in the NOTIFY tab (or the newest card number)
- `<#226>` → anime name of card 226, read from the anime card list before sending. Any card number works.

Wording for challenge accept / decline is in one place:
`supabase/functions/challenge-admin/index.ts` → `challengeDecisionText()`.
Welcome texts are in `welcomeTitle` / `welcomeBody` / `welcomeBackBody`.
