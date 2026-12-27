# NOIR

NOIR is a premium, editorial-style community and discovery platform. The initial build is a React + TypeScript + Vite frontend.

## Current status
- Responsive public homepage and navigation
- Discovery, community, creator, login and registration route placeholders
- Editorial listing cards and search interface
- Supabase JS client scaffold (authentication UI and database queries are not connected yet)
- Age notice UI (not a legal age-verification system)

## Supabase setup
1. In the project root, copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` to your project URL.
3. Set `VITE_SUPABASE_PUBLISHABLE_KEY` to your Supabase publishable key.
4. Never put a service-role/secret key in a Vite environment variable or frontend code.
5. In Supabase Dashboard → SQL Editor, review and run `supabase/migrations/0001_initial_schema.sql` first, then `supabase/migrations/0002_security_hardening.sql`.

The SQL migration is an initial development schema, not a production security audit. Review RLS policies, test access as anonymous/member/moderator/admin users, and assign the first admin manually only after confirming the correct auth user UUID.

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run typecheck
npm run build
```

## Next milestones
1. Connect Supabase Auth to registration, login, logout and session state.
2. Add server-enforced roles and test row-level security.
3. Build admin publishing and moderation workflows.
4. Add approved official destination links and affiliate click tracking.
5. Add privacy, terms, community guidelines, reporting and age-assurance flows.

Never commit `.env.local`, API keys, service-role keys, passwords or other secrets.
