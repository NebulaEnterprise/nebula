import { onGateway } from './gateway.js';

const TUNNEL = {
  'ngrok-skip-browser-warning': 'true',
  'bypass-tunnel-reminder': 'true',
};

let reloading = false;
let waiting = false;

function pageHidden() {
  return typeof document !== 'undefined' && document.hidden;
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

function reloadFresh() {
  if (reloading) return;
  if (!pageHidden()) {
    waiting = true;
    return;
  }
  reloading = true;
  waiting = false;
  const desk = typeof window !== 'undefined' ? window.nebulaDesktop : null;
  if (desk && typeof desk.reloadSite === 'function') {
    desk.reloadSite();
    return;
  }
  const next = new URL(location.href);
  next.searchParams.set('_nebula', String(Date.now()));
  location.replace(next.href);
}

async function check() {
  if (reloading) return;
  const mine = runningBuild();
  if (!mine) return;
  const page = new URL('index.html', document.baseURI);
  page.searchParams.set('_nebula', String(Date.now()));
  let html = '';
  try {
    const res = await fetch(page.href, { cache: 'no-store', headers: TUNNEL });
    if (!res.ok) return;
    html = await res.text();
  } catch (_) {
    return;
  }
  const published = stampFrom(html);
  if (!published || published === mine) return;
  if (!(await filesReady(published))) return;
  waiting = true;
  reloadFresh();
}

export function watchForUpdates() {
  const tick = () => { check(); };
  setTimeout(tick, 4000);
  setInterval(tick, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (waiting) reloadFresh();
    else tick();
  });
  onGateway((packet) => {
    const type = packet && packet.t;
    if (type === 'READY' || type === 'RESUMED' || type === 'RESYNC') tick();
  });
}
