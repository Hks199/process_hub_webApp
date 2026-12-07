export type UploadKind = 'INSTALLATION_PHOTO' | 'DCR_CERTIFICATE';

export function validUpload(kind: UploadKind, contentType: string, size: number): boolean {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', ...(kind === 'DCR_CERTIFICATE' ? ['application/pdf'] : [])];
  return allowed.includes(contentType) && size > 0 && size <= 10 * 1024 * 1024;
}

/** A lost registration response may have created a server-side reservation. */
export function registrationResultUnknown(status: number | undefined): boolean {
  return status === undefined || status === 408 || status >= 500;
}

export function removalMessage(cleanupPending: boolean, versionRefreshed: boolean): string {
  const cleanup = cleanupPending ? 'Storage cleanup needs administrator attention.' : 'Upload reservation removed.';
  return versionRefreshed ? cleanup : `${cleanup} Close and reopen the case before updating its stage.`;
}
