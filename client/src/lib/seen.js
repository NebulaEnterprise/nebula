import { locale, t } from './i18n.svelte.js';

export function presenceDot(user, now = Date.now()) {
  if (!user) return 'offline';
  const until = Number(user.onlineUntil) || 0;
  const live = user.status === 'online' || user.status === 'idle' || user.status === 'dnd';
  if (live && (!until || until > now)) return user.status === 'online' ? 'online' : user.status;
  return 'offline';
}

export function countsAsOnline(user, now = Date.now()) {
  return presenceDot(user, now) === 'online';
}

function seenAt(user) {
  const raw = user && user.lastSeen;
  if (raw == null || raw === '') return 0;
  const n = Number(raw);
  if (n > 0) return n;
  const parsed = Date.parse(raw);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function zoneOf(user) {
  const zone = user && String(user.timezone || '');
  if (!zone) return undefined;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return zone;
  } catch {
    return undefined;
  }
}

export function deviceZone() {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (!zone) return '';
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return zone;
  } catch {
    return '';
  }
}

export function followsDevice(user) {
  if (!user) return true;
  if (user.timezoneAuto === true) return true;
  if (user.timezoneAuto === false) return false;
  return !String(user.timezone || '').trim();
}

export function zoneTag(timeZone, now = Date.now()) {
  const options = { hour: 'numeric', timeZoneName: 'short' };
  if (timeZone) options.timeZone = timeZone;
  try {
    const parts = new Intl.DateTimeFormat('en-US', options).formatToParts(now);
    return (parts.find((part) => part.type === 'timeZoneName')?.value || '').replace(/\s+/g, ' ').trim();
  } catch {
    return '';
  }
}

function clockOptions(timeZone) {
  const options = { hour: 'numeric', minute: '2-digit' };
  if (timeZone) {
    options.timeZone = timeZone;
    options.timeZoneName = 'short';
  }
  return options;
}

export function localClock(user, now = Date.now()) {
  const timeZone = zoneOf(user);
  if (!timeZone) return '';
  try {
    const parts = new Intl.DateTimeFormat(locale.code, clockOptions(timeZone)).formatToParts(now);
    const tag = (parts.find((part) => part.type === 'timeZoneName')?.value || '').replace(/\s+/g, ' ').trim();
    const time = parts.filter((part) => part.type !== 'timeZoneName').map((part) => part.value).join('').replace(/\s+/g, ' ').trim();
    return tag ? tag + ' ' + time : time;
  } catch {
    return '';
  }
}

export function profileSeen(user, now = Date.now()) {
  if (!user) return '—';
  const hidden = user.seen === 'recent' || user.seen === 'week' || user.seen === 'month' || user.seen === 'long';
  const at = seenAt(user);
  const timeZone = zoneOf(user);
  if (!hidden && at) {
    const d = new Date(at);
    if (!Number.isNaN(d.getTime())) {
      const options = { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' };
      if (timeZone) {
        options.timeZone = timeZone;
        options.timeZoneName = 'short';
      }
      return d.toLocaleString(locale.code, options);
    }
  }
  return seenPhrase(user, now, timeZone);
}

export function seenPhrase(user, now = Date.now(), timeZone) {
  if (!user) return '';
  const dot = presenceDot(user, now);
  if (dot === 'online') return t('online');
  if (dot === 'idle') return t('idle');
  if (dot === 'dnd') return t('do not disturb');
  if (user.seen === 'recent') return t('last seen recently');
  if (user.seen === 'week') return t('last seen within a week');
  if (user.seen === 'month') return t('last seen within a month');
  if (user.seen === 'long') return t('last seen a long time ago');
  const at = Number(user.lastSeen) || 0;
  if (!at) return user.seen === 'exact' ? t('offline') : t('last seen a long time ago');
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return t('offline');
  const time = d.toLocaleTimeString(locale.code, clockOptions(timeZone));
  const today = new Date(now);
  if (d.toDateString() === today.toDateString()) return t('last seen today at') + ' ' + time;
  const yesterday = new Date(now);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return t('last seen yesterday at') + ' ' + time;
  return t('last seen') + ' ' + d.toLocaleDateString(locale.code, { month: 'short', day: 'numeric' }) + ' ' + t('at') + ' ' + time;
}
