#!/usr/bin/env bash
# Local backup of the nscale-motion repo. Run by launchd (see build/com.nscale.motion.backup.plist) or by hand.
#
#   ./build/backup.sh            # writes two files into ~/Backups/nscale-motion/ and prunes old ones
#
# What it keeps, per run:
#   nscale-motion-<date>.bundle   every branch and tag of the git history (restore: git clone <bundle> nscale-motion)
#   nscale-motion-<date>.tgz      the working tree as it is right now, including uncommitted edits and the
#                                 gitignored signing certificate (build/cert). Excludes .git, dist and Auto-Save.
# Keeps the newest KEEP of each. Set DEST to an external drive or iCloud folder to back up somewhere else, e.g.
#   DEST="$HOME/Library/Mobile Documents/com~apple~CloudDocs/Backups/nscale-motion" ./build/backup.sh

set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${DEST:-$HOME/Backups/nscale-motion}"
KEEP="${KEEP:-14}"
LOG="$HOME/Library/Logs/nscale-motion-backup.log"
STAMP="$(date +%Y%m%d-%H%M)"

mkdir -p "$DEST" "$(dirname "$LOG")"
exec >>"$LOG" 2>&1
echo "== $(date '+%Y-%m-%d %H:%M:%S') backup of $REPO -> $DEST"

cd "$REPO"
git bundle create "$DEST/nscale-motion-$STAMP.bundle" --all
tar -czf "$DEST/nscale-motion-$STAMP.tgz" \
  --exclude='.git' --exclude='dist' --exclude='assets/Auto-Save' --exclude='*.aep_AME' --exclude='.DS_Store' \
  -C "$(dirname "$REPO")" "$(basename "$REPO")"

# the Notion token is outside the repo; keep a copy of it too
TOKEN="$HOME/Library/Application Support/Nscale Motion/notion.json"
[[ -f "$TOKEN" ]] && cp "$TOKEN" "$DEST/notion.json"

# prune: keep the newest KEEP of each kind
for ext in bundle tgz; do
  ls -1t "$DEST"/nscale-motion-*."$ext" 2>/dev/null | tail -n +$((KEEP + 1)) | while read -r old; do rm -f "$old"; done
done

echo "   wrote nscale-motion-$STAMP.bundle ($(du -h "$DEST/nscale-motion-$STAMP.bundle" | cut -f1)) and .tgz ($(du -h "$DEST/nscale-motion-$STAMP.tgz" | cut -f1)); $(ls -1 "$DEST"/*.bundle | wc -l | tr -d ' ') bundles kept"
# uncommitted work is a reminder, not an error
if [[ -n "$(git status --porcelain)" ]]; then echo "   note: uncommitted changes in the repo (they are in the .tgz, not in the bundle)"; fi
if [[ -n "$(git log --oneline '@{u}..HEAD' 2>/dev/null)" ]]; then echo "   note: commits not pushed to GitHub yet"; fi
