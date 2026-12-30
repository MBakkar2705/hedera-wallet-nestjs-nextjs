#!/bin/sh
# Run once, inside the Vault container:
#   docker compose exec vault sh /vault/setup-backend-access.sh
# Turns on the audit log and AppRole, loads the policy of the backend and
# prints a role_id and a secret_id for backend/.env.
set -eu

printf 'Vault token (hidden): '
stty -echo
read -r VAULT_TOKEN
stty echo
printf '\n'
export VAULT_TOKEN

if ! vault audit list 2>/dev/null | grep -q '^file/'; then
  vault audit enable file file_path=/vault/logs/audit.log
fi
if ! vault auth list | grep -q '^approle/'; then
  vault auth enable approle
fi
vault policy write backend /vault/backend-policy.hcl
vault write auth/approle/role/backend \
  token_policies=backend \
  token_no_default_policy=true \
  token_ttl=20m \
  token_max_ttl=1h

echo "VAULT_ROLE_ID=$(vault read -field=role_id auth/approle/role/backend/role-id)"
echo "VAULT_SECRET_ID=$(vault write -f -field=secret_id auth/approle/role/backend/secret-id)"
