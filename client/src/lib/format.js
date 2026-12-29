export function shortBio(text) {
  return String(text || '').replace(/\s+/g, ' ').trim().slice(0, 100);
}

export const RELATIONSHIP_OPTIONS = [
  ['', 'None'],
  ['single', 'Single'],
  ['relationship', 'In a relationship'],
  ['engaged', 'Engaged'],
  ['married', 'Married'],
  ['complicated', "It's complicated"],
];

export function parseBirthday(value) {
  const text = String(value || '').trim();
  const full = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const short = text.match(/^(\d{2})-(\d{2})$/);
  let year = 0;
  let month = 0;
  let day = 0;
  if (full) {
    year = Number(full[1]);
    month = Number(full[2]);
    day = Number(full[3]);
  } else if (short) {
    month = Number(short[1]);
    day = Number(short[2]);
  } else return null;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const now = new Date();
  if (year && (year < 1900 || year > now.getFullYear())) return null;
  const probe = new Date(Date.UTC(year || 2000, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  if (year && Date.UTC(year, month - 1, day) > Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) return null;
  return year ? { year, month, day } : { month, day };
}

export function zodiacSign(month, day) {
  const signs = [
    [1, 19, 'Capricorn'],
    [2, 18, 'Aquarius'],
    [3, 20, 'Pisces'],
    [4, 19, 'Aries'],
    [5, 20, 'Taurus'],
    [6, 20, 'Gemini'],
    [7, 22, 'Cancer'],
    [8, 22, 'Leo'],
    [9, 22, 'Virgo'],
    [10, 22, 'Libra'],
    [11, 21, 'Scorpio'],
    [12, 21, 'Sagittarius'],
    [12, 31, 'Capricorn'],
  ];
  for (const [endMonth, endDay, name] of signs) {
    if (month < endMonth || (month === endMonth && day <= endDay)) return name;
  }
  return 'Capricorn';
}

export function birthdayAge(value) {
  const parsed = parseBirthday(value);
  if (!parsed || !parsed.year) return null;
  const now = new Date();
  let age = now.getFullYear() - parsed.year;
  const month = now.getMonth() + 1;
  const day = now.getDate();
  if (month < parsed.month || (month === parsed.month && day < parsed.day)) age -= 1;
  return age >= 0 ? age : null;
}

export function birthdayParts(value) {
  const parsed = parseBirthday(value);
  if (!parsed) return null;
  const date = new Date(Date.UTC(parsed.year || 2000, parsed.month - 1, parsed.day));
  const monthName = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
  const sign = zodiacSign(parsed.month, parsed.day);
  let line = monthName + ' ' + parsed.day;
  if (parsed.year) {
    const age = birthdayAge(value);
    const years = age === 1 ? '1 year old' : age + ' years old';
    line += ', ' + parsed.year + ' - ' + years;
  }
  return { line, sign };
}

export function birthdayLabel(value) {
  const parts = birthdayParts(value);
  return parts ? parts.line : '';
}

export function languageList(value) {
  const raw = Array.isArray(value) ? value.join(',') : String(value || '');
  const out = [];
  for (const part of raw.split(/[,·|/]+/)) {
    const clean = part.trim().replace(/\s+/g, ' ').slice(0, 24);
    if (!clean) continue;
    const shown = /^[a-z]{2,3}$/i.test(clean) ? clean.toUpperCase() : clean;
    if (out.some((item) => item.toLowerCase() === shown.toLowerCase())) continue;
    out.push(shown);
    if (out.length === 8) break;
  }
  return out;
}

export function languageLabel(value) {
  return languageList(value).join(' · ');
}

export function relationshipLabel(value) {
  const row = RELATIONSHIP_OPTIONS.find((item) => item[0] === value);
  return row && row[0] ? row[1] : '';
}

export function websiteHref(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.href;
  } catch {
    return '';
  }
}

export function websiteLabel(value) {
  const href = websiteHref(value);
  if (!href) return '';
  try {
    const url = new URL(href);
    return (url.hostname + url.pathname).replace(/\/$/, '').replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function bannerFocus(user) {
  const pos = user && user.bannerPos;
  const axis = (value) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return 50;
    return Math.max(0, Math.min(100, num));
  };
  return axis(pos && pos.x) + '% ' + axis(pos && pos.y) + '%';
}

export function bannerLayout(boxW, boxH, natW, natH) {
  const frameW = Math.max(1, Number(boxW) || 1);
  const frameH = Math.max(1, Number(boxH) || 1);
  const imageW = Math.max(1, Number(natW) || 1);
  const imageH = Math.max(1, Number(natH) || 1);
  const cover = Math.max(frameW / imageW, frameH / imageH);
  const scale = Math.max(cover, (frameW * 1.28) / imageW, (frameH * 1.28) / imageH);
  const width = imageW * scale;
  const height = imageH * scale;
  return {
    width,
    height,
    extraX: Math.max(0, width - frameW),
    extraY: Math.max(0, height - frameH),
  };
}

export function playingName(user) {
  const value = user && user.activity;
  if (!value) return '';
  const name = String(typeof value === 'string' ? value : value.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  return name;
}

export function escapeHtml(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const EMOJI_TOKEN = '(?:\\p{Extended_Pictographic}|\\p{Regional_Indicator})(?:\\uFE0F|\\uFE0E)?(?:\\p{Emoji_Modifier})?(?:\\u200D(?:\\p{Extended_Pictographic})(?:\\uFE0F)?(?:\\p{Emoji_Modifier})?)*|:[a-z0-9_]+:';

export function emojiScale(text) {
  const raw = String(text || '').trim();
  if (!raw || /[\r\n]/.test(raw) || raw.includes('[[')) return '';
  let count = 0;
  try {
    const re = new RegExp('^(' + EMOJI_TOKEN + ')(?:\\s+(' + EMOJI_TOKEN + '))*$', 'u');
    if (!re.test(raw)) return '';
    count = raw.split(/\s+/).filter(Boolean).length;
  } catch (_) {
    return '';
  }
  if (!count || count > 27) return '';
  if (count === 1) return 'jumbo';
  if (count < 7) return 'jumbo-mid';
  return 'jumbo-sm';
}

export function gifUrls(text) {
  const out = [];
  String(text || '').replace(/\[\[gif:(https:\/\/[^\]\s]{8,1000})\]\]/g, (_, url) => {
    out.push(url);
    return '';
  });
  return out;
}

function hold(list, value) {
  list.push(value);
  return '\u0000' + list.tag + (list.length - 1) + '\u0000';
}

function markList(tag) {
  const list = [];
  list.tag = tag;
  return list;
}

function httpHref(value) {
  try {
    const parsed = new URL(String(value || ''));
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    return parsed.href;
  } catch (_) {
    return '';
  }
}

function formatInline(html) {
  html = html.replace(/\|\|([\s\S]+?)\|\|/g, (_, inner) => '<span class="md-spoiler" role="button" tabindex="0">' + formatInline(inner.replace(/\|\|/g, '')) + '</span>');
  html = html.replace(/~~([^~\n][\s\S]*?[^~\n]|[^~\n])~~/g, '<del>$1</del>');
  html = html.replace(/__([^_\n][\s\S]*?[^_\n]|[^_\n])__/g, '<u>$1</u>');
  html = html.replace(/\*\*\*([^*\n][\s\S]*?[^*\n]|[^*\n])\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*([^*\n][\s\S]*?[^*\n]|[^*\n])\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^\w*])\*([^*\s](?:[^*\n]*[^*\s])?)\*(?![*\w])/g, '$1<em>$2</em>');
  html = html.replace(/(^|[^\w_])_([^_\s](?:[^_\n]*[^_\s])?)_(?![_\w])/g, '$1<em>$2</em>');
  return html;
}

function formatBlocks(html) {
  return html.split('\n').map((line) => {
    if (/^\u0000(?:PRE|INL|MSK|GIF|MEN|URL)\d+\u0000$/.test(line.trim())) return line;
    const heading = line.match(/^(#{1,3}) (.+)$/);
    if (heading) return '<span class="md-h' + heading[1].length + '">' + heading[2] + '</span>';
    const quote = line.match(/^&gt; (.+)$/);
    if (quote) return '<span class="md-quote">' + quote[1] + '</span>';
    const bullets = line.match(/^[-*] (.+)$/);
    if (bullets) return '<span class="md-li">• ' + bullets[1] + '</span>';
    const numbered = line.match(/^(\d+)\. (.+)$/);
    if (numbered) return '<span class="md-li">' + numbered[1] + '. ' + numbered[2] + '</span>';
    return line;
  }).join('\n');
}

export function continueListLine(value, caret) {
  const text = String(value ?? '');
  const pos = Math.max(0, Math.min(Number(caret) || 0, text.length));
  const lineStart = text.lastIndexOf('\n', pos - 1) + 1;
  const nl = text.indexOf('\n', pos);
  const lineEnd = nl < 0 ? text.length : nl;
  const line = text.slice(lineStart, lineEnd);
  const match = line.match(/^(\s*)([-*] |(\d+)\. )(.*)$/);
  if (!match) return null;
  const indent = match[1];
  const marker = match[2];
  const number = match[3];
  const body = match[4];
  if (pos < lineStart + indent.length + marker.length) return null;
  if (!String(body).trim()) {
    return { text: text.slice(0, lineStart) + text.slice(lineEnd), caret: lineStart };
  }
  const prefix = number ? indent + (Number(number) + 1) + '. ' : indent + marker;
  const after = text.slice(pos, lineEnd);
  return {
    text: text.slice(0, pos) + '\n' + prefix + after + text.slice(lineEnd),
    caret: pos + 1 + prefix.length,
  };
}

function bindSpoilers() {
  if (typeof document === 'undefined' || bindSpoilers.done) return;
  bindSpoilers.done = true;
  document.addEventListener('click', (event) => {
    const el = event.target.closest && event.target.closest('.md-spoiler');
    if (!el) return;
    if (el.classList.contains('on') && event.target.closest('a')) return;
    event.preventDefault();
    event.stopPropagation();
    el.classList.toggle('on');
  }, true);
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const el = event.target.closest && event.target.closest('.md-spoiler');
    if (!el) return;
    event.preventDefault();
    el.classList.toggle('on');
  });
}

export function formatContent(text, emoji, stickers, namesList, opts) {
  if (opts && opts.plain) return escapeHtml(String(text || ''));
  bindSpoilers();
  const gifs = markList('GIF');
  const pres = markList('PRE');
  const inls = markList('INL');
  const masks = markList('MSK');
  let raw = String(text || '');
  raw = raw.replace(/```(?:([a-z0-9_+-]{0,20})\n)?([\s\S]*?)```/gi, (match, lang, body) => hold(pres, { lang: String(lang || ''), body: String(body || '').replace(/\n$/, '') }));
  raw = raw.replace(/`([^`\n]+)`/g, (match, body) => hold(inls, body));
  raw = raw.replace(/\[([^\]]{1,200})\]\((https?:\/\/[^)\s]{8,1000})\)/gi, (match, label, url) => {
    const href = httpHref(url);
    if (!href) return match;
    return hold(masks, { label, href });
  });
  raw = raw.replace(/\[\[gif:(https:\/\/[^\]\s]{8,1000})\]\]/g, (_, url) => hold(gifs, url));
  const mentions = [];
  const names = [...(namesList || [])]
    .map((name) => String(name || '').trim())
    .filter((name) => name.length > 0 && name.length <= 32);
  const unique = [...new Set(names)].sort((a, b) => b.length - a.length);
  const take = (label) => {
    if (!unique.some((name) => name.toLowerCase() === label)) return;
    raw = raw.replace(new RegExp('(^|\\s)@(' + label + ')(?![\\w.])', 'gi'), (match, lead, name) => {
      mentions.push(name);
      return lead + '\u0000MEN' + (mentions.length - 1) + '\u0000';
    });
  };
  take('everyone');
  take('here');
  const rest = unique.filter((name) => name.toLowerCase() !== 'everyone' && name.toLowerCase() !== 'here');
  if (rest.length) {
    const pattern = rest.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    try {
      raw = raw.replace(new RegExp('(^|\\s)@(' + pattern + ')(?![\\w.])', 'gi'), (match, lead, name) => {
        mentions.push(name);
        return lead + '\u0000MEN' + (mentions.length - 1) + '\u0000';
      });
    } catch (_) {}
  }
  const links = markList('URL');
  raw = raw.replace(/https?:\/\/[^\s\u0000]+/gi, (url) => {
    let body = url.replace(/[.,!?;:'"]+$/g, '');
    const extra = (body.match(/\)/g) || []).length - (body.match(/\(/g) || []).length;
    if (extra > 0) body = body.slice(0, -extra);
    if (body.length < 8) return url;
    const href = httpHref(body);
    if (!href) return url;
    const code = inviteCodeFromUrl(href);
    links.push(code ? inviteLink(code) : href);
    return '\u0000URL' + (links.length - 1) + '\u0000' + url.slice(body.length);
  });
  let html = escapeHtml(raw);
  html = formatBlocks(html);
  html = formatInline(html);
  html = html.replace(/\u0000MEN(\d+)\u0000/g, (_, index) => {
    return '<span class="mention">@' + escapeHtml(mentions[Number(index)] || '') + '</span>';
  });
  html = html.replace(/\u0000GIF(\d+)\u0000/g, (_, index) => {
    const url = gifs[Number(index)] || '';
    if (opts && opts.stillGifs) return '<button type="button" class="gif-still" data-src="' + escapeHtml(url) + '">Play GIF</button>';
    return '<img class="gif" alt="" src="' + escapeHtml(url) + '">';
  });
  html = html.replace(/\u0000PRE(\d+)\u0000/g, (_, index) => {
    const block = pres[Number(index)] || { body: '' };
    return '<pre class="md-pre"><code>' + escapeHtml(block.body) + '</code></pre>';
  });
  html = html.replace(/\u0000INL(\d+)\u0000/g, (_, index) => {
    return '<code class="md-code">' + escapeHtml(inls[Number(index)] || '') + '</code>';
  });
  html = html.replace(/\u0000MSK(\d+)\u0000/g, (_, index) => {
    const row = masks[Number(index)] || { label: '', href: '' };
    const safe = escapeHtml(row.href);
    return '<a class="msg-link" href="' + safe + '" rel="noopener noreferrer">' + escapeHtml(row.label) + '</a>';
  });
  for (const e of stickers || []) {
    if (!e?.name || !e?.url) continue;
    const src = String(e.url).replace(/"/g, '');
    html = html.split('[[sticker:' + e.name + ']]').join('<img class="sticker" alt="" src="' + src + '">');
  }
  for (const e of emoji || []) {
    if (!e?.name || !e?.url) continue;
    const src = String(e.url).replace(/"/g, '');
    html = html.split(':' + e.name + ':').join('<img class="emoji" alt="" src="' + src + '">');
  }
  html = html.replace(/\u0000URL(\d+)\u0000/g, (_, index) => {
    const href = links[Number(index)] || '';
    const safe = escapeHtml(href);
    return '<a class="msg-link" href="' + safe + '" rel="noopener noreferrer">' + safe + '</a>';
  });
  return html;
}

export const MOON_CUTOFF = Date.UTC(2026, 11, 31, 23, 59, 59);

export function hasMoonBadge(user) {
  if (!user || user.bot) return false;
  if ((user.badges || []).includes('early')) return true;
  const created = Date.parse(user.createdAt || '');
  return Number.isFinite(created) && created <= MOON_CUTOFF;
}

export function ownedBadges(user) {
  if (!user || user.bot) return [];
  const list = [];
  if (hasMoonBadge(user)) list.push('early');
  if (user?.staff) list.push('staff');
  if (user?.developer) list.push('developer');
  return list;
}

export function visibleBadges(user) {
  const owned = ownedBadges(user);
  if (!Array.isArray(user?.shownBadges)) return owned;
  return owned.filter((id) => user.shownBadges.includes(id));
}

export const TAG_ICONS = ['⚡', '💜', '💎', '🔥', '🌸', '💧', '💙', '🍃', '❤️', '💖', '⭐', '👑', '💀', '👻', '🌙', '☀️', '✨', '🍄', '🐾', '🎵', '🎮', '⚔️', '🛡️', '🐱', '🐰', '☁️', '🌈', '❄️', '🎃', '🦋', '🐟', '🪐', '🍀', '♥', '★', '☆', '♡', '✦'];

export const DISCOVER_PRESETS = [
  { id: 'gaming', label: 'Gaming' },
  { id: 'anime', label: 'Anime' },
  { id: 'music', label: 'Music' },
  { id: 'tech', label: 'Tech' },
  { id: 'social', label: 'Social' },
  { id: 'education', label: 'Education' },
];
export const DISCOVER_PRESET_IDS = new Set(DISCOVER_PRESETS.map((row) => row.id));

export function cleanDiscoverTag(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[_/]+/g, ' ')
    .replace(/[^a-z0-9 +#-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
}

export function cleanDiscoverTags(list) {
  const source = Array.isArray(list) ? list : String(list || '').split(',');
  const out = [];
  for (const raw of source) {
    const tag = cleanDiscoverTag(raw);
    if (!tag || tag === 'all' || tag === 'other') continue;
    if (!DISCOVER_PRESET_IDS.has(tag) && tag.length < 2) continue;
    if (!out.includes(tag)) out.push(tag);
    if (out.length >= 8) break;
  }
  return out;
}

export function discoverTagLabel(tag) {
  if (tag === 'all') return 'All';
  if (tag === 'other') return 'Other';
  const preset = DISCOVER_PRESETS.find((row) => row.id === tag);
  return preset ? preset.label : tag;
}

export const SITE_ORIGIN = 'https://nebulaapp.space';

const INVITE_SKIP = new Set(['api', 'assets', 'files', 'uploads', 'index', 'index.html', 'sw', 'sw.js', 'look', 'theme', 'invite', 'favicon.png', 'favicon.svg', 'icons.svg', 'logo.webp', 'space.jpg', 'space.png', 'voice.js', 'server.js', '404.html', 'developers', 'sdk', 'terms', 'privacy', 'guidelines', 'login', 'register', 'docs', 'preview', 'desktop', 'client', 'badges', 'fx', 'home']);

const FILE_TAIL = /\.(png|jpe?g|gif|webp|svg|js|css|html|json|md|txt|ico|map)$/i;

export function profileNameFromPath(pathname) {
  const parts = String(pathname || '').replace(/\/+$/, '').split('/').filter(Boolean);
  if (parts.length !== 1) return '';
  const raw = parts[0].replace(/^@+/, '');
  if (FILE_TAIL.test(raw) || !/^[A-Za-z0-9._-]{1,32}$/.test(raw)) return '';
  const name = raw.toLowerCase();
  if (!name || INVITE_SKIP.has(name) || !/[a-z0-9]/.test(name)) return '';
  return name;
}

const PROFILE_ACT = 'nebula-profile-act';

export function saveProfileAct(row) {
  try { sessionStorage.setItem(PROFILE_ACT, JSON.stringify(row || {})); } catch (_) {}
}

export function takeProfileAct() {
  try {
    const raw = sessionStorage.getItem(PROFILE_ACT);
    sessionStorage.removeItem(PROFILE_ACT);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function inviteHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/\.$/, '');
  return host === 'nebulaapp.space' || host === 'www.nebulaapp.space' || host === 'nebulaspace.lol' || host === 'www.nebulaspace.lol';
}

export function inviteCodeFromUrl(input) {
  const text = String(input || '').trim();
  if (!text) return '';
  const query = text.match(/[?&]invite=([A-Za-z0-9_-]+)/i);
  if (query && !INVITE_SKIP.has(query[1].toLowerCase())) return query[1];
  const nested = text.match(/\/invite\/([A-Za-z0-9_-]+)/i);
  if (nested) return nested[1];
  try {
    const parsed = new URL(text, SITE_ORIGIN);
    if (!inviteHost(parsed.hostname)) return '';
    const parts = parsed.pathname.split('/').filter(Boolean);
    if (parts.length !== 1) return '';
    const code = parts[0];
    if (!/^[A-Za-z0-9_-]{2,32}$/.test(code) || code.includes('.')) return '';
    if (INVITE_SKIP.has(code.toLowerCase())) return '';
    return code;
  } catch (_) {
    return '';
  }
}

export function inviteLink(slug, key) {
  const raw = String(slug || '').trim();
  if (!raw) return '';
  const picked = inviteCodeFromUrl(raw) || raw.replace(/^\/+|\/+$/g, '').replace(/^invite\//i, '').split(/[?#]/)[0];
  const code = String(picked || '').replace(/[^A-Za-z0-9_-]/g, '');
  if (!code) return '';
  const base = SITE_ORIGIN + '/' + code;
  const secret = String(key || '').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  return secret ? base + '#k=' + secret : base;
}

export function inviteSlugs(input) {
  const text = String(input || '');
  const found = new Set();
  for (const match of text.matchAll(/https?:\/\/[^\s]+/gi)) {
    const body = match[0].replace(/[.,!?;:'"]+$/g, '');
    const code = inviteCodeFromUrl(body);
    if (code) found.add(code.toLowerCase());
  }
  for (const match of text.matchAll(/(?:^|[\s(])invite\/([A-Za-z0-9_-]+)/gi)) found.add(match[1].toLowerCase());
  return [...found];
}

export function inviteSlug(input) {
  const fromUrl = inviteCodeFromUrl(input);
  if (fromUrl) return fromUrl.toLowerCase();
  const text = String(input || '').trim();
  if (!text || /\s/.test(text) || /^https?:\/\//i.test(text)) return '';
  const tail = text.split(/[/?#]/).filter(Boolean).pop() || '';
  const code = tail.replace(/[^A-Za-z0-9_-]/gi, '');
  if (!/^[A-Za-z0-9_-]{2,32}$/.test(code)) return '';
  return code.toLowerCase();
}

export function stripInviteText(content) {
  return String(content || '')
    .replace(/https?:\/\/[^\s]+/gi, (url) => {
      const body = url.replace(/[.,!?;:'"]+$/g, '');
      return inviteCodeFromUrl(body) ? ' ' : url;
    })
    .replace(/(?:^|[\s(])invite\/[A-Za-z0-9_-]+/gi, ' ');
}

export function initial(name) {
  return (name || '?').charAt(0).toUpperCase();
}

export function when(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

const bit = (n) => 2 ** n;

export const PERM = {
  VIEW: bit(0),
  SEND: bit(1),
  MANAGE_CHANNELS: bit(2),
  MANAGE_ROLES: bit(3),
  INVITE: bit(4),
  MANAGE_SERVER: bit(5),
  MANAGE_EMOJI: bit(6),
  ADMIN: bit(7),
  MANAGE_WEBHOOKS: bit(8),
  MANAGE_EVENTS: bit(9),
  VIEW_AUDIT: bit(10),
  CHANGE_NICK: bit(11),
  MANAGE_NICKS: bit(12),
  KICK: bit(13),
  BAN: bit(14),
  TIMEOUT: bit(15),
  EMBED: bit(16),
  ATTACH: bit(17),
  VOICE_MSG: bit(18),
  REACT: bit(19),
  EXTERNAL_EMOJI: bit(20),
  POLLS: bit(21),
  BIG_TEXT: bit(22),
  MENTION_EVERYONE: bit(23),
  MANAGE_MESSAGES: bit(24),
  CREATE_THREADS: bit(25),
  SEND_THREADS: bit(26),
  MANAGE_THREADS: bit(27),
  READ_HISTORY: bit(28),
  CONNECT: bit(29),
  SPEAK: bit(30),
  MUTE_MEMBERS: bit(31),
  MOVE_MEMBERS: bit(32),
  SEE_MEMBERS: bit(33),
  DEAFEN_MEMBERS: bit(34),
};

export function hasBit(perms, flag) {
  let n = Number(perms) || 0;
  const b = Number(flag) || 0;
  if (b <= 0) return false;
  if (n < 0) n = n >>> 0;
  return Math.floor(n / b) % 2 === 1;
}

export function setBit(perms, flag, on) {
  let n = Number(perms) || 0;
  const b = Number(flag) || 0;
  if (b <= 0) return n;
  if (n < 0) n = n >>> 0;
  const has = Math.floor(n / b) % 2 === 1;
  if (on && !has) return n + b;
  if (!on && has) return n - b;
  return n;
}

export const PERM_GROUPS = [
  {
    title: 'General Permissions',
    items: [
      ['Manage Channels', PERM.MANAGE_CHANNELS, 'Create, edit, reorder and delete channels.'],
      ['Manage Roles', PERM.MANAGE_ROLES, 'Create and edit roles below their own, and give them to people.'],
      ['Manage Emoji', PERM.MANAGE_EMOJI, 'Add and remove server emojis.'],
      ['Manage Server', PERM.MANAGE_SERVER, 'Change the server name, icon, banner and settings.'],
      ['Manage Webhooks', PERM.MANAGE_WEBHOOKS, 'Make, change and delete channel webhooks.'],
      ['Manage Events', PERM.MANAGE_EVENTS, 'Create, edit, start and cancel server events.'],
      ['View Audit Log', PERM.VIEW_AUDIT, 'See who changed what in the server.'],
      ['Create Invite', PERM.INVITE, 'Invite people to the server.'],
      ['Change Nickname', PERM.CHANGE_NICK, 'Change their own nickname.'],
      ['Manage Nicknames', PERM.MANAGE_NICKS, 'Change other people’s nicknames.'],
    ],
  },
  {
    title: 'Membership Permissions',
    items: [
      ['See Server List', PERM.SEE_MEMBERS, 'See the member list when the server hides it.'],
      ['Kick Members', PERM.KICK, 'Remove people; they can rejoin with an invite.'],
      ['Ban Members', PERM.BAN, 'Remove people for good (until unbanned).'],
      ['Timeout Members', PERM.TIMEOUT, 'Stop someone from talking for a while.'],
    ],
  },
  {
    title: 'Text Channel Permissions',
    items: [
      ['View Channels', PERM.VIEW, 'See channels and read what’s in them.'],
      ['Send Messages', PERM.SEND, 'Post in text channels.'],
      ['Embed Links', PERM.EMBED, 'Post links.'],
      ['Attach Files', PERM.ATTACH, 'Upload pictures, videos and audio.'],
      ['Send Voice Messages', PERM.VOICE_MSG, 'Record and send voice messages.'],
      ['Add Reactions', PERM.REACT, 'Add new reactions. Without it people can still click ones already there.'],
      ['Use External Emoji', PERM.EXTERNAL_EMOJI, 'Use emojis from other servers.'],
      ['Create Polls', PERM.POLLS, 'Start polls.'],
      ['Use Big Text', PERM.BIG_TEXT, 'Post headings (# text). Turn it off for @everyone to keep big text for the roles you pick.'],
      ['Mention @everyone', PERM.MENTION_EVERYONE, 'Ping the whole server.'],
      ['Manage Messages', PERM.MANAGE_MESSAGES, 'Delete and pin anyone’s messages. Moderator stuff.'],
      ['Create Threads', PERM.CREATE_THREADS, 'Start threads in text channels. Turn it off for @everyone to keep threads to the roles you pick.'],
      ['Send Messages in Threads', PERM.SEND_THREADS, 'Reply in threads and forum posts.'],
      ['Manage Threads', PERM.MANAGE_THREADS, 'Close, lock, pin, rename, move and delete threads and forum posts, and post in locked ones.'],
      ['Read Message History', PERM.READ_HISTORY, 'See messages sent before they were around.'],
    ],
  },
  {
    title: 'Voice Channel Permissions',
    items: [
      ['Connect', PERM.CONNECT, 'Join voice channels.'],
      ['Speak', PERM.SPEAK, 'Talk in voice channels.'],
      ['Mute Members', PERM.MUTE_MEMBERS, 'Server-mute other people in voice.'],
      ['Deafen Members', PERM.DEAFEN_MEMBERS, 'Server-deafen other people in voice.'],
      ['Move Members', PERM.MOVE_MEMBERS, 'Move or disconnect people in voice.'],
    ],
  },
  {
    title: 'Advanced Permissions',
    items: [
      ['Administrator', PERM.ADMIN, 'Every permission, and bypasses channel restrictions. Dangerous.'],
    ],
  },
];

export const ROLE_FLAGS = PERM_GROUPS.flatMap((group) => group.items.map(([label, flag]) => [label, flag]));
