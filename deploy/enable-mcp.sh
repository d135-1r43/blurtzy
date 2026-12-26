#!/bin/bash
# Adds the sign-in for AI assistants to a Keycloak whose realm was created before Blurtzy had an MCP server.
# New installations have it already. Runs inside the Keycloak container, and running it again does no harm:
#   docker compose up -d
#   docker compose exec -T keycloak bash -s < deploy/enable-mcp.sh
# It replaces the realm's client profiles and policies. Blurtzy had none before.
set -euo pipefail

realm=/opt/keycloak/data/import/blurtzy-realm.json
session=$(mktemp)
trap 'rm -f "$session"' EXIT
kcadm() { /opt/keycloak/bin/kcadm.sh "$@" --config "$session"; }
# Prints one top-level object of the realm file
section() { sed -n "/^  \"$1\": {\$/,/^  },\$/p" "$realm" | sed -e '1s/.*/{/' -e '$s/.*/}/' -e "s|\${PUBLIC_URL}|$PUBLIC_URL|g"; }

section clientProfiles | grep -q ai-assistants || { echo "$realm is outdated: update the repository and restart Keycloak" >&2; exit 1; }
kcadm config credentials --server http://localhost:8080/auth --realm master \
  --user "$KC_BOOTSTRAP_ADMIN_USERNAME" --password "$KC_BOOTSTRAP_ADMIN_PASSWORD"
section clientProfiles | kcadm update client-policies/profiles -r blurtzy -f -
section clientPolicies | kcadm update client-policies/policies -r blurtzy -f -
echo "AI assistants can now sign in for $PUBLIC_URL/mcp"
