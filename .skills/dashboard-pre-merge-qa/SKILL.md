---
name: dashboard-pre-merge-qa
description: Pre-merge QA gate for the financial dashboard repo. Use before opening or approving a PR, or when asked "is this branch ready to merge?", "run QA", or "check my changes". Runs this repo's real checks and the dashboard-specific invariants (lazy chart chunk, chart text alternatives, timezone-safe dates, theme colors) and returns a READY / BLOCKED report.
---

# Dashboard pre-merge QA

## Objective

Decide whether the current branch can merge into `main`, using only checks
that this repo defines or depends on, and say exactly what blocks it.
Community skills (`accessibility`, `vercel-react-best-practices`, `seo`) are
generic; this skill holds the rules that only make sense in this codebase.

## Inputs

- The branch to check (default: current `HEAD`) and base `main`.
- Changed files: `git diff --name-only main...HEAD`.
- Rules it enforces: `.agents/rules/running-and-verifying.md`,
  `testing.md`, `dates-and-time.md`, `frontend-conventions.md`,
  `repo-hygiene.md`.

## Steps

Run from the repo root. Skip a section only if no file in its scope changed,
and say so in the report.

**1. Frontend suite** (any change under `frontend/`)

```bash
cd frontend
npm run lint
TZ=UTC npm test
TZ=America/Toronto npm test
npm run build 2>&1 | tee /tmp/build.log
grep -c "larger than 500 kB" /tmp/build.log   # must print 0
```

Recharts is split into a lazy chunk (`dashboard-charts.tsx`, loaded with
`React.lazy` in `App.tsx`). Removing the lazy load brings back the >500 kB
warning. But a chart imported statically **next to** the lazy one gives no
warning: the bundler moves Recharts into a shared chunk that loads eagerly
(tested 2026-12-03). So the warning count is necessary but not sufficient.
Check 3a is the authoritative test.

**2. Backend suite** (any change under `backend/`)

```bash
cd backend && python -m pytest
```

**3. Dashboard invariants** (any change under `frontend/src/`)

| # | Invariant | Check | Pass when |
|---|---|---|---|
| 3a | Recharts stays in the lazy chunk | `grep -rlE "from ['\"]recharts['\"]" frontend/src` and `grep -rnE "import .*-chart['\"]" frontend/src` | Recharts hits all end in `-chart.tsx`, and those charts are imported **only** by `dashboard-charts.tsx` |
| 3b | Every chart has a text alternative | `grep -L "<ChartDataTable" frontend/src/components/dashboard/*-chart.tsx` | prints nothing |
| 3c | Every chart loads with the shared skeleton (no layout shift) | `grep -L "<ChartCardSkeleton" frontend/src/components/dashboard/*-chart.tsx` | prints nothing |
| 3d | No `new Date(iso)` month bucketing | `grep -n "new Date(" frontend/src/lib/*.ts` | each hit builds a date from numbers (year, month), never from an API `create_date` string |
| 3e | Theme colors from CSS variables | `grep -rnE "#[0-9a-fA-F]{3,8}\b" frontend/src/components` | prints nothing |
| 3f | Error UI is announced | `grep -n 'role="alert"' frontend/src/App.tsx` | the error banner has it |
| 3g | English user-facing copy | read string literals in `git diff main...HEAD -- frontend/src` | no non-English UI text |

**4. Date logic** (diff touches `computeMonthlyData`, `toYearMonthKey` or
date grouping): the diff adds or keeps a test fixture dated on the **1st of
a month**, and step 1 passed in both timezones.

**5. Hygiene**

- `git diff --name-only main...HEAD | grep -E "(^|/)\.env$|node_modules|dist/"` prints nothing.
- If a "Known gaps" row in `memory-bank/progress.md` was fixed, the same
  branch removes or updates that row.
- Commit subjects are short and imperative. Commits that apply a skill name
  it, e.g. `a11y: apply accessibility skill ...`.

## Output

Reply with exactly this report:

```markdown
## Pre-merge QA — <branch> @ <short sha>
| Check | Result | Evidence |
|---|---|---|
| 1 Frontend suite | PASS/FAIL/SKIP | lint 0 errors; tests N/N (UTC), N/N (Toronto); main chunk X kB, 500 kB warnings: 0 |
| 2 Backend suite | ... | ... |
| 3a–3g | ... | one line each, with file:line for failures |
| 4 Date logic | ... | ... |
| 5 Hygiene | ... | ... |

**Verdict: READY** (or **BLOCKED**: numbered list of what to fix, each with file and suggested fix)
```

## Acceptance criteria

- Every PASS has evidence from a command run in this session. No PASS from
  reading code alone, except 3d and 3g, which are review checks.
- Any FAIL means BLOCKED. A SKIP needs a reason: "no backend files changed".
- Failures name the file (and line where possible) and the rule from
  `.agents/rules/` or this skill that they break.
- The skill reports and suggests. It does not change code unless the user
  asks for fixes after seeing the report.
