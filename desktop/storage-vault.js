'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MAGIC = Buffer.from('VK01');
const CHUNK = 1024 * 1024;
const MAX_BYTES = 80 * 1024 * 1024;
const ITERATIONS = 210000;
const MIN_CHARS = 8;

const IMAGE = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.avif']);
const AUDIO = new Set(['.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg']);
const VIDEO = new Set(['.mp4', '.m4v', '.webm', '.mov', '.mkv', '.avi', '.ogv', '.wmv', '.flv', '.mpg', '.mpeg']);
const ALLOWED = new Set([...IMAGE, ...AUDIO, ...VIDEO]);

let root = '';
let sessionKey = null;
let sessionPass = '';
let queue = Promise.resolve();

function run(job) {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
}

function vaultRoot(userData) {
  root = path.join(userData, 'vault');
  fs.mkdirSync(root, { recursive: true, mode: 0o700 });
  fs.mkdirSync(path.join(root, 'b'), { recursive: true, mode: 0o700 });
  return root;
}

function lockPath() {
  return path.join(root, 'password.lock');
}

function keyPath() {
  return path.join(root, 'key');
}

function deviceKeyPath() {
  return path.join(root, 'key.device');
}

function inboxDir() {
  return path.join(root, 'in');
}

function inboxIndexPath() {
  return path.join(root, 'inbox');
}

function inboxKeyPath() {
  return path.join(root, 'inbox.key');
}

function indexPath() {
  return path.join(root, 'index');
}

function playDir() {
  return path.join(root, 'play');
}

function seal(key, plain) {
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);
  const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([nonce, enc, tag]);
}

function unseal(key, sealed) {
  if (!Buffer.isBuffer(sealed) || sealed.length < 28) throw new Error('corrupt');
  const nonce = sealed.subarray(0, 12);
  const tag = sealed.subarray(sealed.length - 16);
  const enc = sealed.subarray(12, sealed.length - 16);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(enc), decipher.final()]);
}

function derive(password, salt) {
  return crypto.pbkdf2Sync(Buffer.from(String(password), 'utf8'), salt, ITERATIONS, 32, 'sha256');
}

function shredFile(file) {
  try {
    const st = fs.statSync(file);
    const fd = fs.openSync(file, 'r+');
    let left = st.size;
    let pos = 0;
    const buf = Buffer.alloc(Math.min(left || 1, CHUNK));
    while (left > 0) {
      const n = Math.min(left, buf.length);
      crypto.randomFillSync(buf, 0, n);
      fs.writeSync(fd, buf, 0, n, pos);
      pos += n;
      left -= n;
    }
    fs.closeSync(fd);
  } catch (_) {}
  try { fs.unlinkSync(file); } catch (_) {}
}

function shredTree(dir) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return; }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) shredTree(full);
    else shredFile(full);
  }
  try { fs.rmdirSync(dir); } catch (_) {}
}

function loadLock() {
  try {
    const row = JSON.parse(fs.readFileSync(lockPath(), 'utf8'));
    if (!row || typeof row.salt !== 'string' || typeof row.hash !== 'string') return null;
    if (row.salt.length !== 32 || row.hash.length !== 64) return null;
    return row;
  } catch (_) {
    return null;
  }
}

function saveLock(salt, hash) {
  fs.writeFileSync(lockPath(), JSON.stringify({ salt, hash }, null, 2), { mode: 0o600 });
}

function wrapKey(contentKey, password) {
  const salt = crypto.randomBytes(16);
  const wrap = derive(password, salt);
  const sealed = seal(wrap, contentKey);
  return Buffer.concat([MAGIC, salt, sealed]);
}

function unwrapKey(raw, password) {
  if (!Buffer.isBuffer(raw) || raw.length < 4 + 16 + 28) return null;
  if (!raw.subarray(0, 4).equals(MAGIC)) return null;
  const salt = raw.subarray(4, 20);
  const sealed = raw.subarray(20);
  try {
    const key = unseal(derive(password, salt), sealed);
    return key.length === 32 ? key : null;
  } catch (_) {
    return null;
  }
}

function writeContentKey(key, password) {
  fs.writeFileSync(keyPath(), wrapKey(key, password), { mode: 0o600 });
  writeDeviceKey(key);
}

function writeSecret(file, key) {
  if (!key || key.length !== 32) return;
  try {
    const { safeStorage } = require('electron');
    if (safeStorage.isEncryptionAvailable()) {
      fs.writeFileSync(file, safeStorage.encryptString(key.toString('hex')), { mode: 0o600 });
      return;
    }
  } catch (_) {}
  fs.writeFileSync(file, key, { mode: 0o600 });
}

function readSecret(file) {
  let raw;
  try { raw = fs.readFileSync(file); } catch (_) { return null; }
  try {
    const { safeStorage } = require('electron');
    if (safeStorage.isEncryptionAvailable()) {
      const hex = safeStorage.decryptString(raw);
      const key = Buffer.from(String(hex || ''), 'hex');
      if (key.length === 32) return key;
    }
  } catch (_) {}
  if (Buffer.isBuffer(raw) && raw.length === 32) return raw;
  return null;
}

function writeDeviceKey(key) {
  writeSecret(deviceKeyPath(), key);
}

function loadDeviceKey() {
  return readSecret(deviceKeyPath());
}

function loadInboxKey() {
  const existing = readSecret(inboxKeyPath());
  if (existing) return existing;
  const key = crypto.randomBytes(32);
  writeSecret(inboxKeyPath(), key);
  return key;
}

function loadContentKey(password) {
  let raw;
  try { raw = fs.readFileSync(keyPath()); } catch (_) { return null; }
  return unwrapKey(raw, password);
}

function ensureContentKey(password) {
  let key = loadContentKey(password);
  if (key) return key;
  key = crypto.randomBytes(32);
  writeContentKey(key, password);
  return key;
}

function loadIndex(key) {
  let body;
  try { body = fs.readFileSync(indexPath()); } catch (_) { return { items: [] }; }
  const plain = unseal(key, body);
  const idx = JSON.parse(plain.toString('utf8'));
  if (!idx || !Array.isArray(idx.items)) return { items: [] };
  return idx;
}

function storeIndex(key, idx) {
  fs.writeFileSync(indexPath(), seal(key, Buffer.from(JSON.stringify(idx), 'utf8')), { mode: 0o600 });
}

function needUnlock() {
  if (!sessionKey) throw new Error('Unlock Storage first.');
  return sessionKey;
}

function vaultWriteKey() {
  if (sessionKey) return sessionKey;
  return loadDeviceKey();
}

function playExt(name, mime) {
  const fromName = path.extname(String(name || '')).toLowerCase();
  if (ALLOWED.has(fromName)) return fromName;
  const type = String(mime || '').toLowerCase();
  if (type === 'image/jpeg') return '.jpg';
  if (type === 'image/png') return '.png';
  if (type === 'image/gif') return '.gif';
  if (type === 'image/webp') return '.webp';
  if (type === 'image/bmp') return '.bmp';
  if (type === 'image/avif') return '.avif';
  if (type === 'video/mp4') return '.mp4';
  if (type === 'video/webm') return '.webm';
  if (type === 'video/quicktime') return '.mov';
  if (type === 'audio/mpeg') return '.mp3';
  if (type === 'audio/wav' || type === 'audio/x-wav') return '.wav';
  if (type === 'audio/ogg') return '.ogg';
  return '.bin';
}

function mediaKind(ext) {
  if (IMAGE.has(ext)) return 'image';
  if (AUDIO.has(ext)) return 'audio';
  return 'video';
}

function mimeFor(ext) {
  const map = {
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
    '.webp': 'image/webp', '.bmp': 'image/bmp', '.avif': 'image/avif',
    '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
    '.mkv': 'video/x-matroska', '.avi': 'video/x-msvideo', '.ogv': 'video/ogg',
    '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac',
    '.flac': 'audio/flac', '.ogg': 'audio/ogg',
  };
  return map[ext] || 'application/octet-stream';
}

function cleanTitle(name) {
  const base = path.basename(String(name || '')).replace(/\.[^.]+$/, '');
  const title = base.replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!title) return '';
  return title.length > 80 ? title.slice(0, 80) : title;
}

function genericName(name) {
  const base = path.basename(String(name || '')).replace(/\.[^.]+$/, '').trim().toLowerCase();
  return !base || /^(image|images|img|photo|picture|pic|video|media|audio|file|download|untitled|profile-picture|banner)(\s*[-_.]?\d+)*$/.test(base);
}

function randomId() {
  return crypto.randomBytes(16).toString('hex');
}

function encryptBuffer(key, bytes, dest) {
  const out = fs.openSync(dest, 'w', 0o600);
  let offset = 0;
  try {
    while (offset < bytes.length) {
      const end = Math.min(bytes.length, offset + CHUNK);
      const sealed = seal(key, bytes.subarray(offset, end));
      const head = Buffer.alloc(4);
      head.writeUInt32LE(sealed.length, 0);
      fs.writeSync(out, head);
      fs.writeSync(out, sealed);
      offset = end;
    }
  } finally {
    fs.closeSync(out);
  }
  return bytes.length;
}

function encryptFile(key, src, dest) {
  const inFd = fs.openSync(src, 'r');
  const out = fs.openSync(dest, 'w', 0o600);
  const buf = Buffer.alloc(CHUNK);
  let total = 0;
  try {
    for (;;) {
      const n = fs.readSync(inFd, buf, 0, buf.length, null);
      if (!n) break;
      const sealed = seal(key, buf.subarray(0, n));
      const head = Buffer.alloc(4);
      head.writeUInt32LE(sealed.length, 0);
      fs.writeSync(out, head);
      fs.writeSync(out, sealed);
      total += n;
    }
  } finally {
    fs.closeSync(inFd);
    fs.closeSync(out);
  }
  return total;
}

function decryptToBuffer(key, src) {
  const data = fs.readFileSync(src);
  const chunks = [];
  let offset = 0;
  let total = 0;
  while (offset + 4 <= data.length) {
    const size = data.readUInt32LE(offset);
    offset += 4;
    if (size < 28 || offset + size > data.length) throw new Error('corrupt');
    const plain = unseal(key, data.subarray(offset, offset + size));
    chunks.push(plain);
    total += plain.length;
    offset += size;
    if (total > MAX_BYTES) throw new Error('That file is too large for Storage.');
  }
  return Buffer.concat(chunks, total);
}

function publicItem(item) {
  return {
    id: item.id,
    title: item.title || '',
    ext: item.ext,
    bytes: item.bytes,
    added: item.added,
    kind: mediaKind(item.ext),
    size: formatBytes(item.bytes),
    line: formatBytes(item.bytes),
  };
}

function formatBytes(n) {
  const size = Number(n) || 0;
  if (size < 1024) return size + ' B';
  if (size < 1024 * 1024) return (size / 1024).toFixed(1).replace(/\.0$/, '') + ' KB';
  if (size < 1024 * 1024 * 1024) return (size / (1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' MB';
  return (size / (1024 * 1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' GB';
}

function addItem(key, title, ext, size, destId) {
  const idx = loadIndex(key);
  const item = {
    id: destId,
    title: genericName(title) ? '' : cleanTitle(title),
    ext,
    bytes: size,
    added: Math.floor(Date.now() / 1000),
  };
  idx.items.push(item);
  storeIndex(key, idx);
  return publicItem(item);
}

function loadInbox() {
  const key = loadInboxKey();
  try {
    const plain = unseal(key, fs.readFileSync(inboxIndexPath()));
    const idx = JSON.parse(plain.toString('utf8'));
    if (idx && Array.isArray(idx.items)) return { key, idx };
  } catch (_) {}
  return { key, idx: { items: [] } };
}

function storeInbox(key, idx) {
  fs.writeFileSync(inboxIndexPath(), seal(key, Buffer.from(JSON.stringify(idx), 'utf8')), { mode: 0o600 });
}

function saveIntoInbox(name, ext, data, fromPath) {
  fs.mkdirSync(inboxDir(), { recursive: true, mode: 0o700 });
  const { key, idx } = loadInbox();
  const id = randomId();
  const dest = path.join(inboxDir(), id);
  try {
    const size = fromPath ? encryptFile(key, data, dest) : encryptBuffer(key, data, dest);
    const item = {
      id,
      title: genericName(name) ? '' : cleanTitle(name),
      ext,
      bytes: size,
      added: Math.floor(Date.now() / 1000),
    };
    idx.items.push(item);
    storeInbox(key, idx);
    return publicItem(item);
  } catch (err) {
    shredFile(dest);
    throw err;
  }
}

function drainInbox(vaultKey) {
  if (!vaultKey) return;
  if (!fs.existsSync(inboxIndexPath()) && !fs.existsSync(inboxDir())) return;
  let inbox;
  try { inbox = loadInbox(); } catch (_) { return; }
  const pending = inbox.idx.items || [];
  const vaultIdx = loadIndex(vaultKey);
  for (const item of pending) {
    const src = path.join(inboxDir(), item.id);
    const dest = path.join(root, 'b', item.id);
    try {
      const bytes = decryptToBuffer(inbox.key, src);
      encryptBuffer(vaultKey, bytes, dest);
      vaultIdx.items.push(item);
    } catch (_) {
      shredFile(dest);
    }
    shredFile(src);
  }
  storeIndex(vaultKey, vaultIdx);
  shredFile(inboxIndexPath());
  shredFile(inboxKeyPath());
  shredTree(inboxDir());
}

function clearSession() {
  sessionKey = null;
  sessionPass = '';
  shredTree(playDir());
}

function status(userData) {
  vaultRoot(userData);
  const lock = loadLock();
  return {
    ok: true,
    hasPassword: !!lock,
    locked: !sessionKey,
    ready: !!sessionKey,
  };
}

function create(userData, password) {
  vaultRoot(userData);
  if (loadLock()) throw new Error('Storage already has a password.');
  const pass = String(password || '');
  if ([...pass].length < MIN_CHARS) throw new Error('Use at least 8 characters.');
  const salt = crypto.randomBytes(16);
  const hash = derive(pass, salt);
  saveLock(salt.toString('hex'), hash.toString('hex'));
  const key = crypto.randomBytes(32);
  writeContentKey(key, pass);
  try { storeIndex(key, { items: [] }); } catch (_) {}
  sessionPass = pass;
  sessionKey = key;
  try { drainInbox(sessionKey); } catch (_) {}
  return status(userData);
}

function unlock(userData, password) {
  vaultRoot(userData);
  const lock = loadLock();
  if (!lock) throw new Error('Create a Storage password first.');
  const pass = String(password || '');
  const salt = Buffer.from(lock.salt, 'hex');
  const want = Buffer.from(lock.hash, 'hex');
  const got = derive(pass, salt);
  if (!crypto.timingSafeEqual(want, got)) throw new Error('That password is wrong.');
  sessionPass = pass;
  sessionKey = ensureContentKey(pass);
  writeDeviceKey(sessionKey);
  try { drainInbox(sessionKey); } catch (_) {}
  return status(userData);
}

function lockVault() {
  const hasPassword = root ? !!loadLock() : false;
  clearSession();
  return { ok: true, hasPassword, locked: true, ready: false };
}

function listItems() {
  const key = needUnlock();
  const items = loadIndex(key).items.slice().reverse().map(publicItem);
  return { ok: true, items };
}

function saveBytes(name, mime, bytes) {
  const data = Buffer.from(bytes || []);
  if (!data.length) throw new Error('That file is empty.');
  if (data.length > MAX_BYTES) throw new Error('That file is too large for Storage.');
  const ext = playExt(name, mime);
  const key = vaultWriteKey();
  if (!key) return { ok: true, item: saveIntoInbox(name, ext, data, false) };
  const id = randomId();
  const dest = path.join(root, 'b', id);
  try {
    encryptBuffer(key, data, dest);
    return { ok: true, item: addItem(key, name, ext, data.length, id) };
  } catch (err) {
    shredFile(dest);
    throw err;
  }
}

function savePath(filePath) {
  const src = String(filePath || '');
  let st;
  try { st = fs.statSync(src); } catch (_) { throw new Error('Could not read that file.'); }
  if (!st.isFile() || !st.size) throw new Error('That file is empty.');
  if (st.size > MAX_BYTES) throw new Error('That file is too large for Storage.');
  const ext = playExt(src, '');
  const key = vaultWriteKey();
  if (!key) return { ok: true, item: saveIntoInbox(path.basename(src), ext, src, true) };
  const id = randomId();
  const dest = path.join(root, 'b', id);
  try {
    const size = encryptFile(key, src, dest);
    return { ok: true, item: addItem(key, path.basename(src), ext, size, id) };
  } catch (err) {
    shredFile(dest);
    throw err;
  }
}

function readItem(id) {
  const key = needUnlock();
  const item = loadIndex(key).items.find((row) => row.id === id);
  if (!item) throw new Error('That file is not in Storage.');
  const bytes = decryptToBuffer(key, path.join(root, 'b', id));
  return {
    ok: true,
    id: item.id,
    title: item.title,
    ext: item.ext,
    kind: mediaKind(item.ext),
    mime: mimeFor(item.ext),
    bytes,
  };
}

function renameItem(id, title) {
  const key = needUnlock();
  const idx = loadIndex(key);
  const item = idx.items.find((row) => row.id === String(id || ''));
  if (!item) throw new Error('That file is not in Storage.');
  const next = cleanTitle(title);
  item.title = genericName(next) ? '' : next;
  storeIndex(key, idx);
  return { ok: true, item: publicItem(item) };
}

function removeItem(id) {
  const key = needUnlock();
  const idx = loadIndex(key);
  const next = idx.items.filter((row) => row.id !== id);
  if (next.length === idx.items.length) throw new Error('That file is not in Storage.');
  shredFile(path.join(root, 'b', id));
  idx.items = next;
  if (!idx.items.length) {
    shredFile(indexPath());
    const fresh = crypto.randomBytes(32);
    writeContentKey(fresh, sessionPass);
    sessionKey = fresh;
    storeIndex(fresh, { items: [] });
    return { ok: true };
  }
  storeIndex(key, idx);
  return { ok: true };
}

function fail(err) {
  return { ok: false, error: err && err.message ? err.message : 'Storage failed.' };
}

module.exports = {
  MAX_BYTES,
  status: (userData) => run(() => status(userData)).catch(fail),
  create: (userData, password) => run(() => create(userData, password)).catch(fail),
  unlock: (userData, password) => run(() => unlock(userData, password)).catch(fail),
  lock: () => run(() => lockVault()).catch(fail),
  list: () => run(() => listItems()).catch(fail),
  saveBytes: (userData, name, mime, bytes) => run(() => { vaultRoot(userData); return saveBytes(name, mime, bytes); }).catch(fail),
  savePath: (userData, filePath) => run(() => { vaultRoot(userData); return savePath(filePath); }).catch(fail),
  read: (id) => run(() => readItem(id)).catch(fail),
  rename: (id, title) => run(() => renameItem(id, title)).catch(fail),
  remove: (id) => run(() => removeItem(id)).catch(fail),
  stop: () => run(() => { shredTree(playDir()); return { ok: true }; }).catch(fail),
  clearSession,
};
