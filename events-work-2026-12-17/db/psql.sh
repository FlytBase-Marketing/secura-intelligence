#!/usr/bin/env bash
# psql against the events database (secura-events-work). Usage: db/psql.sh -f file.sql | -c "select 1"
set -euo pipefail
set -a; . "$(dirname "$0")/.env.events-db"; set +a
PGPASSWORD="$EVENTS_DB_PASSWORD" exec psql "host=aws-1-ap-south-1.pooler.supabase.com port=5432 dbname=postgres user=postgres.$EVENTS_DB_REF sslmode=require" -v ON_ERROR_STOP=1 "$@"
