---
name: grill-me
description: A relentless interview to sharpen a plan or design before building it. Use when the user types /grill-me or /grill, or asks to be grilled or interviewed about a plan, feature, page, campaign or design for pescapromo.com.
disable-model-invocation: true
---

# Grill me

Interview the user relentlessly about every aspect of the plan until you
both reach a shared understanding. The goal is a plan with no open decisions
left, not a pleasant conversation.

## How to run it

1. **Find the plan.** Use what the user just described. If nothing is in
   front of you, use the current task or the latest work in this session. Say
   in one line what you are grilling.
2. **Map the decision tree.** List, for yourself, the decisions the plan
   depends on: audience and ICP, goal and success metric, scope, copy and
   brand voice, layout and responsiveness, data and states (loading, error,
   empty), security and privacy, tests, rollout. Order them so that each one
   only depends on decisions already settled.
3. **Ask one question at a time.** Walk down the tree branch by branch. For
   each question:
   - say why it matters in one sentence;
   - give your recommended answer and the main alternative;
   - wait for the reply before asking the next one.
4. **Explore before asking.** If the codebase, `docs/brand`,
   `docs/copywriting`, `AGENTS.md` or `_bmad-output/` can answer a question,
   read them and state what you found instead of asking.
5. **Push back.** When an answer is vague, contradicts an earlier one or
   breaks a project rule (security, editorial policy, real data only), say so
   and ask again. Do not accept "tanto faz" on decisions that change what gets
   built.
6. **Close.** When no open decision remains, or the user says stop, write a
   short summary: the decisions taken, the ones deliberately left open, and
   the next concrete step. Do not start building unless the user asks.

## Rules

- Speak the user's language (Portuguese for this project).
- Never invent prices, availability or other product data while discussing
  options.
- Respect the editorial governance in `AGENTS.md` when a question touches
  public copy: propose, do not rewrite approved copy on your own.
