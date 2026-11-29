#!/usr/bin/env sh
# Publish html-site/ to GitHub Pages (gh-pages branch -> atharvax.me).
# Usage, from Git Bash in this folder:  sh deploy-site.sh
set -e
root=$(cd "$(dirname "$0")" && pwd)
tmp="$root/.deploy-tmp"
cd "$root"
git worktree prune
rm -rf "$tmp"
git fetch -q origin gh-pages
git worktree add -q --detach "$tmp" origin/gh-pages
cd "$tmp"
git rm -rq --ignore-unmatch .
cp -r "$root/html-site/." .
git add -A
if git commit -qm "Deploy site $(date '+%Y-%m-%d %H:%M')"; then
  git push origin HEAD:gh-pages
  echo "Deployed. atharvax.me updates in a minute or two."
else
  echo "Nothing changed since the last deploy."
fi
cd "$root"
git worktree remove --force "$tmp" 2>/dev/null || { rm -rf "$tmp"; git worktree prune; }
