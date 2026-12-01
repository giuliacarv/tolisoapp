/** Public feedback for account requests; never includes request data or credentials. */
export function accountErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && (error.name === "AbortError" || error.name === "TimeoutError")) {
    return "A solicitação demorou mais que o esperado. Confira sua conexão e tente novamente.";
  }
  if (error instanceof TypeError)
    return "Não foi possível conectar ao serviço de contas. Confira sua conexão e tente novamente.";
  return error instanceof Error ? error.message : fallback;
}
