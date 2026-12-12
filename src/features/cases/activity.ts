import { roleLabel } from '../../utils/format';
export type ActivityRecord = { kind: string; actor?: { name?: string; role?: string } | string | null; actorName?: string; actorRole?: string; before?: unknown; after?: unknown };
export type ActivityField = { label: string; value: string };
const objectId = /^[a-fA-F0-9]{24}$/;
function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}
function displayLabel(value: string): string {
  const spaced = value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim();
  return spaced ? spaced[0].toUpperCase() + spaced.slice(1) : 'Value';
}
function safeText(value: unknown): string | null {
  if (value === null) return 'Not provided';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : null;
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!text) return 'Not provided';
  if (objectId.test(text)) return null;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(text)) {
    const date = new Date(text); if (!Number.isNaN(date.getTime())) return date.toLocaleString();
  }
  return /^[A-Z0-9]+(?:_[A-Z0-9]+)+$/.test(text) ? text.replace(/_/g, ' ') : text;
}
export function activityActor(entry: ActivityRecord): string {
  const actor = record(entry.actor);
  const liveName = typeof entry.actor === 'string' ? entry.actor : actor?.name;
  const name = (entry.actorName?.trim() ? safeText(entry.actorName) : null) || (typeof liveName === 'string' && liveName.trim() ? safeText(liveName) : null) || 'Unknown user';
  const role = (entry.actorRole?.trim() ? safeText(entry.actorRole) : null) || (typeof actor?.role === 'string' && actor.role.trim() ? safeText(actor.role) : null);
  return role ? `${name} (${roleLabel(role)})` : name;
}
export function activityFields(value: unknown): ActivityField[] {
  const fields: ActivityField[] = [];
  function walk(item: unknown, path: string, depth: number): void {
    if (depth > 5 || fields.length >= 100) return;
    if (Array.isArray(item)) { item.forEach((child, index) => walk(child, path ? `${path} ${index+1}` : `Item ${index+1}`, depth+1)); return; }
    const obj = record(item);
    if (obj) {
      for (const [key, child] of Object.entries(obj)) {
        if (/(?:^_?id$|Id$|_id$)/.test(key)) continue;
        const title = key === 'userName' ? 'Team member' : displayLabel(key);
        walk(child, path ? `${path} ? ${title}` : title, depth+1);
      }
      return;
    }
    const text = safeText(item); if (text !== null) fields.push({ label: path || 'Value', value: text });
  }
  walk(value, '', 0); return fields;
}
export function assignmentFields(entry: ActivityRecord): ActivityField[] | null {
  if (entry.kind !== 'ASSIGNMENT') return null;
  const before = record(entry.before), after = record(entry.after);
  const role = roleLabel(safeText(after?.role) || safeText(before?.role) || 'team member');
  const name = (value: Record<string, unknown> | null) => (typeof value?.userName === 'string' && value.userName.trim() ? safeText(value.userName) : null) || (value?.userId ? 'Unknown user' : 'Unassigned');
  return [{ label: `Previous ${role}`, value: name(before) }, { label: `Assigned ${role}`, value: name(after) }];
}
