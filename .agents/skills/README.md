# Agent skills

Skills loaded into the coding agent for this repo. Community skills are
vendored (copied unchanged) and pinned, so every change in git history can be
traced to the exact instructions that produced it.

| Skill | Source | Pinned commit | Install command | Used for |
|---|---|---|---|---|
| `accessibility` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) | `afa8da9` | `npx skills add addyosmani/web-quality-skills --skill accessibility` | WCAG 2.2 audit of the dashboard |
| `vercel-react-best-practices` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) (`skills/react-best-practices`) | `5a37a63` | `npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices` | Bundle / rendering performance |
| `seo` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) | `afa8da9` | `npx skills add addyosmani/web-quality-skills --skill seo` | Ecosystem pick: page metadata and indexing controls |

Both sources are MIT licensed (`LICENSE-web-quality-skills`; vercel-labs/agent-skills
declares MIT in each SKILL.md).

The internal, project-specific skill lives in [`../../.skills/`](../../.skills/).

## Stack caveat

This frontend is **Vite + React 19**, not Next.js. When a skill rule names a
Next.js API (`next/dynamic`, `next/image`, `next/font`, `metadata`), apply the
plain-React/Vite equivalent or record it as not applicable. Do not add Next.js.
