import { look, myAccent } from './look.svelte.js';

const LOOK_ART = ['./sky.jpg', './planet.jpg', './planets.jpg', './cat.jpg', './moon.jpg'];
let lookQueued = false;

export function preloadLook() {
  if (lookQueued || typeof Image === 'undefined') return;
  lookQueued = true;
  for (const src of LOOK_ART) {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  }
}

export function serverFace(server) {
  const iconUrl = server?.iconUrl || '';
  const icon = String(server?.icon || '');
  const image = iconUrl || (/^(https?:|data:|blob:)/.test(icon) ? icon : '');
  const mark = image ? '' : (Array.from(icon || server?.name || 'S')[0] || 'S').toUpperCase();
  const color = look.ignoreServerAccent ? myAccent() : (server?.color || '#7c6af7');
  return { image, mark, color };
}

function countOf(server, keys) {
  for (const key of keys) {
    const raw = server?.[key];
    if (raw == null || raw === '') continue;
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return -1;
}

function countLine(n, one, many) {
  if (!Number.isFinite(n) || n < 0) return '';
  return n.toLocaleString() + ' ' + (n === 1 ? one : many);
}

export function memberCountOf(server) {
  return countOf(server, ['memberCount', 'members']);
}

export function onlineCountOf(server) {
  return countOf(server, ['onlineCount', 'online']);
}

export function memberLine(server) {
  return countLine(memberCountOf(server), 'Member', 'Members');
}

export function onlineLine(server) {
  const n = onlineCountOf(server);
  return countLine(n < 0 ? 0 : n, 'Online', 'Online');
}

export function serverAbout(server) {
  return String(server?.about || server?.tagline || '').replace(/\s+/g, ' ').trim();
}

export function clipBlurb(text, max = 42) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const at = cut.lastIndexOf(' ');
  const body = (at > 16 ? cut.slice(0, at) : cut).replace(/[,.;:!?]+$/, '');
  return body + '…';
}

export function serverBlurb(server) {
  return serverAbout(server);
}

const PIN_KEY = 'nebula-pinned-servers';
const FAV_KEY = 'nebula-favorite-servers';
const ORDER_KEY = 'nebula-server-order';

function readIds(key) {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return null;
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return [];
  }
}

function writeIds(key, ids, max = 80) {
  localStorage.setItem(key, JSON.stringify([...new Set(ids.map(String))].slice(0, max)));
}

export function pinnedServerIds() {
  return readIds(PIN_KEY);
}

export function favoriteServerIds() {
  return readIds(FAV_KEY) || [];
}

export function isFavoriteServer(id) {
  return favoriteServerIds().includes(String(id));
}

export function toggleFavoriteServer(id) {
  if (!id) return favoriteServerIds();
  const cur = favoriteServerIds();
  const next = cur.includes(String(id)) ? cur.filter((row) => row !== String(id)) : [String(id), ...cur];
  writeIds(FAV_KEY, next);
  return next;
}

export function togglePinnedServer(id) {
  if (!id) return pinnedServerIds() || [];
  const cur = pinnedServerIds() || [];
  const next = cur.includes(String(id)) ? cur.filter((row) => row !== String(id)) : [String(id), ...cur];
  writeIds(PIN_KEY, next);
  return next;
}

export function isPinnedServer(id, pins = pinnedServerIds()) {
  if (!id) return false;
  if (!pins) return false;
  return pins.includes(String(id));
}

export function recentServerIds() {
  try {
    const list = JSON.parse(localStorage.getItem('nebula-recent-servers') || '[]');
    return Array.isArray(list) ? list.map(String) : [];
  } catch {
    return [];
  }
}

export function rememberServer(id) {
  if (!id) return;
  const next = [String(id), ...recentServerIds().filter((row) => row !== String(id))].slice(0, 8);
  localStorage.setItem('nebula-recent-servers', JSON.stringify(next));
}

export function serverOrderIds() {
  return readIds(ORDER_KEY) || [];
}

export function orderedServers(servers) {
  const rows = Array.isArray(servers) ? servers.slice() : [];
  const order = serverOrderIds();
  if (!order.length) return rows;
  const have = new Map(rows.map((row) => [String(row.id), row]));
  const out = [];
  for (const id of order) {
    const row = have.get(String(id));
    if (!row) continue;
    out.push(row);
    have.delete(String(id));
  }
  for (const row of rows) {
    if (have.has(String(row.id))) out.push(row);
  }
  return out;
}

export function reorderServers(fromId, toId, shown, all) {
  const from = String(fromId || '');
  const to = String(toId || '');
  if (!from || !to || from === to) return serverOrderIds();
  const ids = [];
  const seen = new Set();
  for (const row of [...(shown || []), ...(all || [])]) {
    const id = String(row && row.id || '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
  }
  const i = ids.indexOf(from);
  let j = ids.indexOf(to);
  if (i < 0 || j < 0) return ids;
  ids.splice(i, 1);
  j = ids.indexOf(to);
  ids.splice(j, 0, from);
  writeIds(ORDER_KEY, ids);
  return ids;
}
