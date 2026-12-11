# Off-Market Exchange

Members-only off-market marketplace for verified Wisconsin investors and business owners, by
**Renard Realty Group + NxGen Investments**. Rehab estimates by InvestPro Construction.

## What it does

- **Membership**: people apply at `/apply` (choose a plan), Shane approves them in `/admin`, then they pay through
  Stripe Checkout and get in. Admin can also give free access. Without Stripe keys, approval alone grants access.
- **Search**: map (OpenStreetMap) + list, filters for asset type, county, price, cap rate, beds and keyword,
  value-add filter, sort, saved searches and favorites.
- **Listings**: photos (Vercel Blob), facts, financials (NOI, cap rate, GRM, SDE), financing calculator,
  InvestPro rehab estimate with ARV and equity spread, contact-the-seller, request-a-walkthrough.
- **Members list deals** at `/post`; nothing goes live until an admin publishes it.
- **Ad revenue**: search banner and listing sidebar slots (managed in Admin > Ads), sponsored listings pinned to the top,
  a partner directory (`/partners`), and a public `/advertise` page that collects advertiser requests.
- **Password reset**: "Forgot your password?" on the sign-in page (`/forgot`). With `RESEND_API_KEY` and `EMAIL_FROM`
  set, the member gets a one-time link by email (60 minutes). Without them, the request shows in Admin > Members and
  Shane creates a one-time link there (24 hours) to text or email himself. Links open `/reset/<token>`.
- **Admin** (`/admin`): applications, listings review, members and billing status, ads, partners.
- 18 fictional sample listings load on first run. Admin > Listings > "Remove all sample listings" clears them.

## Setup (one time)

1. **Vercel project**: import this repo. Framework preset: Next.js.
2. **Database**: Vercel project > Storage > Marketplace > Neon (free tier is fine). It sets `DATABASE_URL`.
   Tables are created automatically on first visit.
3. **Photos**: Vercel project > Storage > Blob > Create. It sets `BLOB_READ_WRITE_TOKEN`.
4. **Environment variables** (Project Settings > Environment Variables), see `.env.example`:
   - `SESSION_SECRET`: a long random string.
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD`: Shane's first sign-in. Change the password at `/account` afterward.
   - `SITE_URL`: the public address, e.g. `https://deals.renardrealtygroup.com`.
5. **Stripe** (optional until you're ready to charge):
   - Product catalog: create three monthly prices (Investor $49, Pro Investor $149, Business Owner $99) and put their
     `price_...` IDs in `STRIPE_PRICE_INVESTOR`, `STRIPE_PRICE_PRO`, `STRIPE_PRICE_OWNER`.
   - `STRIPE_SECRET_KEY` from Developers > API keys.
   - Developers > Webhooks > Add endpoint `https://<your site>/api/stripe/webhook` with events
     `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
     `customer.subscription.deleted`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
   - Settings > Billing > Customer portal: turn it on so members can update cards and cancel.
6. **Domain**: Vercel > Domains > add e.g. `deals.renardrealtygroup.com` and the CNAME record Vercel shows.

Plan prices shown on the site live in `lib/config.ts` (`PLANS`); ad rates in `AD_SLOTS`.

## Development

```
npm install
cp .env.example .env.local   # a local Postgres works for DATABASE_URL
npm run dev
```

This information herein contains intellectual property of Shane J. Renard - Renard Realty Group & NxGen Investments.
