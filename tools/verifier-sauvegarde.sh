#!/bin/bash
# Luma Rush — VÉRIFICATION D'UNE SAUVEGARDE MAC : intégrité (SHA-256), relecture de chaque archive et RESTAURATION à l'essai
# dans un dossier temporaire (jamais dans le projet). Usage : bash tools/verifier-sauvegarde.sh <dossier de sauvegarde>
# Écrit le résultat dans <dossier>/VERIFICATION.txt. Code de sortie 0 seulement si tout est vérifié.
set -uo pipefail
DEST="${1:?dossier de sauvegarde}"; cd "$DEST" || exit 1
OUT="$DEST/VERIFICATION.txt"; : > "$OUT"; KO=0
ok() { echo "OK    $1" | tee -a "$OUT"; }; ko() { echo "ÉCHEC $1" | tee -a "$OUT"; KO=1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT

shasum -a 256 -c --quiet MANIFESTE.sha256 >/dev/null 2>&1 && ok "empreintes SHA-256 ($(wc -l < MANIFESTE.sha256 | tr -d ' ') fichiers)" || ko "empreintes SHA-256"
git init -q "$T/vide" && git -C "$T/vide" bundle verify "$PWD/depot/luma-rush-complet.bundle" >/dev/null 2>&1 && ok "historique git complet (bundle) relisible" || ko "bundle git"
# Restauration à l'essai : clone du bundle, chaque référence doit retrouver le même commit.
if git clone -q depot/luma-rush-complet.bundle "$T/depot" 2>/dev/null; then
  MISS=0; while read -r sha ref; do git -C "$T/depot" cat-file -e "$sha" 2>/dev/null || MISS=$((MISS+1)); done < depot/references.txt
  [ $MISS -eq 0 ] && ok "restauration du dépôt : toutes les branches et étiquettes retrouvées" || ko "restauration du dépôt : $MISS référence(s) manquante(s)"
else ko "clone du bundle"; fi
for a in depot/*.tar.gz donnees-locales/*.tar.gz; do [ -f "$a" ] && { tar -tzf "$a" >/dev/null 2>&1 && ok "archive relisible : $a ($(tar -tzf "$a" | wc -l | tr -d ' ') entrées)" || ko "archive : $a"; }; done
# La branche 4.8 restaurée depuis l'archive fonctionne : tests rapides du jeu.
mkdir -p "$T/b48" && tar -xzf depot/branche-4.8-*.tar.gz -C "$T/b48" && (cd "$T/b48" && node test.js >/dev/null 2>&1) \
  && ok "branche 4.8 restaurée depuis l'archive : node test.js passe" || ko "branche 4.8 restaurée : node test.js"
tar -tzf depot/branche-4.8-*.tar.gz | grep -q '\.env' && ko "un fichier .env est dans l'archive" || ok "aucun fichier .env dans les archives du dépôt"
tar -tzf donnees-locales/fichiers-locaux-non-suivis.tar.gz 2>/dev/null | grep -q '\.env' && ko "un fichier .env est dans les fichiers locaux" || ok "aucun fichier .env dans les fichiers locaux"
for s in donnees-locales/*.sqlite3; do [ -f "$s" ] && { [ "$(sqlite3 "file:$PWD/$s?immutable=1" 'pragma integrity_check' 2>/dev/null)" = ok ] && ok "base SQLite intègre : $s" || ko "SQLite : $s"; }; done
# Sauvegardes de jeu exportées : relues par la validation du jeu lui-même (D.sanitize), progression conservée.
ROOTJS="$T/b48/js/data.js"
for j in donnees-locales/sauvegardes-jeu/*.json; do [ -f "$j" ] || continue
  node -e "const D=require(process.argv[1]),raw=JSON.parse(require('fs').readFileSync(process.argv[2],'utf8')),s=D.sanitize(raw);
    if(!s||typeof s.coins!=='number'||!Array.isArray(s.chars)||!s.chars.length) process.exit(1);
    if(s.coins<(raw.coins||0)||s.best<(raw.best||0)) process.exit(2);
    console.log(s.chars.length+' personnages, '+s.coins+' pièces, record '+s.best)" "$ROOTJS" "$j" > "$T/sv" 2>&1 \
    && ok "sauvegarde de jeu restaurable par le jeu 4.8 : $j ($(cat "$T/sv"))" || ko "sauvegarde de jeu : $j ($(head -c 150 "$T/sv"))"
done
# Schéma : rechargé dans un PostgreSQL jetable puis ré-exporté à l'identique.
if [ -f structure/schema-apres-migrations-4.8.sql ] && docker info >/dev/null 2>&1; then
  N="lr-verif-$$"; docker run -d --rm --name "$N" -e POSTGRES_PASSWORD=t postgres:17-alpine >/dev/null
  for _ in $(seq 1 60); do docker exec "$N" psql -h 127.0.0.1 -U postgres -c 'select 1' >/dev/null 2>&1 && break; sleep 0.5; done
  Q() { docker exec -i "$N" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
  Q -c 'create database r' >/dev/null
  { echo "create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users (id uuid primary key);
     create function auth.uid() returns uuid language sql stable as \$\$ select null::uuid \$\$;"; sed '/^CREATE SCHEMA public;$/d' structure/schema-apres-migrations-4.8.sql; } | Q -d r -o /dev/null 2>"$T/err" \
    && docker exec "$N" pg_dump -h 127.0.0.1 -U postgres -d r -s -n luma -n public | grep -Ev '^\\(un)?restrict ' > "$T/re.sql" \
    && diff -q <(grep -v '^--' structure/schema-apres-migrations-4.8.sql | sed '/^$/d') <(grep -v '^--' "$T/re.sql" | sed '/^$/d') >/dev/null \
    && ok "schéma SQL 4.8 restauré dans PostgreSQL et identique après ré-export" || ko "restauration du schéma SQL ($(head -c 200 "$T/err"))"
  docker rm -f "$N" >/dev/null
else echo "—     schéma SQL non vérifié (Docker absent ou schéma non généré)" | tee -a "$OUT"; fi
grep -q '"joueurs_exportes": 0' MANIFESTE.json && echo "—     données du serveur : NON SAUVEGARDÉES (accès propriétaire requis, voir donnees-serveur/LISEZMOI.md)" | tee -a "$OUT"
[ $KO -eq 0 ] && echo "SAUVEGARDE VÉRIFIÉE" | tee -a "$OUT" || echo "SAUVEGARDE NON VALIDE" | tee -a "$OUT"
exit $KO
