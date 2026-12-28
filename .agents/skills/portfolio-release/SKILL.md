---
name: portfolio-release
description: Use for Tin Lee portfolio cleanup, Astro build checks, responsive QA, GitHub pushes and Vercel verification. Run publishing steps only when requested.
---

# Clean and release the portfolio

## Scope the change

1. Check git status -sb, git diff, git diff --cached, git remote -v and recent history. Identify existing owner edits. Define success in observable terms. For visual work read portfolio-design.
2. Use ripgrep and git ls-files to trace imports, content paths, dynamically constructed URLs, CSS selectors and tests. Prefer one small change in the existing component. Remove obsolete files only after checking consumers and retaining the approved source.
3. Keep personal handovers, working CAD, scratch renders, credentials and QA output local. Use .qa for screenshots. Never run a blanket clean, reset, force push or stage unrelated work.

## Build and verify

Use the Node and pnpm versions in package.json. Install from the lockfile on a fresh checkout. Run from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm check && pnpm test
git diff --check
```

Build first because tests inspect dist. Both dev and build prepare responsive WebP variants from public/images/projects using Sharp. Keep originals in Git. Leave public/images/optimized and src/generated/images.json ignored. Never edit generated output by hand. After changing asset handling, repeat from a clean checkout or temporary export of the staged tree to catch missing files.

Use pnpm preview and a browser or Playwright. Verify the changed routes, homepage cards, navigation, console errors, media requests and keyboard controls. For shared changes, check every project hero in WebKit and Chromium. Include 1500 × 778, 930 × 787 and phone widths of 390 and 320. Check the top edge, horizontal overflow, title focus after scroll and the reduced-motion state. For animations observe one automatic cycle, pause, leave the viewport and return. Compare sensitive details against originals.

## Publish when requested

- **Do** stage specific paths, review git diff --cached --stat and git diff --cached --check, commit, then verify the destination branch. For this site's production workflow push main to origin. Confirm git ls-remote origin refs/heads/main matches git rev-parse HEAD.
- **Don't** assume a successful push means a live deployment. The Git integration builds main on Vercel. Check https://yat-tin-portfolio-site.vercel.app/ and the changed routes. Verify a new asset, selector, text or deployment commit. Retry while the build is pending. Use the authorised Vercel dashboard or CLI for logs if needed. Avoid duplicate deploys.
- Report the commit, live link, checks and any unresolved differences or deliberately excluded work. A failed check or unavailable deployment stays unverified until confirmed.
