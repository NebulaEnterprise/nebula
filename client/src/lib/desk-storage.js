export function desktopStorage() {
  const desk = typeof window !== 'undefined' ? window.nebulaDesktop : null;
  if (!desk || typeof desk.storageStatus !== 'function') return null;
  return desk;
}

export async function blobFromSrc(src) {
  const res = await fetch(src);
  const blob = await res.blob();
  if (!blob || !blob.size) throw new Error('Could not read that file.');
  return blob;
}

export async function saveBlobToStorage(blob, name) {
  const desk = desktopStorage();
  if (!desk) throw new Error('Update the Nebula desktop app to use Storage.');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (!bytes.length) throw new Error('That file is empty.');
  const saved = await desk.storageSave({
    name: name || 'media',
    mime: blob.type || '',
    bytes,
  });
  if (!saved || !saved.ok) throw new Error((saved && saved.error) || 'Could not save into Storage.');
  return saved;
}
