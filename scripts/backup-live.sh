#!/usr/bin/env bash
# Copies the live ochir.mn database to ~/site-backup/daily/ochir (only reads it).
# Uses the functions of the daily backup script; run it in your own terminal, signed in to Railway.
DONE=
trap '[ -n "$DONE" ] || exit 1' EXIT # never report success without a copy
cd "$(dirname "$0")/.." || exit 1
BACKUP_TEST=1 source "$HOME/site-backup/backup.sh"
cd - >/dev/null 2>&1
ID=$(railway status --json 2>/dev/null | jq -r '.id // empty')
[ -n "$ID" ] || { echo "This folder is not linked to Railway. Run: railway link"; exit 1; }
cd "$DIR" && RETRY_WAIT=5 one ochir "$ID" && DONE=1
