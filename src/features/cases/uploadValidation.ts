export type UploadKind = 'INSTALLATION_PHOTO' | 'DCR_CERTIFICATE' | 'VENDOR_INVOICE' | 'METER_PAYMENT_RECEIPT' | 'LOGIN_CERTIFICATE' | 'NAME_CHANGE_PROOF' | 'NAME_REQUESTED_DOCUMENT' | 'DISBURSEMENT_PROOF' | 'PANEL_SERIAL_PROOF' | 'INVERTER_SERIAL_PROOF' | 'UNLOADED_MATERIAL_PHOTO' | 'UNLOADED_SITE_PHOTO' | 'UNLOADING_VIDEO';

/** Some file pickers omit a MIME type; the server still checks the file signature. */
export function uploadContentType(contentType:string, name:string):string {
  const type=contentType.trim().toLowerCase();
  if(type && type!=='application/octet-stream') return type;
  const extension=name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  return ({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf',mp4:'video/mp4',mov:'video/quicktime'} as Record<string,string>)[extension||'']||type;
}


export function validUpload(kind: UploadKind, contentType: string, size: number): boolean {
  const allowed = kind === 'UNLOADING_VIDEO' ? ['video/mp4','video/quicktime'] : ['image/jpeg', 'image/png', 'image/webp', ...(!['INSTALLATION_PHOTO','UNLOADED_MATERIAL_PHOTO','UNLOADED_SITE_PHOTO'].includes(kind) ? ['application/pdf'] : [])];
  return allowed.includes(contentType) && size > 0 && size <= (kind === 'UNLOADING_VIDEO' ? 50 : 10) * 1024 * 1024;
}

/** A lost registration response may have created a server-side reservation. */
export function registrationResultUnknown(status: number | undefined): boolean {
  return status === undefined || status === 408 || status >= 500;
}

export function removalMessage(cleanupPending: boolean, versionRefreshed: boolean): string {
  const cleanup = cleanupPending ? 'Storage cleanup needs administrator attention.' : 'Upload reservation removed.';
  return versionRefreshed ? cleanup : `${cleanup} Close and reopen the case before updating its stage.`;
}

export function uploadForStage(kind:string, stage:string):boolean {
  return stage === 'MATERIAL_UNLOADED' ? ['UNLOADED_MATERIAL_PHOTO','UNLOADED_SITE_PHOTO','UNLOADING_VIDEO'].includes(kind) : stage === 'MATERIAL_DISPATCHED' ? ['PANEL_SERIAL_PROOF','INVERTER_SERIAL_PROOF'].includes(kind) : stage === 'DISBURSEMENT_SUBMITTED' ? kind === 'DISBURSEMENT_PROOF' : stage === 'NAME_MODIFICATION_DONE' ? kind === 'NAME_CHANGE_PROOF' : ['NAME_DOCUMENT_PROVIDED','CORRECTION_DOCUMENT_PROVIDED'].includes(stage) ? kind === 'NAME_REQUESTED_DOCUMENT' : stage === 'LOGIN_DONE' ? kind === 'LOGIN_CERTIFICATE' : stage === 'INSTALLATION_DONE' ? kind === 'INSTALLATION_PHOTO' : stage === 'DCR_DONE' && ['DCR_CERTIFICATE','VENDOR_INVOICE','METER_PAYMENT_RECEIPT'].includes(kind);
}
