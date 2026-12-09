# Roomito

A lightweight Next.js rental enquiry site. Renters can describe what they need, and room owners can send property details and photographs. Applications are forwarded to a configured Telegram chat; the site has no database, accounts, or public property listings.

## Setup

1. Copy `.env.example` to `.env.local`.
2. Set the Telegram bot token and destination chat ID in `.env.local`:

   ```dotenv
   TELEGRAM_BOT_TOKEN=
   TELEGRAM_CHAT_ID=
   ```

   Keep both values server-side. Do not prefix them with `NEXT_PUBLIC_` or commit `.env.local`.
3. Install dependencies and start the site:

   ```powershell
   npm install
   npm run dev
   ```

The application endpoint is `/api/submit-application`. It sends application text with Telegram `sendMessage`, a single property photograph with `sendPhoto`, and multiple photographs with `sendMediaGroup`. Photographs are resized in the browser before upload and are not permanently stored by the website. If photo delivery fails after the application message succeeds, retries send only the undelivered photographs.

The route uses in-memory rate limiting and short-lived delivery state for duplicate protection. This works per running application process; deployments with multiple serverless instances should also enable the hosting provider's request rate limiting for a shared limit.

## Validation

```powershell
npm run typecheck
npm run lint
npm run build
```
