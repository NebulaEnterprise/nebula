import { onGateway } from './gateway.js';
import { getApiBase } from './api.js';

const TUNNEL = {
  'ngrok-skip-browser-warning': 'true',
  'bypass-tunnel-reminder': 'true',
};

let reloading = false;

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

async function filesReady(stamp) {
  const files = String(stamp || '').split('|').filter(Boolean);
  if (!files.length) return false;
  for (const file of files) {
    try {
      const url = new URL(file, document.baseURI);
      const res = await fetch(url.href, { cache: 'no-store', headers: TUNNEL });
      if (!res.ok) return false;
    } catch (_) {
      return false;
    }
  }
  return true;
}

async function publishedHtml() {
  const pages = [new URL(document.baseURI), new URL('index.html', document.baseURI)];
  for (const page of pages) {
    page.searchParams.set('_nebula', String(Date.now()));
    try {
      const res = await fetch(page.href, { cache: 'no-store', headers: TUNNEL });
      if (res.ok) return await res.text();
    } catch (_) {}
  }
  return '';
}

async function publishedStamp(hint) {
  const hinted = stampFrom(hint || '');
  if (hinted) return hinted;
  try {
    const url = getApiBase().replace(/\/$/, '') + '/api/build?t=' + Date.now();
    const res = await fetch(url, { cache: 'no-store', headers: TUNNEL });
    if (res.ok) {
      const data = await res.json();
      const stamp = stampFrom(data && data.stamp);
      if (stamp) return stamp;
    }
  } catch (_) {}
  return stampFrom(await publishedHtml());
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

function reloadFresh() {
  if (reloading || (typeof window !== 'undefined' && window.__nebulaUpdating)) return;
  reloading = true;
  if (typeof window !== 'undefined') window.__nebulaUpdating = true;
  showBoot();
  const next = new URL(location.href);
  next.searchParams.set('boot', String(Date.now()));
  setTimeout(() => { location.replace(next.href); }, 60);
}

async function check(hint) {
  if (reloading || (typeof window !== 'undefined' && window.__nebulaUpdating)) return;
  const mine = runningBuild();
  if (!mine) return;
  const published = await publishedStamp(hint);
  if (!published || published === mine) return;
  if (!(await filesReady(published))) return;
  reloadFresh();
}

export function watchForUpdates() {
  const tick = (hint) => { check(hint); };
  setTimeout(tick, 1500);
  setInterval(tick, 4000);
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
