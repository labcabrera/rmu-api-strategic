#!/usr/bin/env bash
# Releases develop to master with semantic-release (tag and CHANGELOG), pushes, and moves develop to the next
# -SNAPSHOT version. Run it through `make release-create`.
# Environment: REMOTE (origin), MASTER_BRANCH (master), DEVELOP_BRANCH (develop), RELEASE_BUMP (patch|minor|major, to
# force the bump instead of deriving it from the commits).
set -euo pipefail

REMOTE="${REMOTE:-origin}"
MASTER_BRANCH="${MASTER_BRANCH:-master}"
DEVELOP_BRANCH="${DEVELOP_BRANCH:-develop}"

current=$(git branch --show-current)
if [ "$current" != "$DEVELOP_BRANCH" ]; then
  echo "Releases must start from '$DEVELOP_BRANCH' (current: $current)" >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo "Working directory is not clean:" >&2
  git status --short >&2
  exit 1
fi

git fetch --tags "$REMOTE"
git pull --ff-only "$REMOTE" "$DEVELOP_BRANCH"
git checkout "$MASTER_BRANCH" 2>/dev/null || git checkout -b "$MASTER_BRANCH" --track "$REMOTE/$MASTER_BRANCH"
git pull --ff-only "$REMOTE" "$MASTER_BRANCH"
git merge --no-ff --no-edit -m "Merge branch '$DEVELOP_BRANCH' into $MASTER_BRANCH" "$DEVELOP_BRANCH"

if ! { RELEASE_BUMP="${RELEASE_BUMP:-}" pnpm exec semantic-release --no-ci && git describe --exact-match --tags HEAD >/dev/null 2>&1; }; then
  echo "No release was created, restoring $MASTER_BRANCH and returning to $DEVELOP_BRANCH" >&2
  git reset -q --hard "$REMOTE/$MASTER_BRANCH"
  git checkout -q "$DEVELOP_BRANCH"
  exit 1
fi

git checkout "$DEVELOP_BRANCH"
git merge --no-edit "$MASTER_BRANCH"
version=$(node -p "require('./package.json').version")
next="$(pnpm exec semver -i patch "$version")-SNAPSHOT"
pnpm pkg set version="$next"
git commit -q -m "chore: prepare next development version $next" package.json
echo "Released $version, $DEVELOP_BRANCH is now at $next"
git push "$REMOTE" "$DEVELOP_BRANCH"
