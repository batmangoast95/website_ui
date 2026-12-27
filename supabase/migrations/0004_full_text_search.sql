-- NOIR search migration 0004
-- PostgreSQL full-text search is the first-stage search engine; embeddings can be
-- added later after selecting a model and a privacy/retention policy.

alter table public.listings
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) stored;

create index if not exists listings_search_vector_idx
  on public.listings using gin(search_vector);
