/** Copy the browser's live FileList before the input is cleared. */
export function snapshotSelectedFiles(files: ArrayLike<File> | null): File[] {
  return files ? Array.from(files) : [];
}

/** Upload sequentially: the installer session is updated after each file. */
export async function uploadSequentially(files: File[], send: (file: File) => Promise<void>, progress: (index: number, total: number, file: File) => void): Promise<void> {
  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    progress(index + 1, files.length, file);
    try { await send(file); }
    catch (error) {
      const reason = error instanceof Error ? error.message : 'Upload failed.';
      throw new Error(`${index} of ${files.length} uploaded. Could not upload ${file.name}: ${reason} Select this file and any remaining files to retry.`);
    }
  }
}
