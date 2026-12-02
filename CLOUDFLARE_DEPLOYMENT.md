# ZNS Lead Tracker — Cloudflare Workers & D1 Deployment Guide

## 1. Create the Cloudflare D1 Database
```bash
npx wrangler d1 create zns-lead-tracker-db
```
Copy the returned `database_id` into `wrangler.jsonc` under `d1_databases[0].database_id`.

## 2. Apply Drizzle Migrations
Local D1:
```bash
npm run db:migrate:local
```
Production (Remote) D1:
```bash
npm run db:migrate:remote
```

## 3. Seed Initial Two Founder Accounts
Never hardcode production passwords in source code. Provide passwords via environment variables:

```powershell
# PowerShell (Local)
$env:SEED_FOUNDER_1_PASSWORD="StrongPassword1!"
$env:SEED_FOUNDER_2_PASSWORD="StrongPassword2!"
node scripts/seed-founders.mjs

# PowerShell (Remote Production)
node scripts/seed-founders.mjs --remote
```

## 4. Configure Secrets in Cloudflare Workers
```bash
npx wrangler secret put SESSION_SECRET
```
(Optional) If adding R2 for raw Excel archiving later, add an `r2_buckets` binding in `wrangler.jsonc`.

## 5. Build & Deploy with OpenNext for Cloudflare
```bash
npm run cf:build
npm run cf:deploy
```
