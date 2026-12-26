#!/usr/bin/env bash
# Publish the built package to the `release` branch so apps can install it from GitHub
# (`github:vinchtech/agentpage#release`) without building on install.
#
# The branch holds only the installable files (dist, skills, standard, package.json without scripts, README, LICENSE).
# Each release is a new commit on top of the last one, so commits that lockfiles point at stay reachable.
#
#   pnpm release              typecheck, test, build, commit to `release`, push
#   pnpm release --no-push    do everything except the push
set -euo pipefail
cd "$(dirname "$0")/.."

BRANCH=release
PUSH=1
[ "${1:-}" = "--no-push" ] && PUSH=0

if [ -n "$(git status --porcelain)" ]; then
  echo "release: the working tree is not clean; commit first so the release matches a commit." >&2
  exit 1
fi
SRC=$(git rev-parse --short HEAD)

pnpm typecheck
pnpm test
pnpm build

SRC_DIR=$PWD
WT=$(mktemp -d)
trap 'git -C "$SRC_DIR" worktree remove --force "$WT" >/dev/null 2>&1 || true' EXIT

git fetch -q origin "$BRANCH" 2>/dev/null || true
if git rev-parse -q --verify "origin/$BRANCH" >/dev/null; then
  git worktree add -q --detach "$WT" "origin/$BRANCH"
elif git rev-parse -q --verify "refs/heads/$BRANCH" >/dev/null; then
  git worktree add -q --detach "$WT" "$BRANCH"
else
  git worktree add -q --detach "$WT" HEAD
  git -C "$WT" checkout -q --orphan "$BRANCH"
fi

# Replace the branch contents with exactly the installable files.
find "$WT" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist skills standard LICENSE README.md "$WT"/
node -e '
  const fs = require("node:fs");
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  delete pkg.scripts;
  delete pkg.devDependencies;
  fs.writeFileSync(process.argv[1] + "/package.json", JSON.stringify(pkg, null, 2) + "\n");
' "$WT"

cd "$WT"
git add -A -f
if git diff --cached --quiet; then
  echo "release: nothing changed since the last release."
  exit 0
fi
git commit -q -m "release: built from $SRC"
NEW=$(git rev-parse --short HEAD)

if [ "$PUSH" = 1 ]; then
  git push -q origin "HEAD:refs/heads/$BRANCH"
  echo "release: pushed $NEW to origin/$BRANCH (built from $SRC)."
else
  git update-ref "refs/heads/$BRANCH" HEAD
  echo "release: committed $NEW to local branch $BRANCH (built from $SRC), not pushed."
fi
