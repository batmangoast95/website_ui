# NOIR

NOIR is a premium, editorial-style community and discovery platform. The initial build is a React + TypeScript + Vite frontend.

## Current status
- Responsive public homepage and navigation
- Discovery, community, creator, login and registration route placeholders
- Editorial listing cards and search interface
- Age notice UI (not a legal age-verification system)
- No backend or authentication is connected yet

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
1. Connect Supabase Auth and PostgreSQL.
2. Add server-enforced roles and row-level security.
3. Build admin publishing and moderation workflows.
4. Add approved official destination links and affiliate click tracking.
5. Add privacy, terms, community guidelines, reporting and age-assurance flows.

Never commit `.env`, API keys, service-role keys, passwords or other secrets.