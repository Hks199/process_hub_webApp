export type TransitionAttempt = { caseId: string; body: string; key: string; uncertain: boolean };

export function prepareTransition(caseId: string, body: string, previous: TransitionAttempt | null, makeKey: () => string): TransitionAttempt {
  if (previous) {
    if (previous.caseId !== caseId || previous.body !== body) throw new Error('Resolve the previous uncertain status update before starting a different one.');
    return previous;
  }
  return { caseId, body, key: makeKey(), uncertain: false };
}

/** A response to a retry cannot establish that the earlier attempt failed. */
export function classifyTransitionFailure(status: number | undefined, wasUncertain: boolean): 'conflict' | 'uncertain-conflict' | 'rejected' | 'uncertain' {
  if (status === 409) return wasUncertain ? 'uncertain-conflict' : 'conflict';
  if (!wasUncertain && status !== undefined && status >= 400 && status < 500 && status !== 408) return 'rejected';
  return 'uncertain';
}
