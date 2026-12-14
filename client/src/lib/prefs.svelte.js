const KEY = 'nebula-prefs';

const defaults = {
  desktopNotifications: true,
  messageNotifications: true,
  friendActivityNotes: true,
  serverNotifications: true,
  notificationSounds: true,
  dnd: false,
  dndStart: '22:00',
  dndEnd: '08:00',
  notificationPreviews: true,
  enterToSend: true,
  messageFont: 'normal',
  linkPreviews: true,
  autoplayGifs: true,
  emojiSuggestions: true,
  spellcheck: true,
  messageFormatting: true,
  mediaAutoplay: false,
  showFriendActivity: true,
  showMutual: true,
  ignored: [],
  trusted: [],
  loginNotifications: true,
  reduceMotion: false,
  reduceTransparency: false,
  highContrast: false,
  textScale: 'normal',
  screenReader: false,
  colorblind: 'off',
  keyboardNav: false,
  autoMedia: true,
  miniMessages: true,
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    const stored = saved && typeof saved === 'object' ? saved : {};
    const next = { ...defaults, ...stored };
    next.ignored = Array.isArray(next.ignored) ? next.ignored.map(String).slice(0, 200) : [];
    next.trusted = Array.isArray(next.trusted) ? next.trusted.map(String).slice(0, 40) : [];
    if (!['small', 'normal', 'large'].includes(next.messageFont)) next.messageFont = 'normal';
    if (!['small', 'normal', 'large', 'xl'].includes(next.textScale)) next.textScale = 'normal';
    if (!['off', 'deuter', 'protan', 'tritan'].includes(next.colorblind)) next.colorblind = 'off';
    if (!stored.keyboardNavChosen) next.keyboardNav = false;
    return next;
  } catch (_) {
    return { ...defaults };
  }
}

export const prefs = $state(load());

export function savePrefs() {
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (_) {}
  applyPrefs();
}

export function setPref(key, value) {
  prefs[key] = value;
  if (key === 'keyboardNav') prefs.keyboardNavChosen = true;
  savePrefs();
}

export function inQuietHours() {
  if (!prefs.dnd) return false;
  const now = new Date();
  const minutes = now.getHours() * 60 + now.getMinutes();
  const parse = (value) => {
    const [h, m] = String(value || '').split(':').map((part) => Number(part));
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    return h * 60 + m;
  };
  const start = parse(prefs.dndStart);
  const end = parse(prefs.dndEnd);
  if (start == null || end == null) return false;
  if (start === end) return true;
  if (start < end) return minutes >= start && minutes < end;
  return minutes >= start || minutes < end;
}

export function ignoredUser(id) {
  return !!id && prefs.ignored.includes(String(id));
}

export function applyPrefs() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('pref-opaque', !!prefs.reduceTransparency);
  root.classList.toggle('pref-contrast', !!prefs.highContrast);
  root.classList.toggle('pref-keys', !!prefs.keyboardNav);
  root.classList.toggle('pref-sr', !!prefs.screenReader);
  if (prefs.reduceMotion) root.classList.add('no-motion');
  root.dataset.cb = prefs.colorblind && prefs.colorblind !== 'off' ? prefs.colorblind : '';
  const scale = { small: '13px', normal: '14px', large: '16px', xl: '18px' }[prefs.textScale] || '14px';
  root.style.setProperty('--pref-text', scale);
  const message = { small: '14px', normal: '16px', large: '18px' }[prefs.messageFont] || '16px';
  root.style.setProperty('--msg-size', message);
}

applyPrefs();

export function noteSessionCount(count) {
  const next = Number(count) || 0;
  let previous = next;
  try { previous = Number(localStorage.getItem('nebula-sessions') || next); } catch (_) {}
  try { localStorage.setItem('nebula-sessions', String(next)); } catch (_) {}
  return prefs.loginNotifications && next > previous;
}
