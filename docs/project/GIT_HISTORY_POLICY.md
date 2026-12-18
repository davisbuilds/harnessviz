# Git History and Branch Hygiene

Last updated: November 19, 2026

## Intended settings

GitHub repository `davisbuilds/harnessviz`, **Merge + rebase** profile:

- `allow_merge_commit`: `true`
- `allow_rebase_merge`: `true`
- `allow_squash_merge`: `false`
- `delete_branch_on_merge`: `true`

Verify the live values before relying on them:

```bash
gh api repos/davisbuilds/harnessviz --jq '{allow_merge_commit, allow_rebase_merge, allow_squash_merge, delete_branch_on_merge, visibility}'
```

## Merge strategy

- **Default: merge commit**, preserving the PR boundary in `main`.
- **Rebase merge** when the PR's commits are clean and linear history is clearer.
- PR commits land in `main`, so keep messages tidy and remove WIP or fixup chains before review.

## CI gates

`.github/workflows/ci.yml` runs `pnpm check` and a full-history gitleaks scan on pull requests and pushes to `main`. `zizmor.yml` audits workflow changes. `pnpm verify:evidence` needs local checkouts and is a local gate only; run it on any PR that changes `data/`.

## Deployment

None yet. When the site is deployed on Vercel, record here whether a merge to `main` deploys production and what must pass first.

## Ongoing hygiene

1. Branch from `main` with a focused prefix such as `feat/`, `fix/`, `docs/`, or `data/`.
2. Keep each PR to one coherent intent.
3. Prune merged local branches periodically:

```bash
git fetch --prune
git branch --merged main | grep -v ' main$' | xargs -n 1 git branch -d
```
