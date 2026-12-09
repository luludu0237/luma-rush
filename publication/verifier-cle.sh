#!/usr/bin/env bash
# Vérifie qu'une clé PUBLIQUE (publishable) appartient bien à un projet Supabase, en LECTURE SEULE (/auth/v1/settings :
# réglages publics d'authentification, aucune donnée de joueur, aucune écriture). La clé n'est jamais affichée.
# Usage : bash publication/verifier-cle.sh <project_ref> <fichier> [n° de la clé dans le fichier, 1 par défaut]
#   config-recuperation.js : clé 1 = nouvelle base (zfhjrlhabdfbhwmaafjx), clé 2 = ancienne base (whnqusvoeplokkhnrihn).
set -euo pipefail
ref="$1"; file="$2"; n="${3:-1}"
[[ "$ref" =~ ^[a-z]{20}$ ]] || { echo "Project Reference invalide"; exit 1; }
key=$(grep -oE "sb_publishable_[A-Za-z0-9_-]+" "$file" | sed -n "${n}p" || true)
[ -n "$key" ] || { echo "Aucune clé publishable dans $file (clé secrète ou service_role : interdites ici)"; exit 1; }
grep -qE "sb_secret_[A-Za-z0-9]" "$file" && { echo "REFUS : $file contient une clé secrète"; exit 1; }
body=$(curl -s --max-time 15 -w '\n%{http_code}' -H "apikey: $key" "https://$ref.supabase.co/auth/v1/settings")
code=$(tail -n1 <<<"$body")
anon=$(sed '$d' <<<"$body" | grep -oE '"anonymous_users":(true|false)' || true)
echo "projet $ref · empreinte de la clé $(printf %s "$key" | shasum -a 256 | cut -c1-12) · HTTP $code · ${anon:-anonymous_users:?}"
[ "$code" = 200 ] && echo "OK : la clé est acceptée par ce projet." || { echo "ÉCHEC : la clé n'est pas acceptée par ce projet."; exit 1; }
