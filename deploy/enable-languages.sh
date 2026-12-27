#!/bin/bash
# Lets the sign-in pages speak German in a Keycloak whose realm was created before Blurtzy did.
# New installations have it already. Runs inside the Keycloak container, and running it again does no harm:
#   docker compose up -d
#   docker compose exec -T keycloak bash -s < deploy/enable-languages.sh
set -euo pipefail

session=$(mktemp)
trap 'rm -f "$session"' EXIT
kcadm() { /opt/keycloak/bin/kcadm.sh "$@" --config "$session"; }

kcadm config credentials --server http://localhost:8080/auth --realm master \
  --user "$KC_BOOTSTRAP_ADMIN_USERNAME" --password "$KC_BOOTSTRAP_ADMIN_PASSWORD"
kcadm update realms/blurtzy -s internationalizationEnabled=true -s 'supportedLocales=["en","de"]' -s defaultLocale=en
echo "The sign-in pages now speak English and German"
