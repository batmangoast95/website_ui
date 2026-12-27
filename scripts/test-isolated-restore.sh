#!/usr/bin/env bash
# Synthetic-data restore drill. Only run inside a disposable CI runner.
set -euo pipefail
: "${NOIR_DB_URL:?}"
: "${NOIR_BACKUP_OUTPUT:?}"
: "${NOIR_BACKUP_PASSPHRASE:?}"
[[ "$NOIR_DB_URL" == "postgresql://postgres:postgres@127.0.0.1:54322/postgres" ]] || { echo "Refusing non-local target"; exit 1; }
work_dir=$(mktemp -d)
trap 'cd "$work_dir" 2>/dev/null && supabase stop --no-backup >/dev/null 2>&1 || true; rm -rf "$work_dir"' EXIT
gpg --batch --no-symkey-cache --pinentry-mode loopback --passphrase-fd 3 --decrypt "$NOIR_BACKUP_OUTPUT" 3<<<"$NOIR_BACKUP_PASSPHRASE" | tar -xf - -C "$work_dir"
supabase stop --no-backup
cd "$work_dir"
supabase init
supabase start
# Disconnect the database container before importing any data. Use only Docker's local socket afterward.
mapfile -t db_containers < <(docker ps --filter 'name=supabase_db_' --format '{{.ID}}')
[[ ${#db_containers[@]} -eq 1 ]] || { echo "Expected one local database container"; exit 1; }
db_container="${db_containers[0]}"
[[ "$(docker inspect --format '{{.HostConfig.NetworkMode}}' "$db_container")" != "host" ]] || { echo "Refusing host-networked database"; exit 1; }
mapfile -t networks < <(docker inspect --format '{{range $k, $v := .NetworkSettings.Networks}}{{println $k}}{{end}}' "$db_container" | sed '/^$/d')
for network in "${networks[@]}"; do docker network disconnect -f "$network" "$db_container"; done
[[ -z "$(docker inspect --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}' "$db_container")" ]] || { echo "Database remains network connected"; exit 1; }
cat > privileges.sql <<'SQL'
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated, service_role;
SQL
docker cp privileges.sql "$db_container:/tmp/restore-privileges.sql"
docker cp roles.sql "$db_container:/tmp/restore-roles.sql"
docker cp schema.sql "$db_container:/tmp/restore-schema.sql"
docker cp data.sql "$db_container:/tmp/restore-data.sql"
docker exec -e PGPASSWORD=postgres "$db_container" psql -U supabase_admin -d postgres --single-transaction --set ON_ERROR_STOP=1 \
  --file /tmp/restore-privileges.sql --file /tmp/restore-roles.sql --file /tmp/restore-schema.sql \
  --command 'SET session_replication_role = replica' --file /tmp/restore-data.sql > restore.log 2>&1 || { echo "Synthetic restore failed"; tail -20 restore.log; exit 1; }
test "$(docker exec -e PGPASSWORD=postgres "$db_container" psql -U supabase_admin -d postgres -Atc "select count(*) from auth.users where email = 'noir-member@example.com'")" = 1
test "$(docker exec -e PGPASSWORD=postgres "$db_container" psql -U supabase_admin -d postgres -Atc "select count(*) from information_schema.tables where table_schema = 'public' and table_name = 'listings'")" = 1
echo "Synthetic account and listings table restored."
