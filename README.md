# NOIR

NOIR is a premium, editorial-style adult discovery and community platform. It uses a public curated directory with member features behind Supabase authentication.

## Implemented
- Responsive dark editorial homepage and global 18+ self-attestation notice
- Supabase client scaffold using the public publishable key
- Email/password registration, sign-in, password recovery, session persistence and sign-out
- Member dashboard with saved discoveries, profile editing, activity and reply notifications
- Live public directory reading published listings from PostgreSQL
- Listing detail pages with official/affiliate outbound links and click records
- Authenticated listing reports for rights, consent, safety and broken-link concerns
- Forum-first homepage, searchable and sortable board topic lists, member-only discussion pages and replies
- Discussion and reply reports with admin hide/restore actions
- Admin forum board drafts and publish/unpublish controls
- Admin-only listing draft creation, optional board association, review queue, publish and archive actions
- Draft policy pages for privacy, terms, guidelines, affiliate disclosure and takedowns
- GitHub Actions typecheck/build workflow

## Supabase setup
The current NOIR Supabase project URL and publishable key are preconfigured in `src/lib/supabase.ts`; no local environment file is needed for this project. Optional `.env.local` values can override them for another environment.
Never put a service-role/secret key in a Vite environment variable or frontend code.
For a new development database, apply every SQL file in `supabase/migrations/` in numeric order. Existing databases should apply only migrations not already recorded. Configure Supabase Auth redirect URLs for the local and production `/reset-password` paths.

The migrations are a development baseline, not a production security audit. Test all RLS policies as anonymous, member, moderator and admin users before launch. Configure Supabase Auth email confirmation, allowed redirect URLs (including the local and production `/reset-password` URLs), password policy and abuse protections.

## Create forum boards
Sign in as an admin, open the publishing studio and use Forum boards to create a draft board and publish it. The homepage lists published boards. Recent discussion titles are visible only to signed-in members of the relevant communities. The visual-only preview has no database and therefore displays an empty state.

## First admin account
After creating your own account, find its UUID in Supabase Authentication → Users. In the SQL Editor, assign the admin role to that exact UUID:

```sql
insert into public.user_roles (user_id, role)
values ('YOUR-AUTH-USER-UUID', 'admin')
on conflict (user_id) do update set role = 'admin';
```

Never grant admin or moderator roles from the public client.

## Local visual preview (Windows)

Run `start-local-preview.bat`, or use `npm install` followed by `npm run dev:offline`. Open the local URL printed in the terminal. This mode disables the Supabase client and is for checking the visual design and navigation only; registration, listings, communities and admin features require a configured backend. The homepage uses example cards. Stop the server with Ctrl+C.

## Run locally with the configured Supabase project
```bash
npm install
npm run dev
```

## Build checks
```bash
npm run typecheck
npm run build
```

## Important launch requirements
- The 18+ notice is a self-declaration, not robust age verification. Select and implement age assurance that meets the laws and platform obligations for each launch market.
- NOIR's initial model is official outbound links and editorial descriptions, not hosting or re-uploading third-party videos or images.
- Never publish leaked, pirated, stolen, non-consensual, coercive or underage material. Require documented distribution rights, performer consent and age eligibility.
- Configure a monitored rights/privacy contact, rapid report review, takedown workflow and repeat-infringer policy.
- Review privacy, retention, cookies, analytics, affiliate disclosures and terms with qualified counsel before public launch.
- Confirm that hosting, payment, analytics, email and affiliate providers permit the intended adult-oriented discovery business.
- The app's RLS policies and outbound-link flow require security testing; frontend route guards are not a security boundary.

Never commit `.env.local`, API keys, service-role keys, passwords or other secrets.
