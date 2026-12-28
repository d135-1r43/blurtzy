#!/bin/bash
# Lets people delete their account in a Keycloak whose realm was created before Blurtzy could do that.
# New installations have it already. Runs inside the Keycloak container, and running it again does no harm:
#   docker compose up -d
#   docker compose exec -T keycloak bash -s < deploy/enable-account-deletion.sh
# It allows the client "blurtzy", which only the app has the secret of, to manage the realm's users.
set -euo pipefail

session=$(mktemp)
trap 'rm -f "$session"' EXIT
kcadm() { /opt/keycloak/bin/kcadm.sh "$@" --config "$session"; }
id_of() { kcadm get clients -r blurtzy -q "clientId=$1" --fields id --format csv --noquotes; }

kcadm config credentials --server http://localhost:8080/auth --realm master \
  --user "$KC_BOOTSTRAP_ADMIN_USERNAME" --password "$KC_BOOTSTRAP_ADMIN_PASSWORD"
app=$(id_of blurtzy)
management=$(id_of realm-management)
kcadm update "clients/$app" -r blurtzy -s serviceAccountsEnabled=true
kcadm add-roles -r blurtzy --uusername service-account-blurtzy --cclientid realm-management --rolename manage-users
# The client's tokens only carry roles that are in its scope
role=$(kcadm get "clients/$management/roles/manage-users" -r blurtzy)
echo "[$role]" | kcadm create "clients/$app/scope-mappings/clients/$management" -r blurtzy -f -
# Keycloak's admin API only accepts tokens with this scope. The app asks for it, sign-ins don't.
scope=$(kcadm get client-scopes -r blurtzy --fields id,name --format csv --noquotes | sed -n 's/,kc-admin-api$//p')
[ -n "$scope" ] || { echo "This Keycloak has no client scope kc-admin-api: update it first" >&2; exit 1; }
kcadm update "clients/$app/optional-client-scopes/$scope" -r blurtzy
echo "People can now delete their account"
