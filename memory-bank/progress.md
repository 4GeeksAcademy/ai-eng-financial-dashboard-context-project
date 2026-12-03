# Progress and current status

_Last verified: 2026-12-03, on branch `feature/agent-skills`._

## What works

- Backend: all 9 routes respond; invalid query values return 422 (`verification.md` Phase 1).
- Frontend: dashboard loads KPIs and two monthly charts from `GET /api/metrics`, with loading skeletons and an error banner.
- Checks: backend **15** tests pass; frontend **6** tests pass in UTC and America/Toronto; `npm run lint` clean; `npm run build` succeeds with **no warnings** (main JS 187 kB / 60 kB gzip; Recharts in a lazy 358 kB chunk).
- Accessibility: axe-core (WCAG 2.0/2.1/2.2 A+AA, best-practice) reports 0 violations; both charts are keyboard-reachable with a visible focus ring.

## Fixed during handover (Phase 3)

- **Monthly chart put 1st-of-month movements in the previous month** for users west of UTC (`new Date(iso)` parsed as UTC). `computeMonthlyData` now groups by the `YYYY-MM` prefix; regression test added. Live Toronto chart now matches `/api/metrics/summary`.
- **Comparison test checked nothing** — it used 2025-03 dates outside the rolling data window. It now derives dates from `/api/metrics/facets` and asserts real values.

## Agent skills session (2026-12-03, `feature/agent-skills`)

Quality baseline raised with agent skills. One commit per skill; skill files are vendored and pinned in `.agents/skills/` (see its README).

| Skill | Source | Verified change | Evidence |
|---|---|---|---|
| `accessibility` | addyosmani/web-quality-skills | Error banner `role="alert"` + English copy; sr-only loading status + `aria-busy`; chart titles as `<h2>`; visually hidden data table per chart (text alternative); solid `:focus-visible` ring (base ring was 50% opacity); `prefers-reduced-motion` | axe 0 violations; Tab reaches both charts with a 2px ring, arrow keys move the tooltip; forced API 500 shows the alert |
| `vercel-react-best-practices` | vercel-labs/agent-skills | `bundle-dynamic-imports`: charts lazy-loaded with `React.lazy` + `Suspense`; shared `ChartCardSkeleton` fallback | Main JS 584 → 187 kB (gzip 175 → 60 kB); >500 kB warning gone; CLS 0.010 → 0.008 (headless Chrome, 3 runs) |
| `seo` (ecosystem pick) | addyosmani/web-quality-skills | Descriptive `<title>` (was "frontend"), meta description, `noindex, nofollow`, `robots.txt` blocking `/api/` | Checked in `vite preview` |
| `dashboard-pre-merge-qa` (internal) | `.skills/` | Repo-specific merge gate | Ran on this branch: READY. Caught a planted static chart import that the build did **not** warn about |

**Checked, no change needed:** lucide icons are `aria-hidden` by default; Recharts `accessibilityLayer` already gives keyboard access; contrast on the dark theme: muted text 5.2:1, chart lines ≥ 5:1, badge icons ≥ 6:1.

**Skill rules that don't apply (Vite, not Next.js):** `next/image` (no `<img>` is rendered), `next/font` (no webfont is loaded; Inter falls back to `system-ui`, so there's no font CLS), Next `metadata`, and the `server-*` rules. Also rejected: lucide deep imports (the rule itself warns they lose types; Vite tree-shakes) and SWR (a single fetch on mount).

**Why `seo` from the ecosystem:** topics searched were `seo` and `performance`. `performance`/`core-web-vitals` overlapped with what the Vercel skill had already fixed. The tech lead asked for "proper metadata per page", which the Next.js API can't give a Vite app, and `seo` covers that. `noindex` was chosen because this is an internal dashboard of company financials.

**Discovery note:** the `npx skills` CLI was not allowed to run inside the agent sandbox, so skills were found on skills.sh and read from their GitHub sources. Locally, `npx skills find accessibility|seo|performance` lists the same skills.

**Lesson:** a skill only covers what it can see. Generic skills assume a stack (Next.js) and can't know repo invariants such as the lazy Recharts chunk or `YYYY-MM` date bucketing, which is why the internal QA skill exists.

## Known gaps (verified, not fixed)

| Gap | Evidence | Impact |
|---|---|---|
| Header says "2024 - Full Year" but data is the last 12 months | `App.tsx` `period=` vs `_year_for_month` | Misleading label |
| `src/lib/mock-data.ts` is unused 2024 prototype data | no importer (grep) | Dead code that suggests the wrong year |
| Plain `npm run dev` can't reach the API outside Compose | proxy target `backend:8000` in `vite.config.ts` | Needs `VITE_API_BASE_URL` when not using Compose |
| `/health` not reachable via :5173 | only `/api` proxied | Use :8000/health |
| API types duplicated by hand in backend and frontend | `routes.py` vs `financial-types.ts` | Can drift silently |
| Business-type filter copied in 4 endpoints | `routes.py` | Risk of inconsistent fixes |
| No CI | no `.github/` | Tests only run if someone runs them |
| Python deps unpinned; debugpy + `--reload` always on; CORS `*` with credentials | `requirements.txt`, `backend/Dockerfile`, `main.py` | Fine for a mock, not production-ready |

## Next priorities (derived from the gaps above, not a product roadmap)

1. ~~Confirm `docker compose up --build`~~ — done, verified in Codespaces.
2. Derive the header period from the data and delete `mock-data.ts`.
3. ~~Translate the error banner to English~~ — done with the accessibility skill (2026-12-03).
4. Add a CI workflow running backend pytest and frontend lint/test (both timezones)/build.
5. Move the business-type filter into a shared helper used by all endpoints.

## Change log

| Date | Change |
|---|---|
| 2026-09-29 | Handover: verification trail, engineering findings, `.agents/rules`, two validated fixes, this memory bank |
| 2026-12-03 | Agent skills: accessibility, vercel-react-best-practices, seo applied; internal `dashboard-pre-merge-qa` skill; `.agents/skills/` vendored |
