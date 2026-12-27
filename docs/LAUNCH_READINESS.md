# NOIR launch readiness

NOIR is an adult-oriented directory and community linking to official destinations. This document records requirements; it is not a declaration that they are complete or legal advice.

## Release gates

- [ ] Complete independent security review and isolated authorization tests for all exposed tables, functions, account states and user roles. Frontend route guards are not a security boundary.
- [ ] Confirm email delivery, sender domain, authentication redirects, minimum password strength, rate limiting, abuse prevention and recovery for the production domain.
- [ ] Supabase security advisor flagged leaked password protection as disabled on 2026-12-27. Supabase documents this feature as Pro plan and above; assess plan and enable where available. See https://supabase.com/docs/guides/auth/password-security.
- [ ] Confirm a tested backup and restore procedure, monitoring, alert recipients, and operational response ownership.
- [ ] Identify operating entity and launch jurisdictions. Obtain qualified legal review covering age assurance, privacy, data retention, terms, disclosure, consent, takedowns and any regional restrictions. The current age declaration alone is not age verification.
- [ ] Establish a monitored safety and rights contact, triage process, rapid removal process and escalation for imminent harm.
- [ ] Verify each service provider permits the actual model, geographic markets and data involved, including hosting, email, analytics and Supabase. Do not assume eligibility from generic marketing pages.
- [ ] Select and verify a domain and staging environment. Configure TLS, production Supabase environment variables and precise auth redirect URLs. Test links and recovery on the deployed origin before public access.
- [ ] Create original, accurate, rights-respecting editorial content. Verify each official destination and its age/access requirements. Do not import third-party media or content without appropriate rights.
- [ ] Obtain affiliate account approval and tracking links before claiming an affiliate partnership or revenue. Disclose affiliate relationships prominently and check program restrictions, geographic eligibility and payout terms. One candidate is Stripcash: https://stripcash.com/ and https://stripcash.com/terms. Approval, jurisdiction and earnings are not guaranteed.

## Deployment preparation

The Vite build outputs `dist/`; use `npm run build`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the intended environment at build time. Never put a service role key in the frontend or public repository. Configure the host to serve the SPA entry point for client-side navigation. Enable TLS and a host-level security-header policy suited to the selected platform, then verify direct navigation to nested routes and password recovery. Do not deploy public access until the release gates are satisfied.

The connected Supabase project is currently the user's development project. Do not use it as an automated destructive test fixture or assume it is a production environment. Isolated GitHub Actions tests create and destroy their own local stack.

## Observations from 2026-12-27

- Connected project reported ACTIVE_HEALTHY; all 20 listed public tables had row-level security enabled.
- Security advisor reported leaked-password protection disabled; an advisor result is not a security audit.
- Performance advisor reported unindexed foreign keys and RLS initialization-plan opportunities. Prioritize measured workloads and verify indexes and policy changes in an isolated environment before deployment.
- The repository's full browser suite tests a representative user journey, not all routes or all security states.
