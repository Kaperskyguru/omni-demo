#!/bin/sh
# Rehearsal helper (LOCAL dev database only): give a demo user's brand test channels, so you can send a video
# in Sandbox mode without signing in to real accounts. Posts in Sandbox are never sent to a platform.
#   scripts/seed-test-channels.sh <brand_id>     (the brand id is on /demo)
set -e
BRAND="$1"
[ -n "$BRAND" ] || { echo "usage: $0 <brand_id>"; exit 1; }
DB="${DATABASE_URL:-postgresql://kap:@localhost:5432/profaily}"
case "$DB" in *localhost*|*127.0.0.1*) ;; *) echo "Refusing: not a local database."; exit 1;; esac
psql "$DB" -v ON_ERROR_STOP=1 -c "
insert into channels (id, \"socialSetId\", platform, \"platformAccountId\", handle, \"displayName\", status, position, metadata, scopes, \"updatedAt\")
select gen_random_uuid(), '$BRAND', p, 'demo-' || p, h, d, 'active', row_number() over () - 1, '{}'::jsonb, '{}', now()
from (values ('tiktok'::\"Platform\", '@omni.studio', 'Omni Studio'), ('instagram', '@omni.studio', 'Omni Studio'), ('youtube', 'Omni Studio', 'Omni Studio'), ('facebook', 'Omni Studio', 'Omni Studio')) v(p, h, d)
on conflict do nothing;"
echo "Test channels added to $BRAND."
