export type UploadKind = 'INSTALLATION_PHOTO' | 'DCR_CERTIFICATE';

export function validUpload(kind: UploadKind, contentType: string, size: number): boolean {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', ...(kind === 'DCR_CERTIFICATE' ? ['application/pdf'] : [])];
  return allowed.includes(contentType) && size > 0 && size <= 10 * 1024 * 1024;
}
