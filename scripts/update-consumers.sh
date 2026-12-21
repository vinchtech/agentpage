#!/usr/bin/env bash
# Pull the latest agentpage release into every app listed in `.consumers`, check each one, and commit its lockfile.
# Nothing is pushed. An app whose checks fail is put back the way it was.
#
# `.consumers` is gitignored (this repo is public). One line per app, a path relative to this repo:
#     ../some-app                  an app with its own package.json
#     ../some-monorepo:./apps/web  a pnpm workspace; the part after the colon is the `pnpm --filter` target
# Blank lines and lines starting with # are ignored.
#
#   pnpm update-consumers
set -uo pipefail
cd "$(dirname "$0")/.."
ROOT=$PWD
LIST=.consumers

if [ ! -f "$LIST" ]; then
  echo "update-consumers: no $LIST file; create it with one app path per line (see the header of this script)." >&2
  exit 1
fi

SHA=$(git ls-remote origin refs/heads/release | cut -c1-7)
[ -n "$SHA" ] || { echo "update-consumers: origin has no release branch; run pnpm release first." >&2; exit 1; }

results=()
failed=0

while IFS= read -r line || [ -n "$line" ]; do
  line=${line%%#*}
  line=$(echo "$line" | xargs)
  [ -n "$line" ] || continue
  rel=${line%%:*}
  filter=""
  [ "$rel" != "$line" ] && filter=${line#*:}
  dir=$(cd "$ROOT/$rel" 2>/dev/null && pwd) || { results+=("$rel: missing"); failed=1; continue; }
  name=$(basename "$dir")

  if [ -n "$(git -C "$dir" status --porcelain)" ]; then
    results+=("$name: skipped, working tree not clean"); failed=1; continue
  fi

  cd "$dir"
  if [ -f pnpm-lock.yaml ]; then
    pm=pnpm; lock=pnpm-lock.yaml
    F=(); [ -n "$filter" ] && F=(--filter "$filter")
    update=(pnpm "${F[@]}" update agentpage)
    checks=("pnpm ${F[*]} run typecheck --if-present" "pnpm ${F[*]} run test --if-present")
    restore=(pnpm install --frozen-lockfile)
  else
    pm=npm; lock=package-lock.json
    update=(npm update agentpage)
    checks=("npm run typecheck --if-present" "npm test --if-present")
    restore=(npm ci)
  fi

  "${update[@]}" >/dev/null 2>&1
  if git diff --quiet -- "$lock"; then
    results+=("$name: already current"); cd "$ROOT"; continue
  fi

  ok=1
  for c in "${checks[@]}"; do
    if ! bash -c "$c" >"$ROOT/.update-consumers.log" 2>&1; then ok=0; break; fi
  done

  if [ "$ok" = 1 ]; then
    git add -u
    git commit -q -m "build: update agentpage to release $SHA"
    results+=("$name: updated to $SHA, checks passed, committed")
  else
    git checkout -q -- .
    "${restore[@]}" >/dev/null 2>&1
    results+=("$name: FAILED on '$c', put back (output in .update-consumers.log)")
    failed=1
  fi
  cd "$ROOT"
done < "$LIST"

[ "$failed" = 0 ] && rm -f .update-consumers.log
echo
printf '%s\n' "${results[@]}"
exit $failed
