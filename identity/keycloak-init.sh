#!/bin/bash
# Creates the demo accounts of the realm "hedera-wallet". Run by the container
# keycloak-init of compose.yaml. The passwords come from the environment, never
# from the repository.
set -euo pipefail

SERVER="http://keycloak:8080"
REALM="hedera-wallet"
CONFIG="/tmp/kcadm.config"
kc() { /opt/keycloak/bin/kcadm.sh "$@" --config "$CONFIG"; }

# Keycloak takes a while to start and to import the realm: try again.
ready=0
for ((i = 0; i < 60; i++)); do
  if kc config credentials --server "$SERVER" --realm master \
    --user "$KC_BOOTSTRAP_ADMIN_USERNAME" \
    --password "$KC_BOOTSTRAP_ADMIN_PASSWORD" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 5
done
[ "$ready" = "1" ] || { echo "Keycloak does not answer after 5 minutes." >&2; exit 1; }

# $1 account, $2 role, $3 first name. An account that exists is completed.
create_account() {
  local out
  if ! out=$(kc create users -r "$REALM" -s username="$1" -s enabled=true \
    -s email="$1@example.com" -s emailVerified=true \
    -s firstName="$3" -s lastName=Demo 2>&1); then
    if [[ "${out,,}" == *exists* ]]; then
      echo "$1 already exists."
    else
      echo "$out" >&2
      exit 1
    fi
  fi
  kc set-password -r "$REALM" --username "$1" --new-password "$DEMO_USER_PASSWORD"
  kc add-roles -r "$REALM" --uusername "$1" --rolename "$2"
  echo "Account $1 ready (role $2)."
}

create_account reader-demo reader Reader
create_account writer-demo writer Writer
