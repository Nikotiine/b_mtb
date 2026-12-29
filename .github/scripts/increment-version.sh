#!/usr/bin/env bash
set -euo pipefail

case "$HEAD_REF" in
  feat/*) increment=minor ;;
  fix/*) increment=patch ;;
  *) echo "Unsupported branch: $HEAD_REF" >&2; exit 1 ;;
esac

if [[ ! "$PR_NUMBER" =~ ^[0-9]+$ ]]; then
  echo "Invalid pull request number" >&2
  exit 1
fi

git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"

for attempt in {1..5}; do
  git fetch origin '+refs/heads/main:refs/remotes/origin/main'
  git switch --detach refs/remotes/origin/main

  if [[ -n "$(git log -1 --format=%H --grep="^Version-PR: ${PR_NUMBER}$")" ]]; then
    echo "Version already incremented for PR #${PR_NUMBER}"
    exit 0
  fi

  npm version "$increment" --no-git-tag-version --ignore-scripts
  git add package.json package-lock.json
  git commit -m "chore: increment version for PR #${PR_NUMBER}" -m "Version-PR: ${PR_NUMBER}"

  if [[ "$increment" == "minor" ]]; then
    version=$(node -p "require('./package.json').version")
    tag="v${version}"

    if [[ -n "$(git ls-remote --tags origin "refs/tags/${tag}")" ]]; then
      echo "Tag ${tag} already exists on origin" >&2
      exit 1
    fi

    if git push --atomic origin HEAD:refs/heads/main "HEAD:refs/tags/${tag}"; then
      exit 0
    fi
  else
    if git push origin HEAD:refs/heads/main; then
      exit 0
    fi
  fi
  echo "Push failed (attempt ${attempt}/5); fetching main and retrying" >&2
done

echo "Unable to push the version commit to main" >&2
exit 1
