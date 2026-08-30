# BotLedger

BotLedger is a private, installable web app for autonomous robotics teams. It keeps shared inventory accurate, records which teammate holds each item, and turns robot tasks into visible build progress.

## What is included

- Admin-created email/password accounts with forced first-login password changes
- Admin/member permissions enforced in PostgreSQL Row Level Security
- Atomic multi-item checkout, partial returns, low-stock alerts, custody, and immutable stock history
- Multiple robot projects with tasks, assignees, due dates, calculated completion, and progress-snapshot updates
- Responsive phone, tablet, and desktop navigation; light/dark themes; installable PWA shell
- SQL migrations, bootstrap tooling, unit tests, policy tests, browser smoke tests, and CI

## Local setup

Requirements: Node.js 24+, npm, a Supabase project, and optionally Docker for the local Supabase stack.

1. Install packages:

   ```bash
   npm install
   ```

2. Create a Supabase project, then link and apply the schema:

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

3. Copy `.env.example` to `.env.local`. Fill in the Project URL, publishable key, service-role key, site URL, and temporary bootstrap-admin values. The service-role key must never use a `NEXT_PUBLIC_` prefix.

4. Disable public sign-up in Supabase Auth, add `http://localhost:3000/auth/callback` to allowed redirect URLs, and create the first administrator:

   ```bash
   npm run bootstrap:admin
   ```

   Remove the `BOOTSTRAP_ADMIN_*` values afterward. Future accounts are created from **Team members** inside BotLedger.

5. Start the app:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000), sign in with the temporary admin password, and choose a private password.

## Verification

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

For database policy tests, start the local Supabase stack and run `npm run db:test`. For browser smoke tests, install Chromium once with `npx playwright install chromium`, then run `npm run test:e2e`.

## Deployment

Deploy the Next.js project to Vercel or another Node.js host and add the four non-bootstrap environment values from `.env.example`. Set `NEXT_PUBLIC_SITE_URL` to the production HTTPS origin, add `https://YOUR_DOMAIN/auth/callback` in Supabase Auth redirect settings, apply migrations with `npx supabase db push`, and confirm the PWA manifest and service worker are served over HTTPS.

The app requires a network connection for authentication and mutations. Its service worker caches only the offline shell and static icon; private inventory and project responses are never stored for offline use.
