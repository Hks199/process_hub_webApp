export type TransitionAttempt = { caseId: string; body: string; key: string; uncertain: boolean };

export function prepareTransition(caseId: string, body: string, previous: TransitionAttempt | null, makeKey: () => string): TransitionAttempt {
  if (previous) {
    if (previous.caseId !== caseId || previous.body !== body) throw new Error('Resolve the previous uncertain status update before starting a different one.');
    return previous;
  }
  return { caseId, body, key: makeKey(), uncertain: false };
}
