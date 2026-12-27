# NOIR AI roadmap

AI is a product capability, not an autonomous publisher. The core NOIR model remains a human-curated directory of official destinations and adult community discovery.

## Phase 1 — Editorial assistance
- Suggest category and tags from the listing's own description and public official-site metadata.
- Draft concise summaries and search snippets.
- Detect duplicate submissions and malformed or suspicious outbound URLs.
- Suggest moderation/report priority based on report reason and listing metadata.
- Keep a human approval step for every listing, creator profile and community publication.

## Phase 2 — Better discovery
- Add PostgreSQL full-text search first.
- Add semantic embeddings only after choosing a provider/model and defining retention, deletion and data-processing rules.
- Use tags, saves and aggregate interaction signals for recommendations; do not expose private member activity.
- Keep affiliate ranking separate from relevance and clearly disclose commercial links.

## Phase 3 — Trust and safety support
- Use AI to triage reports, identify policy categories and surface review context.
- Escalate possible underage, non-consensual, coercive, stolen or rights-infringing material for immediate human review.
- Never use AI confidence as proof of age, consent, ownership or distribution rights.
- Do not generate, host or transform explicit imagery as part of the discovery workflow.

## Data and control principles
- Store provider, model, timestamp, structured suggestions, safety flags and reviewer decision in `ai_enrichment_jobs`.
- Do not send member private messages, emails, passwords or private profile data to an AI provider.
- Prefer local models for low-risk metadata tasks; use external APIs only after provider terms and data handling are reviewed.
- Keep AI jobs server-side. The browser publishable key must not be used to create privileged AI jobs.
- Never auto-publish, auto-approve consent/age claims, or automatically dismiss rights and safety reports.
- Record human review decisions and model versions so outputs can be audited and rolled back.
