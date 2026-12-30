import { ui } from './state.svelte.js';
import { takeProfileAct } from './format.js';

export const AUTH_PAGES = ['login', 'register'];

export function pathTail(pathname) {
  return String(pathname || '').replace(/\/+$/, '').split('/').filter(Boolean).pop() || '';
}

export function authPageFromPath(pathname) {
  const part = pathTail(pathname);
  return AUTH_PAGES.includes(part) ? part : '';
}

const DIRECT_PAGES = new Set(['terms', 'privacy', 'guidelines', 'login', 'register', 'developers', 'docs']);

export function claimDirectLink() {
  if (typeof location === 'undefined') return;
  const invite = (new URLSearchParams(location.search).get('invite') || '').toLowerCase();
  if (!DIRECT_PAGES.has(invite)) return;
  history.replaceState(null, '', '/' + invite + location.hash);
}

export function plainClick(event) {
  return !event || (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey);
}

export function goPath(path) {
  const next = path.startsWith('/') ? path : '/' + path;
  const now = location.pathname.replace(/\/+$/, '') || '/';
  const want = next.replace(/\/+$/, '') || '/';
  if (now !== want) history.pushState({}, '', next);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function openAuthPage(mode, event) {
  if (event && !plainClick(event)) return;
  event?.preventDefault();
  const next = mode === 'register' ? 'register' : 'login';
  ui.auth = next;
  ui.authError = '';
  ui.authOk = '';
  ui.mfa = null;
  ui.pending = null;
  ui.authGate = true;
  if (!ui.addingAccount) goPath('/' + next);
}

export function leaveAuthPage() {
  ui.mfa = null;
  ui.pending = null;
  ui.authGate = false;
  ui.auth = 'login';
  ui.authError = '';
  takeProfileAct();
  if (!ui.addingAccount) goPath('/');
}

export function setAuthMode(mode) {
  ui.auth = mode;
  ui.authError = '';
  ui.authOk = '';
  ui.mfa = null;
  if (!ui.addingAccount && AUTH_PAGES.includes(mode)) goPath('/' + mode);
}

export function openLegalLink(event, id) {
  if (event && !plainClick(event)) return;
  event?.preventDefault();
  ui.authGate = false;
  goPath('/' + id);
  document.querySelector('.home')?.scrollTo({ top: 0 });
}
