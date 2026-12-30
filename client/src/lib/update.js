import { onGateway } from './gateway.js';

const TUNNEL = {
  'ngrok-skip-browser-warning': 'true',
  'bypass-tunnel-reminder': 'true',
};
const RAW = 'https://raw.githubusercontent.com/NebulaEnterprise/nebula/main/index.html';
const LIVE = 'https://nebulaapp.space/';
const BUILD_PROBE = 'nebula-refresh-482';

let reloading = false;
let checking = false;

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

function assetUrl(file, base) {
  const url = new URL(String(file || '').replace(/^.*assets\//, 'assets/'), base);
  url.searchParams.set('t', String(Date.now()));
  return url.href;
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

async function filesReady(stamp) {
  const files = String(stamp || '').split('|').filter(Boolean);
  if (!files.length) return false;
  for (const file of files) {
    if (!(await probe(assetUrl(file, document.baseURI)))) return false;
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

async function publishedStamp() {
  const fromGithub = stampFrom(await readText(RAW + '?t=' + Date.now()));
  if (fromGithub) return fromGithub;
  const page = new URL('index.html', LIVE);
  page.searchParams.set('_nebula', String(Date.now()));
  return stampFrom(await readText(page.href));
}

function showBoot() {
  if (typeof document === 'undefined') return;
  if (document.querySelector('.boot')) return;
  const el = document.createElement('div');
  el.className = 'boot';
  el.id = 'nebula-boot';
  el.setAttribute('data-build', BUILD_PROBE);
  el.setAttribute('role', 'status');
  el.setAttribute('aria-label', 'Nebula');
  el.innerHTML = '<div><img src="./logo.webp?v=3" alt="" /><strong>Nebula</strong><i></i></div>';
  document.body.appendChild(el);
}

function desk() {
  return typeof window !== 'undefined' ? window.nebulaDesktop : null;
}

function reloadFresh() {
  if (reloading || (typeof window !== 'undefined' && window.__nebulaUpdating)) return;
  reloading = true;
  if (typeof window !== 'undefined') window.__nebulaUpdating = true;
  showBoot();
  try { desk()?.attention?.(); } catch (_) {}
  const go = () => {
    const api = desk();
    if (api && typeof api.reloadSite === 'function') {
      api.reloadSite();
      return;
    }
    const next = new URL(location.href);
    next.searchParams.set('boot', String(Date.now()));
    location.replace(next.href);
  };
  requestAnimationFrame(() => setTimeout(go, 60));
}

async function check() {
  if (checking || reloading || (typeof window !== 'undefined' && window.__nebulaUpdating)) return;
  const mine = runningBuild();
  if (!mine) return;
  checking = true;
  try {
    const published = await publishedStamp();
    if (!published || published === mine) return;
    const start = Date.now();
    while (!(await filesReady(published))) {
      if (Date.now() - start > 90000) return;
      await new Promise((resolve) => setTimeout(resolve, 2000));
      if (reloading) return;
    }
    if (published === runningBuild()) return;
    reloadFresh();
  } finally {
    checking = false;
  }
}

export function watchForUpdates() {
  const tick = () => { check(); };
  setTimeout(tick, 800);
  setInterval(tick, 4000);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('pageshow', tick);
  window.addEventListener('focus', tick);
  onGateway((packet) => {
    const type = packet && packet.t;
    if (type === 'SITE' || type === 'READY' || type === 'RESUMED' || type === 'RESYNC') tick();
  });
}
