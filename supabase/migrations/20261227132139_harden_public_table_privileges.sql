-- Remove database privileges not needed by browser-facing roles; RLS does not govern TRUNCATE.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
