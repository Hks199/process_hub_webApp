/** Display labels for the workflow stages exposed by the current Process Hub API.
 * Server-provided stages remain authoritative for permissions and actions. */
export const workflowStages = [
  'ADMIN_REVIEW','QUOTATION_SENT','CUSTOMER_VERIFICATION_DONE','LOGIN_DONE','BANK_LOAN_DONE_WITH_NAME_CORRECTION','CORRECTION_DOCUMENT_REQUIRED','CORRECTION_DOCUMENT_PROVIDED','NAME_CHANGE','NAME_DOCUMENT_SUBMITTED_TO_DISCOM','NAME_DOCUMENT_REQUIRED','NAME_DOCUMENT_PROVIDED','NAME_CHANGE_IN_PROCESS','NAME_CORRECTION','NAME_CORRECTION_IN_PROCESS','NAME_MODIFICATION_DONE','NAME_CORRECTION_DONE','BANK_LOAN_DONE','DOCUMENT_SUBMITTED_TO_BANK','PHS_DONE','LOAN_SANCTION_DONE',
  'DISBURSEMENT_SUBMITTED','DISBURSEMENT_REJECTED','DISBURSEMENT_DONE','SEND_TO_VENDOR',
  'MATERIAL_DISPATCHED','MATERIAL_UNLOADED','INSTALLATION_HOLD','INSTALLATION_IN_PROCESS',
  'INSTALLATION_DONE','DCR_DONE','FILE_SUBMITTED_TO_DISCOM_FOR_GENERATION_METER','INSPECTION_DONE','GENERATION_METER_ISSUED','GENERATION_METER_INSTALLATION_DONE','NET_METERING_IN_PROCESS','NET_METERING_DONE',
  'GENERATION_METER_SENT_TO_OH','GENERATION_METER_INSTALLED',
  'GENERATION_METER_ON',
] as const;
export function stageCounts(cases: readonly {status:string}[], visibleStages: readonly string[] = workflowStages): {status:string;count:number}[] {
  const counts = new Map<string, number>(visibleStages.map(status => [status, 0]));
  for (const item of cases) counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
  return Array.from(counts, ([status, count]) => ({ status, count }));
}
