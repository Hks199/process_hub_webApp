type ScopedActivity = { kind: string; fromStatus?: string; toStatus?: string; actorRole?: string; actor?: { role?: string } | string | null; before?: unknown; after?: unknown };

/** This is a display filter; authorization and audit records remain on the server. */
export function roleActivity<T extends ScopedActivity>(history: readonly T[], role: string, stages: readonly string[] = []): T[] {
  if (role === 'MD' || role === 'PC') return [...history];
  const relatedRoles = role === 'OH' || role === 'AOH' ? new Set(['OH', 'AOH']) : role === 'BH' || role === 'ABDH' || role === 'DISCOM' ? new Set(['BH', 'ABDH', 'DISCOM']) : new Set([role]);
  const relevantStages = new Set(stages);
  let currentStage: string | undefined;
  return history.filter(entry => {
    const stageAtActivity = entry.fromStatus || currentStage;
    if (entry.toStatus) currentStage = entry.toStatus;
    if ((stageAtActivity && relevantStages.has(stageAtActivity)) || (entry.fromStatus && relevantStages.has(entry.fromStatus)) || (entry.toStatus && relevantStages.has(entry.toStatus))) return true;
    const actorRole = entry.actorRole || (typeof entry.actor === 'object' && entry.actor ? entry.actor.role : undefined);
    if (actorRole && relatedRoles.has(actorRole)) return true;
    if (entry.kind !== 'ASSIGNMENT') return false;
    return [entry.before, entry.after].some(value => !!value && typeof value === 'object' && 'role' in value && typeof value.role === 'string' && relatedRoles.has(value.role));
  });
}
