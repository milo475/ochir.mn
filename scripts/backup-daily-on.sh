#!/usr/bin/env bash
# Adds ochir.mn to the daily backup (~/site-backup/backup.sh). Run once, in your own terminal. Safe to run again.
# It keeps a copy of the old script, checks the new one before using it, then makes one backup of every site as a test.
set -u
S=$HOME/site-backup/backup.sh
[ -f "$S" ] || { echo "Not found: $S"; exit 1; }
if grep -q '^one ochir ' "$S"; then
  echo "ochir.mn is already in the daily backup."
else
  ID=$(cd "$HOME/ochir.mn" && railway status --json 2>/dev/null | jq -r '.id // empty')
  [[ "$ID" =~ ^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$ ]] || { echo "Could not read the Railway project of ochir.mn. Nothing was changed."; exit 1; }
  NEW=$(mktemp "$S.XXXXXX") || exit 1
  sed -e "/^one law-firm .*& c=\$!\$/a one ochir $ID \& d=\$!" \
      -e "/^wait \$c || bad=/a wait \$d || bad=\"\$bad ochir.mn\"" \
      -e '2s/kino, ochir-delivery and law-firm/kino, ochir-delivery, law-firm and ochir.mn/' "$S" >"$NEW"
  if [ "$(grep -c '^one ochir .*& d=\$!$' "$NEW")" = 1 ] && [ "$(grep -c '^wait \$d || bad=' "$NEW")" = 1 ] && bash -n "$NEW"; then
    cp -p "$S" "$S.old" && chmod --reference="$S" "$NEW" && mv "$NEW" "$S" && echo "ochir.mn was added to the daily backup."
  else
    rm -f "$NEW"; echo "The script looks different from what was expected. Nothing was changed."; exit 1
  fi
fi
[ -n "${NO_RUN:-}" ] && exit 0
echo "Making one backup now, up to a few minutes..."
systemctl --user start site-backup.service; R=$?
journalctl --user -u site-backup.service -n 8 --no-pager -o cat
exit $R
