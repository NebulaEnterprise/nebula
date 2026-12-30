import { onGateway } from './gateway.js';

const TUNNEL = {
  'ngrok-skip-browser-warning': 'true',
  'bypass-tunnel-reminder': 'true',
};

const APPLIED_KEY = 'nebula-applied-stamp';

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

function appliedStamp() {
  try { return sessionStorage.getItem(APPLIED_KEY) || ''; } catch (_) { return ''; }
}

function markApplied(stamp) {
  try { sessionStorage.setItem(APPLIED_KEY, stamp); } catch (_) {}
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

function reloadFresh(stamp) {
  if (reloading) return;
  reloading = true;
  markApplied(stamp);
  const desk = typeof window !== 'undefined' ? window.nebulaDesktop : null;
  if (desk && typeof desk.reloadSite === 'function') {
    desk.reloadSite();
    return;
  }
  const next = new URL(location.href);
  next.searchParams.set('_nebula', String(Date.now()));
  setTimeout(() => location.replace(next.href), 200);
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
  if (published === appliedStamp()) return;
  if (!(await filesReady(published))) return;
  reloadFresh(published);
}

export function watchForUpdates() {
  const tick = () => { check(); };
  setTimeout(tick, 8000);
  setInterval(tick, 30000);
  onGateway((packet) => {
    if (packet && packet.t === 'SITE') tick();
  });
}
