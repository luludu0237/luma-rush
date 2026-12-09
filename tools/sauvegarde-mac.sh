#!/bin/bash
# Luma Rush — SAUVEGARDE COMPLÈTE SUR LE MAC (locale, aucune opération distante, aucun secret copié).
# Usage : bash tools/sauvegarde-mac.sh   → crée ~/Documents/LumaRush-sauvegardes/<date>_v<version>/ puis la vérifie (tools/verifier-sauvegarde.sh).
# Contenu : tout l'historique git (toutes branches et étiquettes), la branche 4.8 et la version publiée en archives, les fichiers
# locaux non suivis (anciennes versions, sauvegarde de l'app Mac…), la structure SQL complète (migrations, schéma reconstruit,
# fonctions, déclencheurs, RLS, droits) et un manifeste avec les empreintes SHA-256. Les fichiers .env* ne sont jamais copiés.
# Les données du SERVEUR (joueurs, scores, groupes, comptes) ne sont PAS ici : elles exigent l'accès propriétaire au projet
# Supabase (voir donnees-serveur/LISEZMOI.md dans la sauvegarde).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
VER=$(node -e "console.log(require('./js/data.js').VERSION)")
DEST="${DEST:-$HOME/Documents/LumaRush-sauvegardes/$(date +%Y-%m-%d_%H%M)_v$VER}"
[ -e "$DEST" ] && { echo "Existe déjà : $DEST"; exit 1; }
mkdir -p "$DEST"/{depot,structure,donnees-locales,donnees-serveur}
BR=maj-4.6-rooky
echo "Sauvegarde vers $DEST"

# 1. Dépôt : historique complet + archives lisibles sans git.
git bundle create "$DEST/depot/luma-rush-complet.bundle" --all 2>/dev/null
git archive --format=tar.gz -o "$DEST/depot/branche-4.8-$BR.tar.gz" "$BR"
git archive --format=tar.gz -o "$DEST/depot/version-publiee-main.tar.gz" main
git for-each-ref --format='%(objectname) %(refname)' > "$DEST/depot/references.txt"
git status --short > "$DEST/depot/etat-copie-de-travail.txt"

# 2. Fichiers locaux non suivis par git (jamais publiés), sans aucun .env.
tar --exclude='.env*' -czf "$DEST/donnees-locales/fichiers-locaux-non-suivis.tar.gz" \
  $(for f in backup dist icons/icon-1024.png supabase/comptes-de-test.sql; do [ -e "$f" ] && echo "$f"; done)
# Sauvegarde de jeu de l'ancienne app Mac (localStorage SQLite) : copie à part, lisible directement.
if [ -f backup/app-mac-sauvegarde/localstorage-avant-2.8.sqlite3 ]; then
  cp backup/app-mac-sauvegarde/localstorage-avant-2.8.sqlite3 "$DEST/donnees-locales/"
  # Export lisible : une sauvegarde de jeu par fichier JSON (valeurs WebKit en UTF-16).
  python3 - "$DEST/donnees-locales/localstorage-avant-2.8.sqlite3" "$DEST/donnees-locales/sauvegardes-jeu" <<'PY'
import sqlite3, sys, os, json
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
db = sqlite3.connect('file:' + src + '?immutable=1', uri=True)
for key, val in db.execute("select key, value from ItemTable where key like 'luma-rush-%'"):
    txt = val.decode('utf-16-le') if isinstance(val, bytes) else val
    json.loads(txt)  # doit être du JSON valide
    open(os.path.join(out, key + '.json'), 'w', encoding='utf-8').write(txt)
PY
fi

# 3. Structure SQL : migrations + schéma reconstruit dans un PostgreSQL jetable (Docker local, jamais Supabase).
cp -R supabase/migrations supabase/verifications supabase/retour-arriere supabase/production "$DEST/structure/"
cp supabase/README.md "$DEST/structure/README-supabase.md"
if docker info >/dev/null 2>&1; then
  N="lr-sauvegarde-$$"; docker run -d --rm --name "$N" -e POSTGRES_PASSWORD=t postgres:17-alpine >/dev/null
  trap 'docker rm -f "$N" >/dev/null 2>&1' EXIT
  for _ in $(seq 1 60); do docker exec "$N" psql -h 127.0.0.1 -U postgres -c 'select 1' >/dev/null 2>&1 && break; sleep 0.5; done
  M=supabase/migrations; Q() { docker exec -i "$N" psql -h 127.0.0.1 -U postgres -v ON_ERROR_STOP=1 -q "$@"; }
  for db in prod48 prod47; do Q -c "create database $db" >/dev/null; done
  { cat supabase/tests/stub_supabase.sql "$M/20261126000000_classement_prive.sql"; } | Q -d prod47 -o /dev/null
  { sed '/^create role/d' supabase/tests/stub_supabase.sql; cat "$M/20261126000000_classement_prive.sql" "$M/20261201000000_classement_general.sql" \
    "$M/20261201000200_battle_parties_longues.sql" "$M/20261201000100_salles_coop.sql" "$M/20261130000000_signalements.sql"; } | Q -d prod48 -o /dev/null 2>/dev/null
  dump() { docker exec "$N" pg_dump -h 127.0.0.1 -U postgres -d "$1" -s -n luma -n public | grep -Ev '^\\(un)?restrict '; }
  dump prod47 > "$DEST/structure/schema-production-actuelle-attendu.sql"
  dump prod48 > "$DEST/structure/schema-apres-migrations-4.8.sql"
  Q -d prod48 -A -F' | ' > "$DEST/structure/catalogue-4.8.txt" <<'SQL'
\echo == Tables et colonnes (schéma luma)
select c.table_name, c.column_name, c.data_type, c.is_nullable, coalesce(c.column_default, '') from information_schema.columns c where c.table_schema = 'luma' order by 1, c.ordinal_position;
\echo == Contraintes (clés, références, vérifications)
select conrelid::regclass, conname, pg_get_constraintdef(oid) from pg_constraint where connamespace = 'luma'::regnamespace order by 1, 2;
\echo == Index
select tablename, indexname, indexdef from pg_indexes where schemaname = 'luma' order by 1, 2;
\echo == Fonctions (SECURITY DEFINER, search_path)
select n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')', p.prosecdef, coalesce(array_to_string(p.proconfig, ','), '') from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('luma', 'public') order by 1;
\echo == Déclencheurs
select tgrelid::regclass, tgname, pg_get_triggerdef(oid) from pg_trigger where not tgisinternal order by 1, 2;
\echo == RLS (activé ?) et politiques
select relname, relrowsecurity from pg_class where relnamespace = 'luma'::regnamespace and relkind = 'r' order by 1;
select schemaname, tablename, policyname from pg_policies where schemaname = 'luma';
\echo == Droits d’exécution des fonctions du jeu
select p.proname, has_function_privilege('anon', p.oid, 'execute') as anon, has_function_privilege('authenticated', p.oid, 'execute') as authenticated from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'lr\_%' order by 1;
\echo == Dépendances externes
select 'auth.users (Supabase Auth)', 'auth.uid() (jeton du joueur)', 'gen_random_uuid()', 'pg_net + vault (facultatifs, notifications Telegram)';
SQL
  docker rm -f "$N" >/dev/null; trap - EXIT
else
  echo "Docker absent : schéma reconstruit non généré (les migrations sont copiées)." | tee "$DEST/structure/SANS-DOCKER.txt"
fi

# 4. Données du serveur : bloquées sans accès propriétaire ; on n'invente rien.
cat > "$DEST/donnees-serveur/LISEZMOI.md" <<'EOF'
# Données du serveur Supabase — NON SAUVEGARDÉES ICI
Le projet du jeu (`whnqusvoeplokkhnrihn`, d'après js/config.js) n'est pas accessible avec le compte connecté au moment de la
sauvegarde : aucune donnée serveur n'a pu être lue. Rien n'a été inventé ni estimé.
Ce qui manque : tables luma.players, groups, members, scores, tickets, bad_codes (+ world_opt, coop_*, reports, owners si
les migrations 4.8 ont été appliquées) et les comptes Supabase Auth (auth.users, auth.identities, auth.sessions, auth.refresh_tokens).
Pour la compléter (par le propriétaire) : voir MIGRATION-SUPABASE.md du dépôt (export CLI `supabase db dump`, ou
structure/verifications/export-luma.sql dans SQL Editor), puis ranger les fichiers ici et relancer tools/verifier-sauvegarde.sh.
Les SAUVEGARDES DE PARTIE des joueurs ne sont pas sur le serveur : elles vivent dans le navigateur de chaque appareil
(clé localStorage « luma-rush-v2 », copies « -backup » et « -avant-<version> ») ; le jeu permet de les copier (code de sauvegarde).
EOF

# 5. Manifeste : comptes et empreintes SHA-256.
COMMITS=$(git rev-list --all --count); BRANCHES=$(git for-each-ref refs/heads | wc -l | tr -d ' '); TAGS=$(git tag | wc -l | tr -d ' ')
APPKEYS=0; [ -f "$DEST/donnees-locales/localstorage-avant-2.8.sqlite3" ] && APPKEYS=$(sqlite3 "file:$DEST/donnees-locales/localstorage-avant-2.8.sqlite3?immutable=1" "select count(*) from ItemTable" 2>/dev/null || echo "?")
TABLES=0; [ -f "$DEST/structure/schema-apres-migrations-4.8.sql" ] && TABLES=$(grep -c '^CREATE TABLE luma\.' "$DEST/structure/schema-apres-migrations-4.8.sql" || true)
FUNCS=0; [ -f "$DEST/structure/schema-apres-migrations-4.8.sql" ] && FUNCS=$(grep -c '^CREATE FUNCTION' "$DEST/structure/schema-apres-migrations-4.8.sql" || true)
cat > "$DEST/MANIFESTE.json" <<EOF
{
  "jeu": "Luma Rush", "version": "$VER", "branche": "$BR", "commit": "$(git rev-parse "$BR")",
  "version_publiee_main": "$(git rev-parse main)", "date": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "depot": { "commits": $COMMITS, "branches": $BRANCHES, "etiquettes": $TAGS,
             "fichiers_branche_4_8": $(git ls-tree -r "$BR" --name-only | wc -l | tr -d ' '), "fichiers_main": $(git ls-tree -r main --name-only | wc -l | tr -d "[:space:]") },
  "structure_sql": { "migrations": $(ls supabase/migrations/*.sql | wc -l | tr -d ' '), "tables_luma_apres_4_8": $TABLES, "fonctions_apres_4_8": $FUNCS },
  "donnees_locales": { "app_mac_localstorage_cles": "$APPKEYS", "sauvegardes_jeu_exportees": $(ls "$DEST/donnees-locales/sauvegardes-jeu" 2>/dev/null | wc -l | tr -d "[:space:]") },
  "donnees_serveur": { "joueurs_exportes": 0, "comptes_auth_exportes": 0, "etat": "BLOQUÉ : accès propriétaire au projet Supabase requis" },
  "secrets_copies": false
}
EOF
(cd "$DEST" && find . -type f ! -name 'MANIFESTE.sha256' -print0 | sort -z | xargs -0 shasum -a 256 > MANIFESTE.sha256)
echo "Sauvegarde écrite : $DEST"
bash "$ROOT/tools/verifier-sauvegarde.sh" "$DEST"
