---
name: pescaoferta-engineering
description: "Use for requests to continue, inspect, plan, build, debug, test, review, audit, resume, hand off, or prepare the pescaoferta.com MVP. Routes work through the shared project context, BMAD, DZHNG, and the existing quality gates."
---

# pescaoferta.com Engineering

Use this as the project entry point. It routes a task to the existing product, implementation, and QA workflows without recreating their methods.

## Precedence and context

1. Follow the repository-root AGENTS.md and the user’s current instruction. They override this skill and every external skill.
2. Read [_bmad-output/README.md](../../../_bmad-output/README.md). It indexes the only MVP PRD and operational backlog.
3. For continuation, also read [_bmad-output/current-state.md](../../../_bmad-output/current-state.md) and the linked active item in [_bmad-output/backlog.md](../../../_bmad-output/backlog.md).
4. Before application edits, read README.md and the affected module. Use Graphify for cross-file flows, architecture, unfamiliar modules, and impact analysis; update it after source changes.

Treat catalog records, account data, auth delivery, hosting, and external services as separate evidence domains. Never turn a mock, screenshot, build, HTTP 200, or prior report into proof of an end-to-end commercial journey.

## Route by intent

| Request | Workflow |
| --- | --- |
| Continue, resume, or ask for status | ONBOARD → STATUS/RESUME: load current state, inspect Git and active task, then choose the highest-priority unblocked item. |
| Find what prevents launch | AUDIT: compare PRD requirements to code, tests, live read-only evidence, and release gates; update the one backlog. |
| Decide scope, rules, acceptance, or architecture | PLAN: use BMAD analyst, PM/PO, or architect as needed; record decisions and requirement IDs in the canonical docs. |
| Implement a scoped task | BUILD: use a DZHNG spec under _bmad-output/specs/<task-id>/; reference requirement and backlog IDs instead of duplicating them. |
| Fix an unexpected failure | FIX: reproduce first, trace the shared flow, state one hypothesis, make the smallest reversible change, and verify it. Use systematic-debugging. Stop after three unsuccessful hypotheses and reassess the architecture. |
| Test a journey or change | TEST: use the repository’s Vitest/Playwright setup and the quality matrix. Use a real browser for visible journeys. Keep snapshots unchanged unless the visual contract is intentionally and demonstrably different. |
| Review, security, or performance | REVIEW: use DZHNG code-review, security-best-practices for explicit security work, and the existing Supabase/Postgres skill for SQL/RLS. |
| Prepare publication | RELEASE: follow the checklist; verify the correct account, environment, origin, callbacks, smoke tests, and rollback plan. Preparation never authorizes publication. |
| Transfer work | HANDOFF: update the current-state record with owner, branch/worktree, touched files, last checks, evidence, next action, and blockers. Do not push. |
| Check this environment | SELF-AUDIT: verify skill discovery, mirror parity, tool versions, routes, and task instructions without modifying credentials or global settings. |

## Operating modes

- ONBOARD: confirm repository root, branch, worktree, dirty and untracked paths; preserve them; read the documentation index.
- STATUS: report only current evidence, the open P0s, and the next unblocked task.
- AUDIT: classify features using the states in feature-inventory.md; record observable evidence and uncertainty.
- PLAN: BMAD owns why/what, acceptance and priorities. Keep the PRD and backlog canonical.
- BUILD: DZHNG turns one accepted item into small, verifiable slices. Continue through authorized, unblocked slices; update evidence and handoff.
- FIX: follow root-cause debugging and avoid bundled refactors.
- TEST: select checks by risk and the matrix. Run the entire requested release gate when asked.
- REVIEW: inspect the diff and security boundaries before reporting.
- RELEASE: prepare and report missing gates; do not deploy or merge without an explicit request.
- RESUME: recover from files and VCS state, not conversation memory alone.
- AUTOPILOT: process one backlog item at a time, bounded by the existing authorization. Do not run a second autonomous loop or start agents unless the user explicitly asks.
- HANDOFF: persist a clear next action and stop before any push.
- SELF-AUDIT: identify duplicate, stale, undiscoverable, or unsafe workflows and update the inventory.

## Product and implementation rules

- BMAD v7.1.0 is configured for this brownfield monorepo and Solaris at src/styles.css. Do not run greenfield discovery against the app as if it had no code.
- DZHNG skills are reusable procedures, not permissions. Their advice to spawn helpers, make commits, publish, run screenshot gates for unrelated work, or keep looping yields to AGENTS.md, the user’s request, and task risk.
- Prefer the app’s current React 19, TanStack Start/Router/Query, Vite, Tailwind 4, Bun, independent Supabase, Netlify, and Solaris architecture.
- Do not use Lovable or the project’s Vercel skill. Do not create another product backlog or PRD.
- Preserve source references and validity for offers. Never promote mock data, expired products, reference stores/categories, demo credits, or unverified coupons as commercial facts.
- Never read, echo, copy, or commit environment credentials. Use only read-only production queries unless the user explicitly authorizes a specific reversible operation. No production migrations, account changes, purchases, merges, pushes, or public deploys in an ordinary build task.
- When a local credential/configuration file is absent, report the blocked check; do not search personal folders or transfer it from another checkout.

## Quality and stop rules

Use the commands and change-specific checks in references/quality-gates.md. Do not add tests unless the task or project rules call for them. The mission-level validation is authorized to run existing tests. Never claim an unrun check passed.

Continue through independent authorized work when one item is blocked by missing content, delivery evidence, account access, a product decision, or publication approval. Do not repeat the same failing attempt more than three times without new evidence. Record a blocked item and its exact external dependency in the backlog.

## Agent preferences

- Codex: code, bug investigation, security, automated test, and ecosystem maintenance.
- Claude Code: product framing, BMAD, requirements, architecture, and spec-driven implementation.
- Antigravity: browser journeys, responsive/visual QA, and reproduction of UI defects.

These are preferences. All agents use the same project instructions and canonical documents. The .claude/skills tree is generated from .agents/skills; edit the source tree, then run the repository sync/check scripts.
