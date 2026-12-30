import { onGateway } from './gateway.js';
import { getApiBase } from './api.js';

const TUNNEL = {
  'ngrok-skip-browser-warning': 'true',
  'bypass-tunnel-reminder': 'true',
};

let reloading = false;

function apiBase() {
  return getApiBase().replace(/\/$/, '');
}

function stampFrom(value) {
  const found = [...String(value || '').matchAll(/assets\/index-[A-Za-z0-9_-]+\.(?:js|css)/g)].map((match) => match[0]);
  return [...new Set(found)].sort().join('|');
}

function runningBuild() {
  const files = [];
  for (const node of document.querySelectorAll('script[src],link[rel="stylesheet"]')) {
    files.push(node.getAttribute('src') || node.getAttribute('href') || '');
  }
  return stampFrom(files.join('\n'));
}

function assetUrl(file, origin) {
  const name = String(file || '').replace(/^.*assets\//, 'assets/');
  return origin.replace(/\/$/, '') + '/' + name + '?t=' + Date.now();
}

async function probe(url) {
  try {
    const res = await fetch(url, { cache: 'no-store', headers: TUNNEL });
    if (!res.ok) return false;
    const type = String(res.headers.get('content-type') || '');
    if (url.includes('.js') && /html/i.test(type) && !/javascript|ecmascript/i.test(type)) return false;
    if (url.includes('.css') && /html/i.test(type) && !/css/i.test(type)) return false;
    return true;
  } catch (_) {
    return false;
  }
}

async function filesOn(origin, stamp) {
  const files = String(stamp || '').split('|').filter(Boolean);
  if (!files.length) return false;
  for (const file of files) {
    if (!(await probe(assetUrl(file, origin)))) return false;
  }
  return true;
}

async function readText(url) {
  try {
    const res = await fetch(url, { cache: 'no-store', headers: TUNNEL });
    if (!res.ok) return '';
    return await res.text();
  } catch (_) {
    return '';
  }
}

async function publishedStamp(hint) {
  const hinted = stampFrom(hint || '');
  if (hinted) return hinted;
  try {
    const res = await fetch(apiBase() + '/api/build?t=' + Date.now(), { cache: 'no-store', headers: TUNNEL });
    if (res.ok) {
      const data = await res.json();
      const stamp = stampFrom(data && data.stamp);
      if (stamp) return stamp;
    }
  } catch (_) {}
  const raw = await readText('https://raw.githubusercontent.com/NebulaEnterprise/nebula/main/index.html?t=' + Date.now());
  return stampFrom(raw);
}

function showBoot() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('.boot')) return;
  const el = document.createElement('div');
  el.className = 'boot';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', 'Nebula');
  el.innerHTML = '<div><img src="./logo.webp?v=3" alt="" /><strong>Nebula</strong><i></i></div>';
  document.body.appendChild(el);
}

function pointAssets(html, origin) {
  const host = origin.replace(/\/$/, '');
  const bust = String(Date.now());
  return String(html || '').replace(
    /(\s(?:src|href)=)(["'])(?:\.\/)?assets\/(index-[A-Za-z0-9_-]+\.(?:js|css))(?:\?[^"']*)?\2/g,
    (_, attr, quote, file) => attr + quote + host + '/assets/' + file + '?v=' + bust + quote
  );
}

async function clearCaches() {
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.unregister()));
    }
  } catch (_) {}
  try {
    if (typeof caches !== 'undefined' && caches.keys) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch (_) {}
}

async function shellHtml(stamp) {
  const api = apiBase();
  const pages = typeof document === 'undefined' ? '' : new URL('./', document.baseURI).origin;
  const apiHas = await filesOn(api, stamp);
  const pagesHas = pages && pages !== api ? await filesOn(pages, stamp) : false;
  const origin = apiHas ? api : (pagesHas ? pages : '');
  if (!origin) return '';
  let html = await readText(api + '/api/site?t=' + Date.now());
  if (!html) html = await readText(api + '/index.html?t=' + Date.now());
  if (!html || !stampFrom(html)) return '';
  return pointAssets(html, origin);
}

function applyHtml(html) {
  document.open('text/html');
  document.write(html);
  document.close();
}

async function reloadFresh(stamp) {
  if (reloading || (typeof window !== 'undefined' && window.__nebulaUpdating)) return;
  reloading = true;
  if (typeof window !== 'undefined') window.__nebulaUpdating = true;
  showBoot();
  await clearCaches();
  const html = await shellHtml(stamp);
  if (html) {
    try {
      applyHtml(html);
      return;
    } catch (_) {}
  }
  const next = new URL(location.href);
  next.searchParams.set('boot', String(Date.now()));
  location.replace(next.href);
}

async function check(hint) {
  if (reloading || (typeof window !== 'undefined' && window.__nebulaUpdating)) return;
  const mine = runningBuild();
  if (!mine) return;
  const published = await publishedStamp(hint);
  if (!published || published === mine) return;
  await reloadFresh(published);
}

export function watchForUpdates() {
  const tick = (hint) => { check(hint); };
  setTimeout(tick, 800);
  setInterval(tick, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  onGateway((packet) => {
    const type = packet && packet.t;
    if (type === 'SITE') {
      tick(packet.d && packet.d.stamp);
      return;
    }
    if (type === 'READY' || type === 'RESUMED' || type === 'RESYNC') tick();
  });
}
