#!/usr/bin/env bash
# Create an encrypted logical export. The URL and passphrase must come from a secure environment.
set -euo pipefail
umask 077
: "${NOIR_DB_URL:?NOIR_DB_URL must be set}"
: "${NOIR_BACKUP_PASSPHRASE:?NOIR_BACKUP_PASSPHRASE must be set}"
: "${NOIR_BACKUP_OUTPUT:?NOIR_BACKUP_OUTPUT must be set}"
if [[ ${#NOIR_BACKUP_PASSPHRASE} -lt 24 ]]; then
  echo "Use an independently generated backup passphrase of at least 24 characters." >&2
  exit 1
fi
work_dir=$(mktemp -d)
trap 'rm -rf "$work_dir"' EXIT
# The CLI runs pg_dump in Docker. Never enable shell tracing around these commands.
supabase db dump --db-url "$NOIR_DB_URL" --role-only -f "$work_dir/roles.sql"
supabase db dump --db-url "$NOIR_DB_URL" -f "$work_dir/schema.sql"
supabase db dump --db-url "$NOIR_DB_URL" --data-only --use-copy -f "$work_dir/data.sql"
tar -C "$work_dir" -cf - roles.sql schema.sql data.sql |
  gpg --batch --yes --no-symkey-cache --pinentry-mode loopback --passphrase-fd 3 \
    --symmetric --cipher-algo AES256 --output "$NOIR_BACKUP_OUTPUT" 3<<<"$NOIR_BACKUP_PASSPHRASE"
test -s "$NOIR_BACKUP_OUTPUT"
