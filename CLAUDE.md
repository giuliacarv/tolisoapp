# Claude Code project adapter

Follow the repository-root [AGENTS.md](AGENTS.md) as the shared project policy. It is the source of truth for architecture, security, Git, and product constraints.

For the current MVP requirements, backlog, evidence, and next action, start at [_bmad-output/README.md](_bmad-output/README.md). Project skills live in .claude/skills; their canonical source is .agents/skills. Do not edit the generated mirror. Run bun run sync:agent-skills after changing a skill and bun run check:agent-skills before handoff.
