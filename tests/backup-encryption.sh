#!/usr/bin/env bash
set -euo pipefail
test_dir=$(mktemp -d)
trap 'rm -rf "$test_dir"' EXIT
mkdir "$test_dir/bin"
cat > "$test_dir/bin/supabase" <<'MOCK'
#!/usr/bin/env bash
while [[ $# -gt 0 ]]; do
  if [[ $1 == -f ]]; then printf 'synthetic-test-data\n' > "$2"; exit; fi
  shift
done
exit 1
MOCK
chmod +x "$test_dir/bin/supabase"
export PATH="$test_dir/bin:$PATH" NOIR_DB_URL="postgres://local-test" NOIR_BACKUP_PASSPHRASE="independent-local-passphrase-45-characters"
export NOIR_BACKUP_OUTPUT="$test_dir/export.gpg"
bash scripts/encrypted-db-export.sh
test -s "$NOIR_BACKUP_OUTPUT"
! grep -a -q 'synthetic-test-data' "$NOIR_BACKUP_OUTPUT"
gpg --batch --no-symkey-cache --pinentry-mode loopback --passphrase-fd 3 --decrypt "$NOIR_BACKUP_OUTPUT" 3<<<"$NOIR_BACKUP_PASSPHRASE" 2>/dev/null | tar -tf - | sort > "$test_dir/list"
printf 'data.sql\nroles.sql\nschema.sql\n' > "$test_dir/expected"
diff -u "$test_dir/expected" "$test_dir/list"
if NOIR_BACKUP_PASSPHRASE=short bash scripts/encrypted-db-export.sh >/dev/null 2>&1; then exit 1; fi
echo "Encrypted export test passed."
