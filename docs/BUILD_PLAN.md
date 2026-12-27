# NOIR build plan

## Phase 1 — foundation (committed)
- React, TypeScript and Vite application
- Responsive editorial homepage and navigation
- Initial route placeholders
- Dark NOIR visual system
- Initial PostgreSQL schema and row-level security policies

## Phase 2 — connected application
- Configure Supabase project and environment variables
- Implement email/password authentication and protected routes
- Build real category, listing, creator and community pages
- Add search, bookmarks, follows and member profiles

## Phase 3 — operations and revenue
- Admin listing and creator publishing workflow
- Moderator queue, reports and moderation audit trail
- Safe outbound redirect endpoint with destination allow-listing
- Affiliate click attribution and aggregate reporting

## Phase 4 — launch readiness
- Age assurance appropriate to target jurisdictions
- Privacy policy, terms, community rules, affiliate disclosure and takedown process
- Accessibility, SEO, performance, backups and security review
- Production deployment after confirming the host permits the intended lawful content model

## Important
The age notice in the initial UI is only an acknowledgement, not identity or age verification. The SQL migration is a starting schema and must be tested in a Supabase project before production use. Do not put service-role keys in frontend code.