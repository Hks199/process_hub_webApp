export type CaseActions = { caseId: string; status: string; version: number; availableTransitions: string[]; currentDepartments: string[]; responsibleRoles: string[] };

/** Only show transitions present in both current backend responses. */
export function matchingActions(caseId: string, status: string, version: number | undefined, caseTransitions: string[], actions: CaseActions): CaseActions | null {
  if (actions.caseId !== caseId || actions.status !== status || actions.version !== version) return null;
  const allowed = new Set(caseTransitions);
  return { ...actions, availableTransitions: actions.availableTransitions.filter(transition => allowed.has(transition)) };
}
