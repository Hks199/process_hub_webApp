export type CaseActions = { caseId: string; status: string; version: number; availableTransitions: string[]; currentDepartments: string[]; responsibleRoles: string[] };

export function matchingActions(caseId: string, status: string, version: number | undefined, actions: CaseActions): CaseActions | null {
  return actions.caseId === caseId && actions.status === status && actions.version === version ? actions : null;
}
