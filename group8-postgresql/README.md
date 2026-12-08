# CoU Bus — Group 8 Notification & Alert System
React, Node.js 24, PostgreSQL, JWT, optional Firebase Cloud Messaging. Scope: only Group 8 from SRS section 4.8. The five dedicated screens provide simulated booking/trip/waitlist source events, not the other groups' full systems.

## Windows setup in VS Code
1. Install PostgreSQL (including pgAdmin) from https://www.postgresql.org/download/windows/. Remember your postgres password. Default port 5432.
2. Open pgAdmin, connect to your local server, right-click Databases > Create > Database. Name it group8_notifications and save. Alternatively use server/create-database.sql in Query Tool connected to postgres.
3. Extract group8-postgresql.zip to a new folder and open group8-postgresql in VS Code. Stop any previous project terminals with Ctrl+C.
4. Run node -v (24+) and npm install in the VS Code terminal.
5. Run Copy-Item .env.example .env in PowerShell.
6. Open .env and replace YOUR_POSTGRES_PASSWORD with your password. If it contains # or spaces, wrap the value in double quotes. Do not commit .env.
7. Run npm run server, keep this terminal open. Tables and sample notifications are created automatically.
8. Open a second terminal and run npm run dev.
9. Open http://localhost:5173. The API is http://localhost:8080.
10. In pgAdmin refresh the database > Schemas > public > Tables. Right-click a table > View/Edit Data > All Rows.
No XAMPP, MySQL, Java, or Firebase credentials are needed for the in-app demo.

## SRS traceability
| Requirement | Implementation | Demonstration |
|---|---|---|
| FR-G8-01 | Booking confirmation template, in-app record, optional FCM push | Booking > Confirm booking, open notification; configure FCM for actual push |
| FR-G8-02 | Scheduled reminder, preference timing 15/30/60/120 minutes, deduplication | Settings > set timing, book a seat; scheduler every 10 seconds; Send reminder now is a test trigger |
| FR-G8-03 | Trip cancellation/rescheduling alerts for confirmed bookings matching sample route/departure | Book, Reschedule, Cancel trip; integration uses actual trip IDs |
| FR-G8-04 | Waitlist offer with deadline, accept/decline, expiry job | Create offer, inspect countdown, accept/decline or let expire |
| FR-G8-05 | Cancellation with reassignment indicator | Cancel booking (with or without sample reassignment) |
| FR-G8-06 | JWT-scoped paged history, detail and unread status | Notifications > filters/detail, badge |
| FR-G8-07 | All enabled defaults, server-side locked categories, disabled optional types suppressed | Settings > disable General Updates, save, then send general update (SKIPPED) |
| FR-G8-08 | Web in-app delivery and optional actual Firebase Android push, logs and retries | Simulate failure/retry locally; configure Firebase for live device test |

## Code structure
src/main.jsx: history, detail, badge, preferences
src/Demo.jsx: group workflow demo, live offer countdown, delivery log
src/api.js: notification types, HTTP adapter
src/style.css: responsive design
server/server.mjs: main server, JWT authentication, history/preferences APIs, send()
server/database.mjs: PostgreSQL connection and parameter binding
server/schema.sql: notification, notification_preference, notification_log, device_token, booking, offer, event_key
server/workflows.mjs: event templates, reminder/expiry jobs, sample delivery retry
server/push.mjs: actual FCM provider integration, pending/failed push retry and invalid-token cleanup

## Firebase Android push (optional but required for full FR-G8-01/08 acceptance)
This project includes a server-side FCM adapter; it does not include an Android app because the requested UI is React. Obtain a Firebase project and Android app integration from the team. Use a development Firebase project and your own devices. Configure the Android app with the Firebase SDK and notification permissions. After authenticated sign-in, it must register its FCM token with POST /api/devices/register (JSON {"token":"<actual FCM token>","platform":"ANDROID"}, Authorization Bearer JWT). Update the token after refresh. The client must handle opening notifications using the notificationId/type/referenceId payload. Configure Application Default Credentials or set GOOGLE_APPLICATION_CREDENTIALS to a private service-account JSON path in .env (outside Git); set FCM_ENABLED=true and restart. Booking notifications enqueue push to registered Android devices; scheduler attempts delivery and retries failed push up to 3 times. The log records PUSH status; invalid registration tokens are removed. In-app is always available for web-only users, sufficient for the SRS's in-app OR email alternative. The Delivery module's simulated email retry is only a test feature, not actual email. Real FCM delivery requires credentials, a real token and a device; not tested here.

## API and integration
All notification routes require Authorization: Bearer JWT, and use authenticated user id. Demo login is POST /api/demo/login and is local-only.
GET /api/notifications?page=0&size=5&unreadOnly=false&type=TRIP_REMINDER
GET /api/notifications/{id}
PATCH /api/notifications/{id}/read
GET /api/notifications/unread-count
GET /api/notifications/preferences
PUT /api/notifications/preferences {"categories":[{"category":"GENERAL_UPDATE","enabled":false}]}
PUT /api/notifications/preferences/reminder-time {"reminderMinutesBefore":30}
POST /api/devices/register {"token":"<token>","platform":"ANDROID"}
Local demo: GET /api/demo/state, POST /api/demo/action {"action":"book"}, POST /api/demo/offer {"offerId":1,"decision":"ACCEPTED"}.
Trusted internal Node calls use async send({userId,type,title,message,referenceId}) and isAllowed(userId,type). Integrate with committed booking, trip and waitlist events from other groups; no unrestricted public send endpoint. Actual other-group event hookup, user foreign keys, real trip IDs and seat allocation are not part of the demo. Demo trip matching uses route and departure; reassignment is simulated. Use proper event IDs, transaction boundaries/outbox and real auth/role checks in shared production deployment. The backend runs loopback only, local demo login has no password and must be disabled before deploying. Set DEMO_MODE=false and VITE_LOCAL_LOGIN=false; adapt JWT validation to team identity provider, including issuer/audience and keys. Never expose local demo or service credentials publicly.

## Testing
npm test runs logic unit tests. JavaScript syntax checks and logic tests passed in the artifact environment. No live PostgreSQL server or pg/Firebase dependencies available there, so the live PostgreSQL connection, migration, React build and FCM device delivery require local verification.
Try each SRS row above. Check counts and read flags in notification, locked preferences via PUT, delivery logs, user isolation, reminder duplication and offer expiry. Stop both servers with Ctrl+C. To restart, rerun commands; database is persistent.

## Version 2: all five modules
Stop the old backend/frontend. Extract this archive into a new folder, copy your existing private .env into the new project root (do not overwrite with .env.example), run npm install, then npm run server and npm run dev in two terminals. Existing database tables and data are preserved; additive columns are initialized at startup.

Use the five module tabs. Booking accepts route, seat, boarding and departure offset. Trip alerts operate on a selected confirmed booking. Waitlist offers have configurable deadlines and an acceptance countdown. History and settings retain the original functionality. Delivery shows channel attempts and errors. These are notification-focused demonstration tools, not a complete booking or waitlist allocation engine.

### Integration events
For local integration, set a random INTERNAL_EVENT_KEY of at least 32 characters in .env. Trusted backend callers use POST /internal/notifications/events with X-Integration-Key and Content-Type: application/json. Do not expose the key in browser code. Each recipient needs a distinct userId; retries with the same eventId and userId are deduplicated. The caller must publish after committing its source transaction and supply verified user and reference IDs. Example payload:
```json
{
  "eventId": "booking-123-confirmed",
  "userId": 1,
  "type": "BOOKING_CONFIRMED",
  "referenceId": 123,
  "data": {
    "route": "CoU Campus to Kandirpar",
    "seat": "B4",
    "boarding": "Main gate",
    "departure": "2027-01-01T08:00:00+06:00"
  }
}
```
Use BOOKING_CANCELLED (route, seat, reassigned boolean), TRIP_REMINDER (route, seat, boarding, departure), TRIP_CANCELLED (route, departure), TRIP_RESCHEDULED (route, oldDeparture, departure), WAITLIST_SEAT_OFFER (route, seat, deadline), WAITLIST_OFFER_EXPIRED (route, seat), GENERAL_UPDATE (message). The trusted upstream trip/waitlist service must publish real reminders and expiry events; local scheduler operates on local demo tables, not external group databases.

### Optional real SMTP fallback
Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD and SMTP_FROM in .env using your development mail provider. A trusted integration caller can supply an optional verified email field in an event; the server stores it in notification_contact. When no push log is queued, email is queued for that recipient. The scheduler sends using Nodemailer with TLS and retries failed messages up to three attempts. No real emails are sent until configuration and a verified contact exist. Simulated failure is separately labeled and never sent to SMTP. Use a development inbox for testing.

### Verification
14 logic tests pass with Node 24. Live PostgreSQL, browser build, Firebase and SMTP were not verified in the delivery environment because package dependencies and service credentials were unavailable. Run npm install, npm test, npm run build locally. Use pgAdmin to inspect public.notification, notification_preference, notification_log, booking, offer, device_token, and notification_contact.
