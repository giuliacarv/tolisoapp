export interface CleanupAction {
  label: string;
  run: () => void | Promise<void>;
}

/** Run every cleanup step and return labels only, never remote error details. */
export async function runCleanupActions(actions: readonly CleanupAction[]): Promise<string[]> {
  const failures: string[] = [];

  for (const action of actions) {
    try {
      await action.run();
    } catch {
      failures.push(action.label);
    }
  }

  return failures;
}
