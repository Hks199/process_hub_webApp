/** Display labels for the workflow stages exposed by the current Process Hub API.
 * Server-provided stages remain authoritative for permissions and actions. */
export const workflowStages = [
  'ADMIN_REVIEW','LOGIN_DONE','NAME_CHANGE','NAME_CHANGE_IN_PROCESS','NAME_CORRECTION','NAME_CORRECTION_IN_PROCESS','NAME_MODIFICATION_DONE','NAME_CORRECTION_DONE','BANK_LOAN_DONE','DOCUMENT_SUBMITTED_TO_BANK',
  'DISBURSEMENT_SUBMITTED','DISBURSEMENT_REJECTED','DISBURSEMENT_DONE','SEND_TO_VENDOR',
  'MATERIAL_NOT_AVAILABLE','MATERIAL_DISPATCHED','INSTALLATION_HOLD','INSTALLATION_IN_PROCESS',
  'INSTALLATION_DONE','DCR_DONE','NET_METERING_IN_PROCESS','NET_METERING_DONE',
  'GENERATION_METER_SENT_TO_OH','GENERATION_METER_INSTALLED','INSPECTION_DONE',
  'GENERATION_METER_ON','SENT_FOR_SUBSIDY','SUBSIDY_IN_PROCESS','SUBSIDY_DONE',
] as const;
export function stageCounts(cases: readonly {status:string}[], visibleStages: readonly string[] = workflowStages): {status:string;count:number}[] {
  const counts = new Map<string, number>(visibleStages.map(status => [status, 0]));
  for (const item of cases) counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
  return Array.from(counts, ([status, count]) => ({ status, count }));
}
