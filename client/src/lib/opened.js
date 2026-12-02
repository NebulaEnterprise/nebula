import { getApiBase } from './api.js';
import { openFile } from './seal.js';
import { openPackedFile } from './vault.js';

const openedFiles = new Map();
const pending = new Map();

export function openedFile(url) {
  return url ? openedFiles.get(url) || null : null;
}

function sniffMime(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image/gif';
  if (b.length >= 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b.length >= 12 && b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) {
    const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
    return brand.startsWith('qt') ? 'video/quicktime' : 'video/mp4';
  }
  if (b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return 'video/webm';
  return '';
}

function extFor(mime) {
  if (mime === 'image/png') return '.png';
  if (mime === 'image/jpeg') return '.jpg';
  if (mime === 'image/gif') return '.gif';
  if (mime === 'image/webp') return '.webp';
  if (mime === 'video/mp4') return '.mp4';
  if (mime === 'video/webm') return '.webm';
  if (mime === 'video/quicktime') return '.mov';
  return '';
}

function packedRow(file, opened, type) {
  const voice = !!file?.voice || file?.kind === 'audio' || /voice[- ]message/i.test(opened.name || '');
  let mime = type || opened.type || '';
  if (voice && !/^audio\//i.test(mime)) mime = /mp4|m4a/i.test(mime + opened.name) ? 'audio/mp4' : 'audio/webm';
  if (!voice && (!mime || mime === 'application/octet-stream')) mime = sniffMime(opened.bytes) || mime;
  const blob = new Blob([opened.bytes], { type: mime || 'application/octet-stream' });
  const named = opened.name && opened.name !== 'file' ? opened.name : '';
  const name = named || ((mime.startsWith('image/') || mime.startsWith('video/')) ? (mime.startsWith('video/') ? 'video' : 'image') + extFor(mime) : '');
  return { src: URL.createObjectURL(blob), name, mime };
}

async function unlock(file, keys, userId) {
  const url = file?.url || '';
  const full = /^https?:/i.test(url) ? url : getApiBase() + url;
  const headers = { 'ngrok-skip-browser-warning': 'true', 'bypass-tunnel-reminder': 'true' };
  const res = await fetch(full, { headers });
  if (!res.ok) throw new Error('locked');
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (file?.enc) {
    let opened = null;
    for (const key of keys || []) {
      try {
        opened = await openPackedFile(key, bytes);
        break;
      } catch (_) {}
    }
    if (opened) return packedRow(file, opened, opened.type || '');
    const plain = sniffMime(bytes);
    if (!plain) throw new Error('locked');
    return packedRow(file, { name: '', type: plain, bytes }, plain);
  }
  const opened = await openFile(file?.lock, bytes, userId);
  const mime = String(opened.meta?.mime || '') || sniffMime(opened.bytes);
  const blob = new Blob([opened.bytes], { type: mime || 'application/octet-stream' });
  const rawName = String(opened.meta?.name || '');
  const name = rawName && rawName !== 'file' && rawName !== 'Encrypted file' ? rawName : '';
  return { src: URL.createObjectURL(blob), name, mime };
}

export function openAttachment(file, keys, userId) {
  const url = file?.url || '';
  if (!url || String(url).startsWith('blob:')) return Promise.resolve(null);
  const hit = openedFiles.get(url);
  if (hit) return Promise.resolve(hit);
  if (pending.has(url)) return pending.get(url);
  const job = unlock(file, keys, userId).then((row) => {
    pending.delete(url);
    if (row) openedFiles.set(url, row);
    return row || null;
  }).catch((err) => {
    pending.delete(url);
    throw err;
  });
  pending.set(url, job);
  return job;
}

export function primeRoomFiles(list, keys, userId) {
  const files = [];
  for (const msg of list || []) {
    for (const file of msg?.files || []) {
      if (!file?.url || String(file.url).startsWith('blob:')) continue;
      if (!file.enc && !file.lock) continue;
      if (openedFiles.has(file.url) || pending.has(file.url)) continue;
      files.push(file);
    }
  }
  if (!files.length) return;
  let cursor = 0;
  const worker = async () => {
    while (cursor < files.length) {
      const file = files[cursor];
      cursor += 1;
      try { await openAttachment(file, keys, userId); } catch (_) {}
    }
  };
  worker();
  worker();
}
