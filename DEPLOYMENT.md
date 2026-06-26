# Deployment & Manual Setup

## 1. Environment variables

Set these in your host (e.g. Vercel → Project → Settings → Environment Variables)
and in local `.env.local`:

### Core (required)
```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
OPENROUTER_API_KEY=sk-or-v1-...
NEXT_PUBLIC_APP_URL=https://yourdomain.com
# Optional: override the default model
OPENROUTER_MODEL=openai/gpt-4o-mini
```

### Stripe (required for billing — optional otherwise)
```
STRIPE_SECRET_KEY=sk_live_... (or sk_test_...)
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_MONTHLY=price_...   # Pro monthly recurring price id
STRIPE_PRICE_YEARLY=price_...    # Pro yearly recurring price id
```
> Billing is **off** until all four Stripe vars are set. The app builds and runs
> without them; `/api/stripe/*` returns 503 and the pricing page still renders.

Validate at runtime via `GET /api/health` (returns `coreEnv` + `billingConfigured`).

## 2. Database

Run, in order, in the Supabase SQL editor:
1. `supabase/migrations.sql`
2. `supabase/saas-foundation.sql`
3. `supabase/stripe.sql`

Then confirm via `GET /api/health` and a signed-in smoke test.

## 3. Supabase Auth
- Authentication → URL Configuration → **Site URL** = your domain.
- Add **Redirect URL** `https://yourdomain.com/auth/callback`.

## 4. Stripe setup
1. Create two recurring Prices on a "Pro" Product (monthly + yearly); copy their `price_...` ids.
2. Create a webhook endpoint → `https://yourdomain.com/api/stripe/webhook`.
   Subscribe to: `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`.
   Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
3. Enable the Customer Portal in the Stripe dashboard (Billing → Customer portal).
4. Keep the displayed prices in `components/billing/PricingCards.tsx` in sync with your Stripe prices.

## 5. Deploy checklist
- [ ] Migrations applied (3 files)
- [ ] Core env vars set; `GET /api/health` → `status: ok`
- [ ] Supabase Site URL + redirect set
- [ ] Stripe prices, webhook, and portal configured
- [ ] `npm run build` passes in CI
- [ ] Custom domain + HTTPS (automatic on Vercel)
- [ ] Set an OpenRouter monthly spend cap/alert
- [ ] Add error monitoring (e.g. Sentry) and product analytics

## Notes
- Rate limiting is in-process (per instance). For multi-instance scale, back
  `lib/rate-limit.ts` with Upstash/Redis behind the same `rateLimit` signature.
- Security headers + CSP are set in `next.config.ts`.
