#!/bin/bash
# Luma Rush — EXPORT DE L'ANCIENNE BASE, LECTURE SEULE (toute la session est forcée en lecture seule).
# Usage (par le propriétaire) : ANCIENNE_DB_URL='postgresql://…' bash 01-exporter-ancienne.sh <dossier de sortie>
#   L'adresse se copie depuis Supabase → Connect → « Session pooler » ; le mot de passe est tapé par toi, jamais enregistré ici.
# Sortie : schema.sql, donnees-luma.sql, auth.sql (SENSIBLE : jetons de session, droits 600), comptes.txt, SHA256SUMS.
set -euo pipefail
. "$(dirname "$0")/pg.sh"
garde ancienne ANCIENNE_DB_URL
OUT="${1:?dossier de sortie}"; mkdir -p "$OUT"; umask 077
export PGOPTIONS='-c default_transaction_read_only=on'
echo "Export (lecture seule) depuis $(ident ANCIENNE_DB_URL) vers $OUT"
pgd ANCIENNE_DB_URL --schema-only -n luma -n public --no-owner --no-privileges > "$OUT/schema.sql"
# Données du jeu (tous les schémas luma), en INSERT avec noms de colonnes : relisibles et indépendantes de l'ordre des colonnes.
pgd ANCIENNE_DB_URL --data-only -n luma --column-inserts --no-owner > "$OUT/donnees-luma.sql"
# Comptes Auth : utilisateurs (UUID conservés), identités, sessions et jetons de rafraîchissement (continuité des joueurs invités).
# Les mots de passe ne sont jamais en clair dans Supabase (empreintes bcrypt) ; les joueurs du jeu sont des invités sans mot de passe.
pgd ANCIENNE_DB_URL --data-only --column-inserts --no-owner -t auth.users -t auth.identities -t auth.sessions -t auth.refresh_tokens > "$OUT/auth.sql"
chmod 600 "$OUT/auth.sql"
pgq ANCIENNE_DB_URL -X -A -F' | ' -t -f - < "$(dirname "$0")/03-comparer.sql" > "$OUT/comptes.txt"
(cd "$OUT" && shasum -a 256 schema.sql donnees-luma.sql auth.sql comptes.txt > SHA256SUMS)
echo "Export terminé. Comptes :"; cat "$OUT/comptes.txt" | sed -E 's/ · [0-9a-f]{32}//'
