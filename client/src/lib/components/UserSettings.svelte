<script>
  import { ChevronLeft, ChevronRight, ChevronDown, X, Check, User, AtSign, Tags, Smile, Clock, Circle, Palette, Shield, Eye, EyeOff, Images, Moon, Sun, Sparkles, Monitor, Award, Code, Flag, Plus, Users, KeyRound, Volume2, Headphones, Keyboard, Languages, Cake, MapPin, Link, Briefcase, Heart, Layers, Accessibility, Star, Pencil, Copy, Pipette, Mail, Lock, Download, Trash, HardDrive } from '@lucide/svelte';
  import Language from './Language.svelte';
  import { t, locale } from '../i18n.svelte.js';
  import { ui, nowClock, saveMe, logout, toast, saveRecovery, revealRecovery, savedAccounts, switchAccount, addAccount, saveStatus } from '../state.svelte.js';
  import { loadSecret, loadVault, sealText } from '../vault.js';
  import { deviceZone, followsDevice, profileSeen, zoneTag } from '../seen.js';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import ColorWheel from './ColorWheel.svelte';
  import Photo from './Photo.svelte';
  import MoonBadge from './MoonBadge.svelte';
  import StaffBadge from './StaffBadge.svelte';
  import DevBadge from './DevBadge.svelte';
  import TagPill from './TagPill.svelte';
  import SongButton from './SongButton.svelte';
  import { parseSong, parseStamp, formatStamp } from '../song.svelte.js';
  import { ownedBadges, bannerFocus, bannerLayout, parseBirthday, birthdayAge, birthdayParts, RELATIONSHIP_OPTIONS } from '../format.js';
  import ProfileFacts from './ProfileFacts.svelte';
  import ProfileEffect from './ProfileEffect.svelte';
  import { openLegalLink } from '../site.js';
  import { api, pinMedia } from '../api.js';
  import Security from './Security.svelte';
  import Developer from './Developer.svelte';
  import Media from './Media.svelte';
  import Sounds from './Sounds.svelte';
  import Keybinds from './Keybinds.svelte';
  import VoiceAudio from './VoiceAudio.svelte';
  import DesktopApp from './DesktopApp.svelte';
  import Overlay from './Overlay.svelte';
  import Storage from './Storage.svelte';
  import AppSettings from './AppSettings.svelte';
  import AdminPanel from './AdminPanel.svelte';
  import Select from './Select.svelte';
  import { fileToDataUrl, shrinkGif } from '../image.js';
  import { look, wall, saveWallpaper, setLook, savedThemes, createTheme, deleteTheme, useTheme, themeShareLink } from '../look.svelte.js';

  const timeZones = typeof Intl !== 'undefined' && Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney'];
  const deviceZoneTag = zoneTag();
  const zoneChoices = timeZones.map((zone) => {
    const tag = zoneTag(zone);
    const place = zone.replaceAll('_', ' ');
    return { value: zone, label: tag ? tag + ' — ' + place : place };
  });
  let emailShown = $state(false);
  let recoverOpen = $state(false);
  let recoverSecret = $state('');
  let recoverPassword = $state('');
  let revealed = $state('');
  let recoverBusy = $state(false);

  async function saveUnlock() {
    const secret = recoverSecret.trim();
    if (!recoverPassword) throw new Error('Enter your password');
    if (secret.length < 8) throw new Error('Use a passphrase of at least 8 characters');
    await saveRecovery(secret, 'pass', recoverPassword);
    revealed = secret;
    recoverSecret = '';
    recoverPassword = '';
    toast('Passphrase saved.');
  }

  async function showRecovery() {
    if (!recoverPassword) throw new Error('Enter your password');
    recoverBusy = true;
    try {
      const opened = await revealRecovery(recoverPassword);
      if (opened.kind === 'code') throw new Error('Passkeys are in Security');
      revealed = opened.secret;
      recoverPassword = '';
    } finally {
      recoverBusy = false;
    }
  }

  const titles = { profile: 'Profile', look: 'Appearance', theme: 'Theme', privacy: 'Privacy', account: 'Account', admin: 'Admin', accounts: 'Switch accounts', developer: 'Developer', devdocs: 'Developers', media: 'Media', sounds: 'Sounds', voice: 'Voice & Audio', keybinds: 'Keybinds', desktop: 'Desktop app', overlay: 'Overlay', storage: 'Storage', language: 'Language', messages: 'Chat & Messages', security: 'Security', social: 'Friends & Social', access: 'Accessibility' };
  const desktopApp = typeof window !== 'undefined' && !!window.nebulaDesktop;

  async function useSaved(id) {
    if (id === ui.me?.id) return;
    try {
      ui.userSettings = false;
      await switchAccount(id);
    } catch (err) {
      toast(err.message);
    }
  }
  let accountDialog = $state('');
  let accountBusy = $state(false);
  let deletePassword = $state('');
  let showPw = $state(false);
  let draftUser = $state('');
  let nameStatus = $state('');
  let nameClean = $state('');
  let draftEmail = $state('');
  let emailPassword = $state('');
  let currentPassword = $state('');
  let nextPassword = $state('');
  let confirmPassword = $state('');
  let securityOpen = $state(false);
  let accountStatusOpen = $state(false);
  const accountStatuses = [
    { id: 'online', label: 'Online' },
    { id: 'idle', label: 'Idle' },
    { id: 'dnd', label: 'Do Not Disturb' },
    { id: 'offline', label: 'Invisible' },
  ];
  const accountStatus = $derived.by(() => {
    const choice = ui.me?.statusChoice || ui.me?.status;
    return accountStatuses.find((row) => row.id === choice) || accountStatuses[0];
  });
  async function pickAccountStatus(id) {
    accountStatusOpen = false;
    if (!ui.me || accountStatus.id === id) return;
    const previous = ui.me.statusChoice || ui.me.status || 'online';
    ui.me = { ...ui.me, statusChoice: id };
    try {
      await saveStatus(id);
    } catch (err) {
      if (ui.me) ui.me = { ...ui.me, statusChoice: previous };
      toast(err.message || t('Could not update status'));
    }
  }
  let lookOpen = $state('');
  let accentSlot = $state(0);
  let nameSlot = $state(0);

  function cleanName(value) {
    return String(value || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32);
  }

  const nameMessage = $derived(
    nameStatus === 'available' ? (nameClean && nameClean !== draftUser.trim().toLowerCase() ? t('That username is available as {name}.').replace('{name}', nameClean) : t('That username is available.'))
    : nameStatus === 'taken' ? t('That username is taken.')
    : nameStatus === 'yours' ? t('This is your current username.')
    : nameStatus === 'checking' ? t('Checking that username…')
    : nameStatus === 'period' ? t('Usernames cannot include a period.')
    : nameStatus === 'invalid' ? t('Use letters, numbers, or underscores.')
    : nameStatus === 'reserved' ? t('That username is reserved.')
    : ''
  );
  const nameReady = $derived(nameStatus === 'available' || nameStatus === 'yours');

  async function downloadData() {
    try {
      const [me, friends] = await Promise.all([
        api('/api/me'),
        api('/api/friends'),
      ]);
      const blob = new Blob([JSON.stringify({ user: me.user, friends: friends.friends, blocked: friends.blocked, savedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'nebula-data.json';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) { toast(err.message); }
  }

  function openAccount(kind) {
    accountDialog = kind;
    draftUser = ui.me?.username || '';
    nameClean = cleanName(draftUser);
    nameStatus = nameClean ? 'yours' : 'invalid';
    draftEmail = ui.me?.email || '';
    emailPassword = '';
    currentPassword = '';
    nextPassword = '';
    confirmPassword = '';
    showPw = false;
  }

  async function saveUsername() {
    const username = cleanName(draftUser);
    if (String(draftUser || '').includes('.')) return toast(t('Usernames cannot include a period.'));
    if (!username) return toast(t('Username required'));
    if (nameStatus === 'taken') return toast(t('That username is taken'));
    if (nameStatus === 'reserved') return toast(t('That username is reserved'));
    if (nameStatus === 'period' || nameStatus === 'invalid') return toast(t('Use letters, numbers, or underscores.'));
    if (nameStatus === 'checking') return;
    accountBusy = true;
    try {
      await saveMe({ username });
      form.username = ui.me?.username || username;
      accountDialog = '';
      toast(t('Username updated'));
    } catch (err) {
      toast(err.message);
    } finally {
      accountBusy = false;
    }
  }

  async function saveEmail() {
    accountBusy = true;
    try {
      const email = String(draftEmail || '').trim().toLowerCase();
      const vault = ui.me?.id ? loadVault(ui.me.id) : null;
      const seal = vault?.master && email.includes('@') ? await sealText(vault.master, email) : '';
      const data = await api('/api/me/email', { method: 'POST', body: { email, password: emailPassword, seal } });
      ui.me = { ...ui.me, ...data.user, email };
      accountDialog = '';
      toast(t('Sign-in email updated'));
    } catch (err) {
      toast(err.message);
    } finally {
      accountBusy = false;
    }
  }

  async function deleteAccount() {
    accountBusy = true;
    try {
      await api('/api/me/delete', { method: 'POST', body: { password: deletePassword } });
      accountDialog = '';
      deletePassword = '';
      logout();
    } catch (err) {
      toast(err.message);
    } finally {
      accountBusy = false;
    }
  }

  async function savePassword() {
    accountBusy = true;
    try {
      await api('/api/me/password', { method: 'POST', body: { current: currentPassword, next: nextPassword, confirm: confirmPassword } });
      const kept = loadSecret(ui.me?.id);
      if (kept && (ui.me?.recovery === 'code' || ui.me?.recovery === 'pass')) {
        await saveRecovery(kept, ui.me.recovery, nextPassword);
      }
      accountDialog = '';
      toast(t('Password updated'));
    } catch (err) {
      toast(err.message);
    } finally {
      accountBusy = false;
    }
  }

  const messageOptions = [
    { value: 'everyone', label: 'Everyone' },
    { value: 'servers', label: 'People in my servers and friends' },
    { value: 'friends', label: 'Friends' },
  ];
  const groupOptions = [
    { value: 'everyone', label: 'Everyone' },
    { value: 'mutual', label: 'Friends of friends' },
    { value: 'friends', label: 'Friends' },
    { value: 'nobody', label: 'Nobody' },
  ];
  const callOptions = [
    { value: 'everyone', label: 'Everyone' },
    { value: 'servers', label: 'People in my servers and friends' },
    { value: 'friends', label: 'Friends' },
    { value: 'nobody', label: 'Nobody' },
  ];
  const shareOptions = callOptions;

  async function setPrivacy(body, ok) {
    try {
      const data = await api('/api/me', { method: 'PATCH', body });
      ui.me = { ...ui.me, ...(data.user || {}), ...body };
      if (ok) toast(t(ok));
    } catch (err) {
      toast(err.message);
    }
  }
  let portalOpen = $state(false);
  let profilePart = $state('looks');
  let lookTab = $state('profile');
  const page = $derived(ui.userPage === 'look' || ui.userPage === 'privacy' || !ui.userPage ? 'profile' : ui.userPage === 'advanced' ? 'developer' : ui.userPage === 'notify' ? 'sounds' : ui.userPage === 'alerts' || ui.userPage === 'messages' ? 'access' : ui.userPage === 'social' ? 'security' : ui.userPage === 'data' ? 'account' : ui.userPage);
  $effect(() => {
    if (page !== 'account') {
      securityOpen = false;
      recoverOpen = false;
    }
    if (page !== 'profile') lookOpen = '';
    if (page !== 'developer' && page !== 'devdocs') portalOpen = false;
    if (page === 'admin' && ui.me?.canAdmin) {
      api('/api/staff/reports').then((data) => { ui.staffReports = data.reports || []; }).catch(() => {});
    }
  });
  $effect(() => {
    if (accountDialog !== 'username') return;
    const typed = draftUser;
    const clean = cleanName(typed);
    nameClean = clean;
    if (String(typed || '').includes('.')) {
      nameStatus = 'period';
      return;
    }
    if (!clean) {
      nameStatus = 'invalid';
      return;
    }
    if (clean === (ui.me?.username || '')) {
      nameStatus = 'yours';
      return;
    }
    if (clean.endsWith('_bot')) {
      nameStatus = 'reserved';
      return;
    }
    nameStatus = 'checking';
    let cancel = false;
    const timer = setTimeout(async () => {
      try {
        const data = await api('/api/username-available?name=' + encodeURIComponent(clean));
        if (cancel) return;
        nameClean = data.username || clean;
        nameStatus = data.reason || (data.available ? 'available' : 'taken');
      } catch {
        if (!cancel) nameStatus = 'invalid';
      }
    }, 280);
    return () => {
      cancel = true;
      clearTimeout(timer);
    };
  });
  let form = $state({
    username: ui.me?.username || '',
    aliases: Array.isArray(ui.me?.aliases) ? [...ui.me.aliases] : [],
    displayName: ui.me?.displayName || '',
    pronouns: ui.me?.pronouns || '',
    birthday: ui.me?.birthday || '',
    showZodiac: ui.me?.showZodiac !== false,
    location: ui.me?.location || '',
    languages: Array.isArray(ui.me?.languages) ? ui.me.languages.join(', ') : (ui.me?.languages || ''),
    website: ui.me?.website || '',
    occupation: ui.me?.occupation || '',
    relationship: ui.me?.relationship || '',
    shownBadges: Array.isArray(ui.me?.shownBadges) ? [...ui.me.shownBadges] : null,
    showcaseServerId: ui.me?.showcaseServerId || '',
    showcaseBadge: ui.me?.showcaseBadge || '',
    customStatus: ui.me?.customStatus || '',
    avatarColor: ui.me?.avatarColor || '#7c6af7',
    accentColor: ui.me?.accentColor || '#7c6af7',
    avatarUrl: ui.me?.avatarUrl || '',
    bannerUrl: ui.me?.bannerUrl || '',
    bannerPos: {
      x: Number.isFinite(Number(ui.me?.bannerPos?.x)) ? Math.max(0, Math.min(100, Number(ui.me.bannerPos.x))) : 50,
      y: Number.isFinite(Number(ui.me?.bannerPos?.y)) ? Math.max(0, Math.min(100, Number(ui.me.bannerPos.y))) : 50,
    },
    nameEffect: ui.me?.nameEffect || '',
    profileEffect: ['snow', 'rain', 'blossoms', 'fireflies', 'hearts', 'bubbles', 'leaves'].includes(ui.me?.profileEffect) ? ui.me.profileEffect : '',
    nameFont: ['serif', 'mono', 'round', 'script', 'display'].includes(ui.me?.nameFont) ? ui.me.nameFont : '',
    profileStyle: ['solid', 'glow', 'rainbow'].includes(ui.me?.profileStyle) ? ui.me.profileStyle : 'gradient',
    nameColors: Array.isArray(ui.me?.nameColors) && ui.me.nameColors.length ? [...ui.me.nameColors] : ['#5ce1ff', '#7c6af7'],
    profileColors: Array.isArray(ui.me?.profileColors) && ui.me.profileColors.length >= 2 ? [...ui.me.profileColors] : ['#7c3aed', '#c084fc'],
    songUrl: ui.me?.songUrl || '',
    songStart: ui.me?.songStart ? formatStamp(ui.me.songStart) : '',
    songAutoplay: !!ui.me?.songAutoplay,
    timezone: followsDevice(ui.me) ? '' : (ui.me?.timezone || ''),
  });

  const fonts = [
    ['', 'Default', 'Outfit, sans-serif'],
    ['serif', 'Serif', 'Fraunces, Georgia, serif'],
    ['mono', 'Mono', '"JetBrains Mono", ui-monospace, monospace'],
    ['round', 'Round', 'Nunito, sans-serif'],
    ['script', 'Script', 'Caveat, cursive'],
    ['display', 'Display', 'Bungee, sans-serif'],
  ];
  const effects = [
    ['', 'Plain'],
    ['glow', 'Glow'],
    ['gradient', 'Gradient'],
    ['rainbow', 'Rainbow'],
    ['glitch', 'Glitch'],
    ['sparkle', 'Sparkle'],
  ];
  const cardEffects = [
    ['snow', 'Snow'],
    ['rain', 'Rain'],
    ['blossoms', 'Blossoms'],
    ['fireflies', 'Fireflies'],
    ['hearts', 'Hearts'],
    ['bubbles', 'Bubbles'],
    ['leaves', 'Leaves'],
  ];

  let aboutDraft = $state(ui.me?.aboutMe || '');
  const startingBirthday = parseBirthday(ui.me?.birthday);
  let birthMonth = $state(startingBirthday ? String(startingBirthday.month).padStart(2, '0') : '');
  let birthDay = $state(startingBirthday ? String(startingBirthday.day).padStart(2, '0') : '');
  let birthYear = $state(startingBirthday?.year ? String(startingBirthday.year) : '');
  const birthdayDays = $derived.by(() => {
    const month = Number(birthMonth);
    const year = Number(birthYear) || 2000;
    const count = month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 31;
    return Array.from({ length: count }, (_, index) => index + 1);
  });
  const monthOptions = $derived([{ value: '', label: 'Month' }, ...Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1).padStart(2, '0'),
    label: new Date(Date.UTC(2000, index, 1)).toLocaleString(locale.code, { month: 'long', timeZone: 'UTC' }),
  }))]);
  const dayOptions = $derived([{ value: '', label: 'Day' }, ...birthdayDays.map((day) => ({ value: String(day).padStart(2, '0'), label: String(day) }))]);
  const thisYear = new Date().getFullYear();
  const yearOptions = [{ value: '', label: 'Year' }, ...Array.from({ length: thisYear - 1899 }, (_, index) => {
    const year = String(thisYear - index);
    return { value: year, label: year };
  })];
  const relationshipOptions = RELATIONSHIP_OPTIONS.map(([value, label]) => ({ value, label }));

  function dayLimit(month, year) {
    const monthNum = Number(month);
    if (!monthNum) return 31;
    return new Date(Date.UTC(Number(year) || 2000, monthNum, 0)).getUTCDate();
  }

  function syncBirthday() {
    if (!birthMonth || !birthDay) {
      form.birthday = '';
      return;
    }
    const stamp = birthYear ? birthYear + '-' + birthMonth + '-' + birthDay : birthMonth + '-' + birthDay;
    form.birthday = parseBirthday(stamp) ? stamp : '';
  }

  function setBirthMonth(value) {
    birthMonth = value;
    if (Number(birthDay) > dayLimit(birthMonth, birthYear)) birthDay = '';
    syncBirthday();
  }

  function setBirthDay(value) {
    birthDay = value;
    syncBirthday();
  }

  function setBirthYear(value) {
    birthYear = value;
    if (Number(birthDay) > dayLimit(birthMonth, birthYear)) birthDay = '';
    syncBirthday();
  }
  const birthPreview = $derived(birthdayParts(form.birthday));
  function birthLine(value) {
    const parsed = parseBirthday(value);
    if (!parsed) return '';
    const monthName = new Date(Date.UTC(parsed.year || 2000, parsed.month - 1, parsed.day)).toLocaleString(locale.code, { month: 'short', timeZone: 'UTC' });
    let line = monthName + ' ' + parsed.day;
    if (parsed.year) {
      const age = birthdayAge(value);
      const years = age === 1 ? t('1 year old') : (age + ' ' + t('years old'));
      line += ', ' + parsed.year + ' - ' + years;
    }
    return line;
  }
  const statusColor = { online: '#3ecf8e', idle: '#f0b429', dnd: '#f06a6a', offline: '#8b8e98' };

  function joinedLabel(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString(locale.code, { month: 'long', day: 'numeric', year: 'numeric' });
  }
  let savedUrl = { avatarUrl: '', bannerUrl: '' };
  const inflight = { avatarUrl: null, bannerUrl: null };
  const pictureTicket = { avatarUrl: 0, bannerUrl: 0 };
  let pictureNote = $state('');

  function paintPicture(field, url) {
    if (ui.me) ui.me = { ...ui.me, [field]: url };
    ui.members = ui.members.map((m) => (m.id === ui.me?.id ? { ...m, [field]: url } : m));
    if (ui.popout?.user?.id === ui.me?.id) {
      ui.popout = { ...ui.popout, user: { ...ui.popout.user, [field]: url } };
    }
  }

  function paintBannerPos(pos) {
    form.bannerPos = pos;
    if (ui.me) ui.me = { ...ui.me, bannerPos: pos };
    ui.members = ui.members.map((m) => (m.id === ui.me?.id ? { ...m, bannerPos: pos } : m));
    if (ui.popout?.user?.id === ui.me?.id) {
      ui.popout = { ...ui.popout, user: { ...ui.popout.user, bannerPos: pos } };
    }
    if (ui.dmUser?.id === ui.me?.id) ui.dmUser = { ...ui.dmUser, bannerPos: pos };
  }

  function clampAxis(value) {
    const num = Number(value);
    if (!Number.isFinite(num)) return 50;
    return Math.max(0, Math.min(100, Math.round(num)));
  }

  function startBannerDrag(event) {
    if (!form.bannerUrl || event.button > 0) return;
    const frame = event.currentTarget;
    const img = frame.querySelector('img, video');
    const natW = img && (img.naturalWidth || img.videoWidth);
    const natH = img && (img.naturalHeight || img.videoHeight);
    if (!img || !natW || !natH) return;
    const box = frame.getBoundingClientRect();
    const layout = bannerLayout(box.width, box.height, natW, natH);
    const extraX = layout.extraX;
    const extraY = layout.extraY;
    if (extraX < 2 && extraY < 2) return;
    event.preventDefault();
    const origin = { x: clampAxis(form.bannerPos?.x), y: clampAxis(form.bannerPos?.y) };
    const startX = event.clientX;
    const startY = event.clientY;
    frame.setPointerCapture?.(event.pointerId);
    const move = (e) => {
      paintBannerPos({
        x: extraX > 2 ? clampAxis(origin.x - ((e.clientX - startX) / extraX) * 100) : origin.x,
        y: extraY > 2 ? clampAxis(origin.y - ((e.clientY - startY) / extraY) * 100) : origin.y,
      });
    };
    const up = () => {
      frame.removeEventListener('pointermove', move);
      frame.removeEventListener('pointerup', up);
      frame.removeEventListener('pointercancel', up);
      queueBannerSave();
    };
    frame.addEventListener('pointermove', move);
    frame.addEventListener('pointerup', up);
    frame.addEventListener('pointercancel', up);
  }

  let bannerSave = 0;
  function queueBannerSave() {
    clearTimeout(bannerSave);
    bannerSave = setTimeout(() => {
      const pos = { x: clampAxis(form.bannerPos?.x), y: clampAxis(form.bannerPos?.y) };
      api('/api/me', { method: 'PATCH', body: { bannerPos: pos } }).catch((err) => toast(err.message || 'Could not save the banner position'));
    }, 250);
  }

  function nudgeBanner(event) {
    if (!form.bannerUrl) return;
    const step = event.shiftKey ? 12 : 4;
    const pos = { x: clampAxis(form.bannerPos?.x), y: clampAxis(form.bannerPos?.y) };
    if (event.key === 'ArrowLeft') pos.x = clampAxis(pos.x - step);
    else if (event.key === 'ArrowRight') pos.x = clampAxis(pos.x + step);
    else if (event.key === 'ArrowUp') pos.y = clampAxis(pos.y - step);
    else if (event.key === 'ArrowDown') pos.y = clampAxis(pos.y + step);
    else return;
    event.preventDefault();
    paintBannerPos(pos);
    queueBannerSave();
  }

  function openPicture(kind) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/gif,image/png,image/jpeg,image/webp,video/mp4,.gif,.mp4';
    input.style.cssText = 'position:fixed;left:-1000px;top:0;width:1px;height:1px;opacity:0';
    let settled = false;
    const close = () => {
      if (settled) return;
      settled = true;
      input.remove();
    };
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      close();
      if (file) upload(file, kind);
    });
    input.addEventListener('cancel', close);
    document.body.appendChild(input);
    input.click();
  }

  async function upload(file, kind, input) {
    const field = kind === 'banner' ? 'bannerUrl' : 'avatarUrl';
    const label = kind === 'banner' ? 'Banner' : 'Profile picture';
    if (!file) return;
    const previous = String(form[field] || '');
    const ticket = ++pictureTicket[field];
    const isGif = /image\/gif/i.test(file.type) || /\.gif$/i.test(file.name || '');
    const isVideo = /video\/mp4/i.test(file.type) || /\.mp4$/i.test(file.name || '');
    const heavy = kind === 'banner' && (isGif || isVideo || file.size > 1024 * 1024);
    const preview = URL.createObjectURL(file);
    if (heavy) {
      pictureNote = t('Adding banner, please wait');
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (ticket !== pictureTicket[field]) {
        URL.revokeObjectURL(preview);
        return;
      }
    } else if (kind === 'banner') {
      pictureNote = '';
    }
    form[field] = preview;
    paintPicture(field, preview);
    const job = (async () => {
      let body = file;
      if (isVideo && file.size > 25 * 1024 * 1024) throw new Error('Videos can be up to 25 MB');
      if (isVideo) {
        body = file;
      } else if (isGif && kind !== 'banner') {
        body = await shrinkGif(file, { max: 160, frames: 12, colors: 32 });
      } else if (!isGif && file.size > 600 * 1024) {
        const small = await fileToDataUrl(file, {
          maxW: kind === 'banner' ? 960 : 512,
          maxH: kind === 'banner' ? 540 : 512,
          quality: 0.78,
        });
        body = await (await fetch(small)).blob();
      }
      const data = await api('/api/upload?slot=' + kind, {
        method: 'POST',
        body,
        headers: { 'Content-Type': body.type || file.type || 'application/octet-stream' },
      });
      if (!data.url) throw new Error('The picture did not save');
      if (ticket !== pictureTicket[field]) return;
      pinMedia(data.url, isVideo || isGif ? file : body);
      const placed = kind === 'banner' ? { x: 50, y: 50 } : null;
      if (placed) paintBannerPos(placed);
      if (!data.user || data.user[field] !== data.url || placed) {
        await api('/api/me', { method: 'PATCH', body: placed ? { [field]: data.url, bannerPos: placed } : { [field]: data.url } });
      }
      if (ticket !== pictureTicket[field]) return;
      savedUrl[field] = data.url;
      form[field] = data.url;
      paintPicture(field, data.url);
      if (ticket === pictureTicket[field]) pictureNote = '';
      toast(label + ' added');
    })().catch((err) => {
      if (ticket !== pictureTicket[field]) return;
      savedUrl[field] = '';
      const back = previous.startsWith('blob:') ? '' : previous;
      form[field] = back;
      paintPicture(field, back);
      pictureNote = '';
      toast(err.message || 'Could not upload that picture');
    });
    inflight[field] = job;
    try {
      await job;
    } finally {
      if (inflight[field] === job) inflight[field] = null;
      if (input) input.value = '';
    }
  }

  async function clearPicture(kind) {
    const field = kind === 'banner' ? 'bannerUrl' : 'avatarUrl';
    form[field] = '';
    savedUrl[field] = '';
    paintPicture(field, '');
    const body = { [field]: '' };
    if (kind === 'banner') {
      paintBannerPos({ x: 50, y: 50 });
      body.bannerPos = { x: 50, y: 50 };
    }
    try {
      await api('/api/me', { method: 'PATCH', body });
    } catch (err) { toast(err.message); }
  }

  const badgeNames = { early: 'Early Supporter', staff: 'Nebula staff', developer: 'Developer' };

  function badgeOn(id) {
    if (!Array.isArray(form.shownBadges)) return ownedBadges(ui.me).includes(id);
    return form.shownBadges.includes(id);
  }

  function toggleBadge(id) {
    const current = Array.isArray(form.shownBadges) ? [...form.shownBadges] : ownedBadges(ui.me);
    form.shownBadges = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
  }

  const showcaseChoice = $derived((ui.me?.tagChoices || []).find((choice) => choice.serverId === form.showcaseServerId) || null);
  const aliasNames = $derived(form.aliases.map((name) => String(name || '').trim()).filter(Boolean));
  const aliasLabel = $derived(aliasNames.length ? (aliasNames.length === 1 ? '@' + aliasNames[0] : aliasNames.length + ' ' + t('aliases')) : t('Add'));
  const aboutLabel = $derived(String(aboutDraft || '').trim() ? t('Added') : t('Add'));
  const shownCount = $derived(ownedBadges(ui.me).filter((id) => badgeOn(id)).length);
  const badgeLabel = $derived(ownedBadges(ui.me).length ? (shownCount ? shownCount + ' on' : 'Off') : 'None');
  const showcaseLabel = $derived(form.showcaseBadge ? badgeNames[form.showcaseBadge] : 'None');
  const roleLabel = $derived(showcaseChoice?.name || 'None');
  const songLabel = $derived(String(form.songUrl || '').trim() ? (form.songAutoplay ? t('Plays on open') : t('Saved')) : t('Add'));
  function setNameColor(index, value) {
    const next = [...(form.nameColors || ['#5ce1ff', '#7c6af7'])];
    next[index] = value;
    form.nameColors = next;
  }

  const appAccents = ['#ff4f9a', '#c026d3', '#a855f7', '#3b82f6', '#22d3ee', '#22c55e', '#eab308', '#f97316', '#ef4444'];
  const themeGroups = [
    { title: 'Buttons', note: 'Each kind of button keeps its own color.', rows: [
      ['button', 'Primary', 'Save, create, and other filled buttons'],
      ['secondary', 'Secondary', 'The plain buttons'],
      ['danger', 'Danger', 'Delete and other warning buttons'],
    ]},
    { title: 'Menus', note: 'The fill inside a menu, and the line around it.', rows: [
      ['menu', 'Fill', 'Dropdowns, sheets, and settings'],
      ['outline', 'Outline', 'The line around menus and panels'],
    ]},
    { title: 'Voice messages', note: 'The play button and the pill on a voice clip.', rows: [
      ['voice', 'Voice message', 'No longer locked to purple'],
    ]},
    { title: 'Messages', note: 'The bars on a message you are replying to, and on one that mentions you.', rows: [
      ['highlight', 'Highlight bar', 'The bar when you reply to a message or jump to one'],
      ['mention', 'Mention bar', 'The bar on a message that mentions you'],
    ]},
    { title: 'Text', note: 'What you read in the app.', rows: [
      ['text', 'Text', 'Names, messages, and labels'],
      ['muted', 'Secondary text', 'Hints and quieter lines'],
    ]},
    { title: 'Panels', note: 'Each column can be its own color.', rows: [
      ['rail', 'Left rail', 'Messages, Friends, Servers'],
      ['side', 'Channel list', 'The list beside the chat'],
      ['chat', 'Chat', 'The message column'],
      ['members', 'Member list', 'The people on the right'],
    ]},
  ];
  const textSizes = [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']];

  function setThemeColor(key, value) {
    const next = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '';
    setLook({ paint: 'custom', colors: { ...look.colors, [key]: next } });
  }

  let themeName = $state('');
  let shareUrl = $state('');

  function maskEmail(value) {
    const email = String(value || '').trim();
    const at = email.indexOf('@');
    if (at <= 0) return email ? email : t('No email yet');
    return email.slice(0, 1) + '***' + email.slice(at);
  }

  function themeChips(pack) {
    const colors = [];
    if (pack?.accent) colors.push(pack.accent);
    if (pack?.paint === 'one' && pack.one) colors.push(pack.one);
    for (const hex of Object.values(pack?.colors || {})) {
      if (hex && !colors.includes(hex)) colors.push(hex);
      if (colors.length >= 5) break;
    }
    return colors;
  }

  function makeTheme() {
    try {
      const row = createTheme(themeName);
      themeName = '';
      toast('Saved ' + row.name);
    } catch (err) {
      toast(err.message || 'Could not save that theme');
    }
  }

  async function shareTheme(source) {
    const url = themeShareLink(source || themeName);
    if (!url) {
      toast('Could not make a link for that theme');
      return;
    }
    shareUrl = url;
    try {
      await navigator.clipboard.writeText(url);
      toast('Theme link copied');
    } catch {
      toast('Copy the link below');
    }
  }

  function applySaved(row) {
    try {
      useTheme(row);
      toast(row.name + ' is on');
    } catch (err) {
      toast(err.message || 'Could not use that theme');
    }
  }

  function resetThemeColors() {
    setLook({
      paint: 'theme',
      textSize: 'normal',
      colors: { button: '', secondary: '', danger: '', menu: '', outline: '', voice: '', highlight: '', mention: '', text: '', muted: '', rail: '', side: '', chat: '', members: '' },
    });
  }

  const defaultWalls = [
    { id: '', label: 'Space', src: './space.png?v=4' },
    { id: 'night', label: 'Night', src: './night.png?v=4' },
    { id: 'horizon', label: 'Horizon', src: './horizon.png?v=5' },
  ];

  function wallOn(id) {
    const current = look.background || '';
    if (current === 'idb' || current.startsWith('data:')) return false;
    return current === id;
  }

  function wallNote() {
    if (look.background === 'idb' || String(look.background || '').startsWith('data:')) return wall.video ? t('Your video sits behind the panels.') : t('Your picture sits behind the panels.');
    if (look.background === 'night') return t('Night sits behind the panels.');
    if (look.background === 'horizon') return t('Horizon sits behind the panels.');
    return t('Space sits behind the panels.');
  }

  function pickWallpaper() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,video/mp4,video/webm';
    input.style.cssText = 'position:fixed;left:-1000px;top:0;width:1px;height:1px;opacity:0';
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return;
      try {
        await saveWallpaper(file);
      } catch (err) {
        toast(err.message || 'Could not use that file');
      }
    });
    input.addEventListener('cancel', () => input.remove());
    document.body.appendChild(input);
    input.click();
  }

  const accentPresets = [
    '#c026d3', '#ec4899', '#3b82f6', '#22d3ee', '#22c55e', '#eab308', '#f97316', '#ef4444',
    '#d8b4fe', '#818cf8', '#67e8f9', '#86efac', '#2dd4bf', '#fbbf24', '#fb923c', '#fb7185',
  ];

  function sameHex(a, b) {
    return String(a || '').toLowerCase() === String(b || '').toLowerCase();
  }

  function setProfileColor(index, value) {
    const next = [...(form.profileColors || ['#7c3aed', '#c084fc'])];
    next[index] = value;
    form.profileColors = next;
    if (index === 0) form.accentColor = value;
  }

  let rgbText = $state('rgb(124, 58, 237)');
  let rgbFocus = $state(false);

  function hexToRgbCode(value) {
    let raw = String(value || '').trim().replace('#', '');
    if (raw.length === 3) raw = raw.split('').map((part) => part + part).join('');
    if (!/^[0-9a-fA-F]{6}$/.test(raw)) return '';
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return 'rgb(' + r + ', ' + g + ', ' + b + ')';
  }

  function parseColorCode(text) {
    const raw = String(text || '').trim();
    const rgb = raw.match(/^rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})/i)
      || raw.match(/^(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})$/);
    if (rgb) {
      const nums = [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
      if (nums.some((n) => n > 255)) return '';
      return '#' + nums.map((n) => n.toString(16).padStart(2, '0')).join('');
    }
    let hex = raw.replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(hex)) hex = hex.split('').map((part) => part + part).join('');
    if (/^[0-9a-fA-F]{6}$/.test(hex)) return '#' + hex.toLowerCase();
    return '';
  }

  async function copyRgb() {
    try {
      await navigator.clipboard.writeText(rgbText);
      toast('Copied');
    } catch {
      toast('Could not copy');
    }
  }

  function resetLook() {
    form.profileStyle = ['solid', 'glow', 'rainbow'].includes(ui.me?.profileStyle) ? ui.me.profileStyle : 'gradient';
    form.profileColors = Array.isArray(ui.me?.profileColors) && ui.me.profileColors.length >= 2 ? [...ui.me.profileColors] : ['#7c3aed', '#c084fc'];
    form.accentColor = form.profileColors[0];
    form.nameEffect = ui.me?.nameEffect || '';
    form.profileEffect = cardEffects.some(([id]) => id === ui.me?.profileEffect) ? ui.me.profileEffect : '';
    form.nameFont = ['serif', 'mono', 'round', 'script', 'display'].includes(ui.me?.nameFont) ? ui.me.nameFont : '';
    form.nameColors = Array.isArray(ui.me?.nameColors) && ui.me.nameColors.length ? [...ui.me.nameColors] : ['#5ce1ff', '#7c6af7'];
    accentSlot = 0;
    nameSlot = 0;
  }

  function commitRgb() {
    const next = parseColorCode(rgbText);
    const slot = form.profileStyle === 'solid' ? 0 : accentSlot;
    if (!next) {
      rgbText = hexToRgbCode(form.profileColors[slot] || '#7c3aed');
      toast('Use an RGB code like rgb(192, 38, 211)');
      return;
    }
    setProfileColor(slot, next);
    rgbText = hexToRgbCode(next);
  }

  $effect(() => {
    const slot = form.profileStyle === 'solid' ? 0 : accentSlot;
    const current = form.profileColors[slot] || '#7c3aed';
    if (!rgbFocus) rgbText = hexToRgbCode(current) || rgbText;
  });

  function setAllBadges(on) {
    form.shownBadges = on ? [...ownedBadges(ui.me)] : [];
  }

  function togglePanel(id) {
    lookOpen = lookOpen === id ? '' : id;
  }

  function addAlias() {
    if (form.aliases.length >= 10) return;
    form.aliases = [...form.aliases, ''];
  }

  function setAlias(index, value) {
    form.aliases = form.aliases.map((item, i) => i === index ? value : item);
  }

  function removeAlias(index) {
    form.aliases = form.aliases.filter((_, i) => i !== index);
  }

  async function save() {
    try {
      await Promise.all([inflight.avatarUrl, inflight.bannerUrl].filter(Boolean));
      const songUrl = String(form.songUrl || '').trim();
      if (songUrl && !parseSong(songUrl)) {
        toast('Use a YouTube link');
        return;
      }
      if ((birthMonth || birthDay || birthYear) && !parseBirthday(form.birthday)) {
        toast('Pick a birthday that has already happened.');
        return;
      }
      const autoZone = !form.timezone;
      const body = { ...form, aboutMe: aboutDraft, songUrl, songStart: parseStamp(form.songStart), timezone: autoZone ? deviceZone() : form.timezone, timezoneAuto: autoZone };
      for (const field of ['avatarUrl', 'bannerUrl']) {
        if (String(body[field] || '').startsWith('blob:')) body[field] = savedUrl[field] || '';
      }
      await saveMe(body);
      form.aliases = Array.isArray(ui.me?.aliases) ? [...ui.me.aliases] : [];
    } catch (err) { toast(err.message); }
  }
</script>

<div class="overlay" role="presentation" onclick={() => (ui.userSettings = false)}>
  <div class="settings" class:portal-mode={(page === 'developer' && portalOpen) || page === 'devdocs'} role="dialog" onclick={(e) => e.stopPropagation()}>
    <aside class="set-nav">
      <div class="set-user">
        <Avatar user={ui.me} size={36} />
        <div>
          <strong>{ui.me?.displayName || ui.me?.username}</strong>
          <span>@{ui.me?.username}</span>
        </div>
      </div>
      <div class="group">{t('User settings')}</div>
      <button class:on={page === 'account'} onclick={() => { ui.userPage = 'account'; recoverOpen = false; }}><Shield size={16} /> {t('Account')}</button>
      <button class:on={page === 'profile'} onclick={() => { ui.userPage = 'profile'; profilePart = 'looks'; lookOpen = ''; }}><User size={16} /> {t('Profile')}</button>
      {#if page === 'profile'}
        <div class="profile-subs">
          {#each [['looks', 'Looks'], ['about', 'About'], ['privacy', 'Privacy']] as [id, label]}
            <button type="button" class:on={profilePart === id} onclick={() => { profilePart = id; lookOpen = ''; }}>{t(label)}</button>
          {/each}
        </div>
      {/if}
      <button class:on={page === 'media'} onclick={() => (ui.userPage = 'media')}><Images size={16} /> {t('Media')}</button>
      <button class:on={page === 'theme'} onclick={() => (ui.userPage = 'theme')}><Sparkles size={16} /> {t('Theme')}</button>
      <button class:on={page === 'language'} onclick={() => (ui.userPage = 'language')}><Languages size={16} /> {t('Language')}</button>
      <div class="group">{t('Preferences')}</div>
      <button class:on={page === 'security'} onclick={() => (ui.userPage = 'security')}><Shield size={16} /> {t('Security')}</button>
      <button class:on={page === 'access'} onclick={() => (ui.userPage = 'access')}><Accessibility size={16} /> {t('Accessibility')}</button>
      <button class:on={page === 'sounds'} onclick={() => (ui.userPage = 'sounds')}><Volume2 size={16} /> {t('Sounds')}</button>
      <button class:on={page === 'voice'} onclick={() => (ui.userPage = 'voice')}><Headphones size={16} /> {t('Voice & Audio')}</button>
      <button class:on={page === 'keybinds'} onclick={() => (ui.userPage = 'keybinds')}><Keyboard size={16} /> {t('Keybinds')}</button>
      {#if desktopApp}
        <button class:on={page === 'storage'} onclick={() => (ui.userPage = 'storage')}><HardDrive size={16} /> {t('Storage')}</button>
        <button class:on={page === 'overlay'} onclick={() => (ui.userPage = 'overlay')}><Layers size={16} /> {t('Overlay')}</button>
        <button class:on={page === 'desktop'} onclick={() => (ui.userPage = 'desktop')}><Monitor size={16} /> {t('Desktop app')}</button>
      {/if}
      <button class:on={page === 'developer' || page === 'devdocs'} onclick={() => { portalOpen = false; ui.userPage = 'developer'; }}><Code size={16} /> {t('Developer')}</button>
      {#if ui.me?.canAdmin}
        <div class="group">{t('Nebula staff')}</div>
        <button class:on={page === 'admin'} onclick={() => (ui.userPage = 'admin')}><Flag size={16} /> {t('Admin')}</button>
      {/if}
      <div class="group">{t('Account')}</div>
      <button class:on={page === 'accounts'} onclick={() => (ui.userPage = 'accounts')}><Users size={16} /> {t('Switch accounts')}</button>
      <button class="danger set-logout" onclick={logout}>{t('Sign out')}</button>
    </aside>
    <div class="set-main" class:look-main={page === 'profile' || page === 'theme'} class:media-main={page === 'media' || page === 'storage'}>
      <div class="set-head">
        {#if page === 'profile' && lookOpen === 'badges'}
          <div class="look-intro">
            <button type="button" class="look-back" onclick={() => (lookOpen = '')} aria-label={t('Back to Profile')}><ChevronLeft size={18} /></button>
            <i class="look-mark"><Award size={18} /></i>
            <div>
              <h2>{t('Badges')}</h2>
              <p>{t('Choose what shows on your profile and next to your name.')}</p>
            </div>
          </div>
        {:else if page === 'account' && recoverOpen}
          <div class="look-intro">
            <button type="button" class="look-back" onclick={() => (recoverOpen = false)} aria-label={t('Back to Account')}><ChevronLeft size={18} /></button>
            <i class="look-mark"><KeyRound size={18} /></i>
            <div>
              <h2>{t('Passphrase')}</h2>
              <p>{t('The words you enter with your email and password.')}</p>
            </div>
          </div>
        {:else if page === 'media'}
          <div></div>
        {:else if page === 'theme'}
          <div class="look-intro">
            <i class="look-mark"><Sparkles size={18} /></i>
            <div>
              <h2>{t('Theme')}</h2>
              <p>{t('Colors, panels, menus, and type for the whole app.')}</p>
            </div>
          </div>
        {:else if page === 'account'}
          <div>
            <h2 class="acct-title"><Sparkles size={16} /> {t('Account')}</h2>
            <p class="set-sub">{t('Manage your account settings and preferences.')}</p>
          </div>
        {:else if page === 'profile' && profilePart === 'looks'}
          <div>
            <h2>{t('Profile')}</h2>
            <p class="set-sub">{t('Customize how you appear on Nebula.')}</p>
          </div>
        {:else}
          <div>
            <h2>{t(titles[page] || 'Settings')}</h2>
          </div>
        {/if}
        <button class="btn icon" onclick={() => (ui.userSettings = false)}><X size={18} /></button>
      </div>
      {#if page === 'language'}
        <Language />
      {:else if page === 'account' && recoverOpen}
        <section class="recover-page">
          <p class="hint">{t('You enter this with your email and password. It stays hidden until you type the account password. Passkeys are added in Security.')}</p>
          {#if revealed}
            <div class="recover-secret">{revealed}</div>
            <button type="button" class="btn sm" onclick={() => (revealed = '')}>{t('Hide')}</button>
          {/if}
          <div class="field"><label>{t('Password')}</label><input type="password" bind:value={recoverPassword} autocomplete="current-password" /></div>
          <button type="button" class="btn" disabled={recoverBusy} onclick={() => showRecovery().catch((err) => toast(err.message))}>{t('Show passphrase')}</button>
          <div class="field"><label>{t('New passphrase')}</label><input bind:value={recoverSecret} type="password" autocomplete="new-password" /></div>
          <div class="recover-actions">
            <button type="button" class="btn brand" disabled={recoverBusy} onclick={() => saveUnlock().catch((err) => toast(err.message))}>{t('Save passphrase')}</button>
          </div>
        </section>
      {:else if page === 'account'}
        <div class="acct-board">
          <div class="acct-hero">
            <div class="acct-hero-main">
              <button type="button" class="studio-face" onclick={() => openPicture('avatar')} aria-label={t('Change picture')}>
                <span class="studio-av" style="background:{form.avatarColor}">
                  {#if form.avatarUrl}<Photo url={form.avatarUrl} />{:else}{(form.displayName || form.username || '?').charAt(0).toUpperCase()}{/if}
                </span>
                <span class="studio-pen"><Pencil size={14} /></span>
              </button>
              <div class="acct-hero-id">
                <strong><Name user={{ displayName: form.displayName || form.username, username: form.username, nameEffect: form.nameEffect, nameFont: form.nameFont, nameColors: form.nameColors }} /></strong>
                <span>@{form.username}</span>
                <div class="acct-status">
                  <button type="button" class="acct-status-btn" aria-expanded={accountStatusOpen} onclick={() => (accountStatusOpen = !accountStatusOpen)}>
                    <i class="dot {accountStatus.id}"></i>
                    {t(accountStatus.label)}
                    <ChevronDown size={14} />
                  </button>
                  {#if accountStatusOpen}
                    <div class="acct-status-menu">
                      {#each accountStatuses as row (row.id)}
                        <button type="button" class:on={accountStatus.id === row.id} onclick={() => pickAccountStatus(row.id)}>
                          <i class="dot {row.id}"></i>
                          {t(row.label)}
                        </button>
                      {/each}
                    </div>
                  {/if}
                </div>
                {#if ownedBadges(ui.me).length}
                  <div class="acct-hero-badges">
                    {#each ownedBadges(ui.me).slice(0, 5) as id}
                      {#if id === 'early'}<MoonBadge />{:else if id === 'staff'}<StaffBadge rank={ui.me?.staff || ''} />{:else}<DevBadge on={true} />{/if}
                    {/each}
                  </div>
                {/if}
              </div>
            </div>
            <button type="button" class="acct-hero-banner" onclick={() => openPicture('banner')} aria-label={t('Change banner')}>
              {#if form.bannerUrl}
                <Photo url={form.bannerUrl} fill pan focus={bannerFocus(form)} />
              {:else}
                <span class="acct-hero-wash"></span>
              {/if}
              {#if pictureNote}<span class="banner-wait">{pictureNote}</span>{/if}
            </button>
          </div>
          <div class="acct-card">
            <i class="acct-ico"><AtSign size={16} /></i>
            <div>
              <strong>{t('Username')}</strong>
              <p>{t('This is your unique Nebula username.')}</p>
            </div>
            <em class="acct-side">@{ui.me?.username}</em>
            <button type="button" class="acct-edit" onclick={() => openAccount('username')}>{t('Edit')}</button>
          </div>
          <div class="acct-card">
            <i class="acct-ico"><Mail size={16} /></i>
            <div>
              <strong>{t('Email')}</strong>
              <p>
                {emailShown ? (ui.me?.email || t('No email yet')) : maskEmail(ui.me?.email)}
                {#if ui.me?.email}
                  <button type="button" class="acct-reveal" onclick={() => (emailShown = !emailShown)}>{emailShown ? t('Hide') : t('Reveal')}</button>
                {/if}
              </p>
            </div>
            <button type="button" class="acct-edit" onclick={() => openAccount('email')}>{t('Edit')}</button>
          </div>
          <div class="acct-card">
            <i class="acct-ico"><Lock size={16} /></i>
            <div>
              <strong>{t('Password')}</strong>
              <p>••••••••</p>
            </div>
            <button type="button" class="acct-edit" onclick={() => openAccount('password')}>{t('Edit')}</button>
          </div>
          <div class="acct-card">
            <i class="acct-ico"><KeyRound size={16} /></i>
            <div>
              <strong>{t('Passphrase')}</strong>
              <p>{ui.me?.recovery === 'pass' ? t('Passphrase set') : t('Not set up')}</p>
            </div>
            <button type="button" class="acct-edit" onclick={() => (recoverOpen = true)}>{t('Edit')}</button>
          </div>
          <Security bind:open={securityOpen} />
          <div class="acct-card">
            <i class="acct-ico"><Download size={16} /></i>
            <div>
              <strong>{t('Your data')}</strong>
              <p>{t('A JSON file with your profile, friends, and blocked list. It does not include your password.')}</p>
            </div>
            <button type="button" class="acct-edit accent" onclick={downloadData}><Download size={14} /> {t('Download')}</button>
          </div>
          <div class="acct-card danger">
            <i class="acct-ico"><Trash size={16} /></i>
            <div>
              <strong>{t('Delete account')}</strong>
              <p>{t('Deletes this profile, your messages, your files, and servers you alone own. Other people can no longer see them.')}</p>
            </div>
            <button type="button" class="acct-edit danger" onclick={() => { deletePassword = ''; accountDialog = 'delete'; }}><Trash size={14} /> {t('Delete')}</button>
          </div>
          <p class="acct-foot">{t('Legal')} · <a href="/terms" onclick={(event) => openLegalLink(event, 'terms')}>{t('Terms')}</a> · <a href="/guidelines" onclick={(event) => openLegalLink(event, 'guidelines')}>{t('Guidelines')}</a> · <a href="/privacy" onclick={(event) => openLegalLink(event, 'privacy')}>{t('Privacy')}</a></p>
        </div>
      {:else if page === 'accounts'}
        <section class="acct-section">
          <h3>{t('Saved on this device')}</h3>
          <div class="acct-list">
            {#each savedAccounts() as row (row.id)}
              <button type="button" class="acct-account" class:on={row.id === ui.me?.id} onclick={() => useSaved(row.id)}>
                <Avatar user={row} size={36} />
                <span>
                  <strong>{row.displayName || row.username}</strong>
                  <em>@{row.username}</em>
                </span>
                {#if row.id === ui.me?.id}<Check size={16} />{/if}
              </button>
            {/each}
            <button type="button" class="acct-account add" onclick={() => addAccount()}>
              <Plus size={18} /> {t('Add another account')}
            </button>
            <p class="hint">{savedAccounts().length} {t('of 7 accounts')}</p>
          </div>
        </section>
      {:else if page === 'developer' || page === 'devdocs'}
        <Developer docs={page === 'devdocs'} portal={portalOpen || page === 'devdocs'} onopen={() => (portalOpen = true)} />
      {:else if page === 'media'}
        <Media />
      {:else if page === 'security' || page === 'access'}
        <AppSettings {page} />
      {:else if page === 'sounds'}
        <Sounds />
      {:else if page === 'voice'}
        <VoiceAudio />
      {:else if page === 'keybinds'}
        <Keybinds />
      {:else if page === 'storage'}
        <Storage embedded />
      {:else if page === 'overlay'}
        <Overlay />
      {:else if page === 'desktop'}
        <DesktopApp />
      {:else if page === 'theme'}
        <section class="look-sec app-card">
          <h3><Sparkles size={16} class="sec-ico" /> {t('App theme')}</h3>
          <p class="look-note">{t('The colors and wallpaper of Nebula itself.')}</p>
          <div class="theme-top">
            <div>
              <strong>{t('Base')}</strong>
              <div class="seg" role="group" aria-label={t('Base')}>
                <button type="button" class:on={look.theme === 'dark'} onclick={() => setLook({ theme: 'dark' })}><Moon size={14} /> {t('Dark')}</button>
                <button type="button" class:on={look.theme === 'light'} onclick={() => setLook({ theme: 'light' })}><Sun size={14} /> {t('Light')}</button>
                <button type="button" class:on={look.theme === 'amoled'} onclick={() => setLook({ theme: 'amoled' })}><Circle size={14} /> {t('AMOLED')}</button>
              </div>
            </div>
            <div>
              <strong>{t('Accent')}</strong>
              <div class="swatches app-swatches">
                {#each appAccents as hex}
                  <button type="button" class="swatch" class:on={sameHex(look.accent, hex)} style="background:{hex}" aria-label={hex} onclick={() => setLook({ accent: hex })}></button>
                {/each}
                <label class="swatch rainbow" class:on={!appAccents.some((hex) => sameHex(look.accent, hex))} title={t('Custom accent')}>
                  <input type="color" value={look.accent} aria-label={t('Custom accent')} oninput={(e) => setLook({ accent: e.target.value })} />
                </label>
              </div>
            </div>
          </div>
          <div class="logo-row">
            <div class="copy">
              <strong>{t('Logo')}</strong>
              <em>{look.logo ? t('The planet mark uses this color.') : t('The planet mark matches your accent.')}</em>
            </div>
            <div>
              <div class="swatches app-swatches">
                {#each appAccents as hex}
                  <button type="button" class="swatch" class:on={sameHex(look.logo || look.accent, hex)} style="background:{hex}" aria-label={hex} onclick={() => setLook({ logo: hex })}></button>
                {/each}
                <label class="swatch rainbow" class:on={!!look.logo && !appAccents.some((hex) => sameHex(look.logo, hex))} title={t('Custom logo color')}>
                  <input type="color" value={look.logo || look.accent} aria-label={t('Custom logo color')} oninput={(e) => setLook({ logo: e.target.value })} />
                </label>
              </div>
              {#if look.logo}<button type="button" class="btn sm" onclick={() => setLook({ logo: '' })}>{t('Match accent')}</button>{/if}
            </div>
          </div>
          <div class="app-bg">
            <div class="copy">
              <strong>{t('Wallpaper')}</strong>
              <em>{wallNote()}</em>
            </div>
          </div>
          <div class="wall-picks">
            {#each defaultWalls as wall (wall.id)}
              <button type="button" class="wall-pick" class:on={wallOn(wall.id)} onclick={() => setLook({ background: wall.id })}>
                {#if wallOn(wall.id)}<span class="tick"><Check size={11} strokeWidth={3} /></span>{/if}
                <span class="shot" style:background-image={`url(${wall.src})`}></span>
                {t(wall.label)}
              </button>
            {/each}
          </div>
          <div class="wall-actions">
            <button type="button" class="btn sm" onclick={pickWallpaper}>{t('Upload picture or video')}</button>
            {#if look.background === 'idb' || String(look.background || '').startsWith('data:')}<button type="button" class="btn sm" onclick={() => setLook({ background: '' })}>{t('Use Space')}</button>{/if}
          </div>
          <div class="look-line">
            <div class="copy">
              <strong>{t('Blur background')}</strong>
              <em>{t('Soften the wallpaper behind the panels.')}</em>
            </div>
            <button type="button" class="switch" class:on={look.blur} aria-pressed={look.blur} onclick={() => setLook({ blur: !look.blur })}><i></i></button>
          </div>
          <div class="look-line">
            <div class="copy">
              <strong>{t('Transparency')}</strong>
              <em>{t('How much of the wallpaper shows through the panels.')}</em>
            </div>
            <span class="glass-readout">{look.transparency}%</span>
          </div>
          <input class="sound-range glass-range" type="range" min="0" max="100" step="1" value={look.transparency} aria-label={t('Panel transparency')} oninput={(e) => setLook({ transparency: Number(e.target.value) })} />
          <div class="look-line">
            <div class="copy">
              <strong>{t('Animations')}</strong>
              <em>{t('Motion when panels and buttons change.')}</em>
            </div>
            <button type="button" class="switch" class:on={look.motion} aria-pressed={look.motion} onclick={() => setLook({ motion: !look.motion })}><i></i></button>
          </div>
          <div class="look-line">
            <div class="copy">
              <strong>{t('Ignore server accent')}</strong>
              <em>{t('A server’s accent colors its icon. Turn this on to keep your theme instead.')}</em>
            </div>
            <button type="button" class="switch" class:on={look.ignoreServerAccent} aria-pressed={look.ignoreServerAccent} onclick={() => setLook({ ignoreServerAccent: !look.ignoreServerAccent })}><i></i></button>
          </div>
        </section>
        <section class="look-sec app-card">
          <h3><Palette size={16} class="sec-ico" /> {t('Colors')}</h3>
          <p class="look-note">{t('Use the base theme, wash everything in one color, or set each part yourself.')}</p>
          <div class="seg" role="group" aria-label={t('Color mode')}>
            <button type="button" class:on={look.paint === 'theme'} onclick={() => setLook({ paint: 'theme' })}>{t('Theme')}</button>
            <button type="button" class:on={look.paint === 'one'} onclick={() => setLook({ paint: 'one' })}>{t('One color')}</button>
            <button type="button" class:on={look.paint === 'custom'} onclick={() => setLook({ paint: 'custom' })}>{t('Custom')}</button>
          </div>
          {#if look.paint === 'one'}
            <strong>{t('One color')}</strong>
            <p class="look-note">{t('Panels, menus, and buttons follow this color.')}</p>
            <div class="swatches">
              {#each appAccents as hex}
                <button type="button" class="swatch" class:on={sameHex(look.one, hex)} style="background:{hex}" aria-label={hex} onclick={() => setLook({ one: hex, paint: 'one' })}></button>
              {/each}
              <label class="swatch rainbow" title={t('Custom color')}>
                <input type="color" value={look.one} oninput={(e) => setLook({ one: e.target.value, paint: 'one' })} />
              </label>
            </div>
          {:else if look.paint === 'custom'}
            {#each themeGroups as group}
              <div class="theme-group">
                <h4>{t(group.title)}</h4>
                <p>{t(group.note)}</p>
                <div class="ink-grid">
                  {#each group.rows as [key, label, hint]}
                    <label class="ink" class:set={!!look.colors[key]} title={t(hint || label)}>
                      <input type="color" value={look.colors[key] || '#ff4f9a'} oninput={(e) => setThemeColor(key, e.target.value)} aria-label={t(label)} />
                      <span>{t(label)}</span>
                      {#if look.colors[key]}<button type="button" aria-label={t('Use the default') + ' ' + t(label)} onclick={(e) => { e.preventDefault(); setThemeColor(key, ''); }}>×</button>{/if}
                    </label>
                  {/each}
                </div>
              </div>
            {/each}
          {/if}
          <div class="look-block">
            <strong>{t('Text size')}</strong>
            <div class="seg" role="group" aria-label={t('Text size')}>
              {#each textSizes as [id, label]}
                <button type="button" class:on={look.textSize === id} onclick={() => setLook({ textSize: id })}>{t(label)}</button>
              {/each}
            </div>
          </div>
          <button type="button" class="btn" onclick={resetThemeColors}>{t('Reset colors')}</button>
        </section>
        <section class="look-sec app-card">
          <h3><Sparkles size={16} class="sec-ico" /> {t('Saved themes')}</h3>
          <p class="look-note">{t('Save this look under a name, then copy a link. Opening the link turns those colors on. Wallpapers stay on this device.')}</p>
          <div class="theme-save">
            <input bind:value={themeName} maxlength="32" placeholder={t('Theme name')} aria-label={t('Theme name')} onkeydown={(e) => { if (e.key === 'Enter') makeTheme(); }} />
            <button type="button" class="btn brand" onclick={makeTheme}>{t('Create theme')}</button>
            <button type="button" class="btn" onclick={() => shareTheme(themeName)}>{t('Share link')}</button>
          </div>
          {#if savedThemes.length}
            <div class="theme-lib">
              {#each savedThemes as row (row.id)}
                <div class="theme-lib-row">
                  <span class="theme-dots" aria-hidden="true">
                    {#each themeChips(row.pack) as hex}<i style:background={hex}></i>{/each}
                  </span>
                  <strong>{row.name}</strong>
                  <button type="button" class="btn sm" onclick={() => applySaved(row)}>{t('Use')}</button>
                  <button type="button" class="btn sm" onclick={() => shareTheme(row)}>{t('Share link')}</button>
                  <button type="button" class="btn sm" onclick={() => deleteTheme(row.id)}>{t('Remove')}</button>
                </div>
              {/each}
            </div>
          {:else}
            <p class="hint">{t('No saved themes yet. Name the look above and create one.')}</p>
          {/if}
          {#if shareUrl}
            <label class="theme-link">
              <span>{t('Share link')}</span>
              <input readonly value={shareUrl} onclick={(e) => e.currentTarget.select()} />
            </label>
          {/if}
        </section>
      {:else if page === 'admin'}
        <AdminPanel />
      {:else}
      <div class="grid-2" class:look-layout={page === 'profile'}>
        <div>
          {#if page === 'profile' && lookOpen === 'badges'}
            <section class="look-sec">
              <div class="look-line">
                <div class="copy">
                  <strong>{t('Show badges')}</strong>
                  <em>{t('Display badges on your profile.')}</em>
                </div>
                <button type="button" class="switch" class:on={shownCount > 0} aria-pressed={shownCount > 0} onclick={() => setAllBadges(shownCount === 0)}><i></i></button>
              </div>
              {#if ownedBadges(ui.me).length}
                <div class="pick-row">
                  {#each ownedBadges(ui.me) as id}
                    <button type="button" class="pick-card" class:on={badgeOn(id)} onclick={() => toggleBadge(id)}>
                      {#if id === 'early'}<MoonBadge />{:else if id === 'staff'}<StaffBadge rank={ui.me?.staff || ''} />{:else}<DevBadge on={true} />{/if}
                      <span>{t(badgeNames[id])}</span>
                    </button>
                  {/each}
                </div>
              {:else}
                <p class="hint">{t('You do not have a badge yet.')}</p>
              {/if}
              <p class="look-kicker">{t('Next to your name')}</p>
              <div class="pick-row">
                <button type="button" class="pick-card" class:on={!form.showcaseBadge} onclick={() => (form.showcaseBadge = '')}>{t('None')}</button>
                {#each ownedBadges(ui.me) as id}
                  <button type="button" class="pick-card" class:on={form.showcaseBadge === id} onclick={() => (form.showcaseBadge = id)}>
                    {#if id === 'early'}<MoonBadge />{:else if id === 'staff'}<StaffBadge rank={ui.me?.staff || ''} />{:else}<DevBadge on={true} />{/if}
                    <span>{t(badgeNames[id])}</span>
                  </button>
                {/each}
              </div>
              <p class="look-kicker">{t('Server tag')}</p>
              <div class="pick-row">
                <button type="button" class="pick-card" class:on={!form.showcaseServerId} onclick={() => (form.showcaseServerId = '')}>{t('None')}</button>
                {#each ui.me?.tagChoices || [] as choice}
                  <button type="button" class="pick-card" class:on={form.showcaseServerId === choice.serverId} onclick={() => (form.showcaseServerId = choice.serverId)}>
                    <TagPill tag={choice} />
                    <span>{choice.name}</span>
                  </button>
                {/each}
              </div>
              {#if !(ui.me?.tagChoices || []).length}
                <p class="hint">{t('None of your servers have a tag yet.')}</p>
              {/if}
            </section>
            <button type="button" class="btn brand look-save" onclick={save}>{t('Save changes')}</button>
          {:else if page === 'profile'}
            {#if profilePart === 'looks'}
            <div class="studio">
              <div class="studio-tabs" role="tablist">
                <button type="button" class:on={lookTab === 'profile'} onclick={() => (lookTab = 'profile')}><Star size={14} /> {t('Profile')}</button>
                <button type="button" class:on={lookTab === 'colors'} onclick={() => (lookTab = 'colors')}><Palette size={14} /> {t('Colors')}</button>
                <button type="button" class:on={lookTab === 'effects'} onclick={() => (lookTab = 'effects')}><Sparkles size={14} /> {t('Effects')}</button>
                <button type="button" onclick={() => (lookOpen = 'badges')}><Award size={14} /> {t('Badges')}</button>
              </div>
              {#if lookTab === 'profile'}
                <div class="studio-id">
                  <button type="button" class="studio-face" onclick={() => openPicture('avatar')} aria-label={t('Change picture')}>
                    <span class="studio-av" style="background:{form.avatarColor}">
                      {#if form.avatarUrl}<Photo url={form.avatarUrl} />{:else}{(form.displayName || form.username || '?').charAt(0).toUpperCase()}{/if}
                    </span>
                    <span class="studio-pen"><Pencil size={14} /></span>
                  </button>
                  <div class="studio-fields">
                    <label>{t('Display name')}<input bind:value={form.displayName} maxlength="32" /></label>
                    <label>{t('User id')}<input value={ui.me?.uid != null ? String(ui.me.uid) : '—'} disabled /></label>
                    <label>{t('Username')}<input bind:value={form.username} maxlength="32" /></label>
                    <button type="button" class="studio-badge-row" onclick={() => (lookOpen = 'badges')}>
                      <span>{t('Badges')}</span>
                      <span class="studio-badge-icons">
                        {#each ownedBadges(ui.me).slice(0, 5) as id}
                          {#if id === 'early'}<MoonBadge />{:else if id === 'staff'}<StaffBadge rank={ui.me?.staff || ''} />{:else}<DevBadge on={true} />{/if}
                        {/each}
                      </span>
                      <ChevronRight size={16} />
                    </button>
                    <div class="studio-links">
                      <button type="button" onclick={() => openPicture('banner')}>{form.bannerUrl ? t('Change banner') : t('Add a banner')}</button>
                      {#if form.bannerUrl}<button type="button" onclick={() => clearPicture('banner')}>{t('Remove banner')}</button>{/if}
                      {#if form.avatarUrl}<button type="button" onclick={() => clearPicture('avatar')}>{t('Remove picture')}</button>{/if}
                    </div>
                  </div>
                </div>
              {/if}
              {#if lookTab === 'profile' || lookTab === 'colors'}
                <section class="studio-block">
                  <h4><Palette size={15} /> {t('Profile colors')}</h4>
                  <div class="studio-styles">
                    {#each [['solid', 'Solid'], ['gradient', 'Gradient'], ['glow', 'Glow'], ['rainbow', 'Rainbow']] as [id, label] (id)}
                      <button type="button" class:on={form.profileStyle === id} onclick={() => (form.profileStyle = id)}>{t(label)}</button>
                    {/each}
                  </div>
                  <div class="swatch-row">
                    {#each accentPresets.slice(0, 10) as hex}
                      <button type="button" class="swatch-dot" class:on={sameHex(form.profileColors[accentSlot] || form.profileColors[0], hex)} style="background:{hex}" aria-label={hex} onclick={() => setProfileColor(accentSlot, hex)}></button>
                    {/each}
                    <label class="swatch-dot dropper" title={t('Custom color')}>
                      <Pipette size={14} />
                      <input type="color" value={form.profileColors[accentSlot] || '#7c6af7'} aria-label={t('Custom profile color')} oninput={(e) => setProfileColor(accentSlot, e.target.value)} />
                    </label>
                  </div>
                  <div class="shade-studio">
                    <ColorWheel variant="bar" value={form.profileColors[accentSlot] || '#7c6af7'} onpick={(c) => setProfileColor(accentSlot, c)} />
                    <div class="shade-meta">
                      {#if form.profileStyle !== 'solid'}
                        <div class="colorbox-swatches">
                          {#each [0, 1] as i}
                            <button type="button" class="colorbox-swatch" class:on={accentSlot === i} style="background:{form.profileColors[i] || '#7c6af7'}" aria-label={i === 0 ? t('First color') : t('Second color')} onclick={() => (accentSlot = i)}></button>
                          {/each}
                        </div>
                      {/if}
                      <div class="rgb-line">
                        <span>RGB</span>
                        <label class="rgb-pill" for="profile-rgb">
                          <input
                            id="profile-rgb"
                            bind:value={rgbText}
                            spellcheck="false"
                            maxlength="32"
                            placeholder="192, 38, 211"
                            onfocus={() => (rgbFocus = true)}
                            onblur={() => { rgbFocus = false; commitRgb(); }}
                            onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitRgb(); } }}
                          />
                          <button type="button" aria-label={t('Copy RGB')} onclick={copyRgb}><Copy size={12} /></button>
                        </label>
                      </div>
                    </div>
                  </div>
                </section>
              {/if}
              {#if lookTab === 'effects'}
                <section class="studio-block">
                  <h4><Sparkles size={15} /> {t('Profile text')}</h4>
                  <div class="effect-tiles">
                    {#each effects as [id, label] (id)}
                      <button type="button" class="effect-tile" class:on={form.nameEffect === id || (id === '' && form.nameEffect === 'plain')} title={t(label)} aria-label={t(label)} onclick={() => (form.nameEffect = id)}>
                        <img src="./fx/text-{id || 'plain'}.png" alt="" />
                      </button>
                    {/each}
                  </div>
                    {#if form.nameEffect && form.nameEffect !== 'plain'}
                      <div class="shade-studio name-shade">
                        <ColorWheel variant="bar" value={form.nameColors[nameSlot] || '#5ce1ff'} onpick={(c) => setNameColor(nameSlot, c)} />
                        <div class="colorbox-swatches">
                          {#each [0, 1] as i}
                            <button type="button" class="colorbox-swatch" class:on={nameSlot === i} style="background:{form.nameColors[i] || '#5ce1ff'}" aria-label={i === 0 ? t('First color') : t('Second color')} onclick={() => (nameSlot = i)}></button>
                          {/each}
                        </div>
                      </div>
                    {/if}
                    <h4>{t('Name style')}</h4>
                    <div class="font-pills">
                      {#each fonts as [id, label, family] (id)}
                        <button type="button" class:on={form.nameFont === id} onclick={() => (form.nameFont = id)}>
                          <span style="font-family:{family}">{t(label)}</span>
                        </button>
                      {/each}
                    </div>
                    <h4>{t('Profile card')}</h4>
                    <p class="hint">{t('An animation that plays across your profile card.')}</p>
                    <div class="card-fx">
                      <button type="button" class="effect-tile" class:on={!form.profileEffect} title={t('None')} aria-label={t('None')} onclick={() => (form.profileEffect = '')}>
                        <span>{t('None')}</span>
                      </button>
                      {#each cardEffects as [id, label] (id)}
                        <button type="button" class="effect-tile fx-{id}" class:on={form.profileEffect === id} title={t(label)} aria-label={t(label)} onclick={() => (form.profileEffect = id)}>
                          <ProfileEffect kind={id} />
                          <span>{t(label)}</span>
                        </button>
                      {/each}
                    </div>
                </section>
              {/if}
              <div class="studio-foot">
                <button type="button" class="btn" onclick={resetLook}>{t('Reset')}</button>
                <button type="button" class="btn brand" onclick={save}>{t('Save changes')}</button>
              </div>
            </div>
            {:else if profilePart === 'about'}
            <section class="look-sec">
              <h3><User size={16} class="sec-ico" /> {t('About')}</h3>
              <div class="field"><label>{t('Pronouns')}</label><input bind:value={form.pronouns} maxlength="40" placeholder={t('Add your pronouns')} /></div>
              <div class="field">
                <label class="with-icon"><Cake size={14} /> {t('Birthday')}</label>
                <div class="birth-row">
                  <Select value={birthMonth} placeholder="Month" options={monthOptions} onpick={setBirthMonth} />
                  <Select value={birthDay} placeholder="Day" options={dayOptions} onpick={setBirthDay} />
                  <Select value={birthYear} placeholder="Year" options={yearOptions} onpick={setBirthYear} />
                </div>
                <p class="hint">{birthLine(form.birthday) || (birthYear && birthMonth && birthDay ? t('Pick a birthday that has already happened.') : t('Shown on your profile with the year and age.'))}</p>
                <div class="look-line">
                  <div class="copy">
                    <strong>{t('Zodiac sign')}</strong>
                    <em>{form.showZodiac ? (birthPreview?.sign ? t(birthPreview.sign) : t('Shown under your birthday.')) : t('Hidden on your profile.')}</em>
                  </div>
                  <button type="button" class="switch" class:on={form.showZodiac} aria-pressed={form.showZodiac} onclick={() => (form.showZodiac = !form.showZodiac)}><i></i></button>
                </div>
              </div>
              <div class="field"><label class="with-icon"><MapPin size={14} /> {t('Location')}</label><input bind:value={form.location} maxlength="40" placeholder="Belgium BE" /></div>
              <div class="field">
                <label class="with-icon"><Clock size={14} /> {t('Timezone')}</label>
                <select bind:value={form.timezone}>
                  <option value="">{t('Use this device')}{deviceZoneTag ? ` (${deviceZoneTag})` : ''}</option>
                  {#each zoneChoices as zone (zone.value)}
                    <option value={zone.value}>{zone.label}</option>
                  {/each}
                </select>
                <p class="hint">{t('Nebula detects the timezone on this device. Pick one here if you want a different zone. Last seen uses it.')}</p>
              </div>
              <div class="field"><label class="with-icon"><Languages size={14} /> {t('Languages')}</label><input bind:value={form.languages} maxlength="80" placeholder="EN, NL, AR" /><p class="hint">{t('Separate languages with commas.')}</p></div>
              <div class="field"><label class="with-icon"><Link size={14} /> {t('Website')}</label><input bind:value={form.website} maxlength="200" placeholder="https://example.com" /></div>
              <div class="field"><label class="with-icon"><Briefcase size={14} /> {t('Occupation')}</label><input bind:value={form.occupation} maxlength="40" placeholder={t('Student')} /></div>
              <div class="field">
                <label class="with-icon"><Heart size={14} /> {t('Relationship')}</label>
                <Select value={form.relationship} placeholder="None" options={relationshipOptions} onpick={(value) => (form.relationship = value)} />
              </div>
              <button type="button" class="bg-row" onclick={() => togglePanel('aliases')}>
                <span class="copy"><strong>{t('Aliases')}</strong><em>{aliasLabel}</em></span>
                <ChevronRight size={16} class="row-chev" />
              </button>
              {#if lookOpen === 'aliases'}
                <div class="look-panel">
                  <p class="hint">{t('Shown on your profile. You can add 10. These are not usernames.')}</p>
                  <div class="alias-edit">
                    {#each form.aliases as alias, i}
                      <div class="alias-line">
                        <input value={alias} maxlength="32" placeholder="apple" oninput={(e) => setAlias(i, e.target.value)} />
                        <button type="button" class="btn sm" onclick={() => removeAlias(i)}>{t('Remove')}</button>
                      </div>
                    {/each}
                  </div>
                  {#if form.aliases.length < 10}
                    <button type="button" class="btn sm" onclick={addAlias}>{t('Add alias')}</button>
                  {/if}
                </div>
              {/if}
              <button type="button" class="bg-row" onclick={() => togglePanel('about')}>
                <span class="copy"><strong>{t('About me')}</strong><em>{aboutLabel}</em></span>
                <ChevronRight size={16} class="row-chev" />
              </button>
              {#if lookOpen === 'about'}
                <div class="look-panel">
                  <textarea bind:value={aboutDraft} maxlength="190" rows="4" placeholder={t('Say a little about yourself')}></textarea>
                </div>
              {/if}
              <button type="button" class="bg-row" onclick={() => togglePanel('song')}>
                <span class="copy"><strong>{t('Profile song')}</strong><em>{songLabel}</em></span>
                <ChevronRight size={16} class="row-chev" />
              </button>
              {#if lookOpen === 'song'}
                <div class="look-panel">
                  <div class="field">
                    <label>{t('YouTube link')}</label>
                    <input bind:value={form.songUrl} maxlength="300" placeholder="https://www.youtube.com/watch?v=" />
                  </div>
                  {#if ui.me?.songError}
                    <p class="hint" style="color:var(--danger)">{ui.me.songError}</p>
                  {:else if ui.me?.songUrl && !ui.me?.songFile}
                    <p class="hint">{t('Saving the song onto the server…')}</p>
                  {/if}
                  <div class="field">
                    <label>{t('Start at')}</label>
                    <input bind:value={form.songStart} maxlength="8" placeholder="0:00" />
                  </div>
                  <div class="look-line">
                    <div class="copy">
                      <strong>{t('Play on open')}</strong>
                      <em>{t('Start your profile song when the profile opens.')}</em>
                    </div>
                    <button type="button" class="switch" class:on={form.songAutoplay} aria-pressed={form.songAutoplay} onclick={() => (form.songAutoplay = !form.songAutoplay)}><i></i></button>
                  </div>
                </div>
              {/if}
            </section>
            {:else}
            <section class="look-sec">
              <h3><Shield size={16} class="sec-ico" /> {t('Privacy')}</h3>
              <div class="field">
                <label>{t('Last seen')}</label>
                <div class="choice-row">
                  <button type="button" class="btn" class:brand={(ui.me?.lastSeenPrivacy || (ui.me?.hideLastSeen ? 'nobody' : 'everyone')) === 'everyone'} onclick={() => setPrivacy({ lastSeenPrivacy: 'everyone' }, 'Last seen shown to everyone')}>{t('Everyone')}</button>
                  <button type="button" class="btn" class:brand={(ui.me?.lastSeenPrivacy || (ui.me?.hideLastSeen ? 'nobody' : 'everyone')) === 'nobody'} onclick={() => setPrivacy({ lastSeenPrivacy: 'nobody' }, 'Last seen hidden')}>{t('Nobody')}</button>
                </div>
                <p class="hint">{t('People you hide your last seen from only see “recently”, “within a week”, or “within a month”. You see the same kind of time for them. Sending, reading, or typing still shows you online for 30 seconds.')}</p>
              </div>
              <div class="field">
                <label>{t('Who can message you')}</label>
                <div class="privacy-pick">
                  <Select value={ui.me?.dmPrivacy || 'servers'} options={messageOptions} onpick={(value) => setPrivacy({ dmPrivacy: value }, 'Message privacy updated')} />
                </div>
                <p class="hint">{t('Friends can always message you. Blocked people never can.')} {t('If you message someone first, they can reply.')}</p>
              </div>
              <div class="field">
                <label>{t('Who can add you to group chats')}</label>
                <div class="privacy-pick">
                  <Select value={ui.me?.groupPrivacy || 'friends'} options={groupOptions} onpick={(value) => setPrivacy({ groupPrivacy: value }, 'Group privacy updated')} />
                </div>
                <p class="hint">{t('With Nobody, no one can put you in a group chat, not even friends. You can still make your own.')}</p>
              </div>
              <div class="field">
                <label>{t('Who can call you')}</label>
                <div class="privacy-pick">
                  <Select value={ui.me?.callPrivacy || 'everyone'} options={callOptions} onpick={(value) => setPrivacy({ callPrivacy: value }, 'Call privacy updated')} />
                </div>
                <p class="hint">{t('Friends can always call you, unless you pick Nobody. Blocked people never can.')}</p>
              </div>
              <div class="field">
                <label>{t('Who can send links')}</label>
                <div class="privacy-pick">
                  <Select value={ui.me?.linkPrivacy || 'everyone'} options={shareOptions} onpick={(value) => setPrivacy({ linkPrivacy: value }, 'Link privacy updated')} />
                </div>
                <p class="hint">{t('Friends can always send you links, unless you pick Nobody. Blocked people never can.')}</p>
              </div>
              <div class="field">
                <label>{t('Who can send media')}</label>
                <div class="privacy-pick">
                  <Select value={ui.me?.mediaPrivacy || 'everyone'} options={shareOptions} onpick={(value) => setPrivacy({ mediaPrivacy: value }, 'Media privacy updated')} />
                </div>
                <p class="hint">{t('Friends can always send you photos, videos, GIFs, and files, unless you pick Nobody. Blocked people never can.')}</p>
              </div>
              <div class="field">
                <label>{t('Who can see your stories')}</label>
                <div class="privacy-pick">
                  <Select value={ui.me?.storyPrivacy || 'everyone'} options={shareOptions} onpick={(value) => setPrivacy({ storyPrivacy: value }, 'Story privacy updated')} />
                </div>
                <p class="hint">{t('Stories stay on your profile for 24 hours. Friends can always see them, unless you pick Nobody. Blocked people never can.')}</p>
              </div>
            </section>
            {/if}
            {#if profilePart !== 'looks'}
            <button type="button" class="btn brand look-save" onclick={save}>{t('Save changes')}</button>
            {/if}
          {/if}
        </div>
        <div class="preview-sticky" class:look-preview={page === 'profile'}>
          {#if page === 'profile'}
            <header class="preview-label"><Eye size={16} /> {t('Preview')}</header>
          {:else}
            <p class="label">{t('Preview')}</p>
          {/if}
          <div class="preview-card profile-card skin-{form.profileStyle || 'gradient'}" style="--shade-a:{form.profileColors[0]};--shade-b:{form.profileColors[1]}">
            {#if form.profileEffect}<ProfileEffect kind={form.profileEffect} />{/if}
            {#if form.bannerUrl}
              <div class="pop-banner can-move" style="background:{form.accentColor || 'var(--brand)'}" role="button" tabindex="0" aria-label={t('Drag to reposition banner')} onpointerdown={startBannerDrag} onkeydown={nudgeBanner}>
                <Photo url={form.bannerUrl} fill pan focus={bannerFocus(form)} />
                <span class="banner-move" class:wait={!!pictureNote}>{pictureNote || t('Drag to reposition')}</span>
              </div>
            {:else}
              <div class="pop-banner" style="background:{form.accentColor || 'var(--brand)'}"></div>
            {/if}
            <div class="pop-body">
              <div class="profile-hero">
                <div class="profile-face">
                  <div class="song-av">
                    <div class="pop-av profile-av" style="background:{form.avatarColor}">
                      {#if form.avatarUrl}<Photo url={form.avatarUrl} />{:else}{(form.displayName || form.username || '?').charAt(0).toUpperCase()}{/if}
                    </div>
                    <SongButton file={ui.me?.songFile || ''} start={parseStamp(form.songStart)} />
                  </div>
                  <i class="profile-dot" style="background:{statusColor[ui.me?.status] || statusColor.offline}"></i>
                </div>
                <h3><Name user={{ displayName: form.displayName || form.username, username: form.username, nameEffect: form.nameEffect, nameFont: form.nameFont, nameColors: form.nameColors }} /></h3>
                <div class="profile-idline">
                  <p class="handle"><span>@{form.username}</span></p>
                  <span class="profile-badges">
                    {#if badgeOn('early')}<MoonBadge />{/if}
                    {#if badgeOn('staff')}<StaffBadge rank={ui.me?.staff || ''} />{/if}
                    {#if badgeOn('developer')}<DevBadge on={true} />{/if}
                  </span>
                </div>
                {#if aboutDraft}<p class="profile-status">{aboutDraft}</p>{/if}
              </div>
              <section class="profile-panel">
                <div class="profile-row"><span><User size={14} /> {t('Display name')}</span><strong>{form.displayName || form.username}</strong></div>
                <div class="profile-row"><span><AtSign size={14} /> {t('Username')}</span><strong>@{form.username}</strong></div>
                {#if form.aliases.some((name) => String(name || '').trim())}
                  <div class="profile-row alias-row">
                    <span><Tags size={14} /> {t('Aliases')}</span>
                    <strong class="alias-names">@{form.aliases.filter((name) => String(name || '').trim()).join(', @')}</strong>
                  </div>
                {/if}
                {#if String(form.pronouns || '').trim()}
                  <div class="profile-row"><span><Smile size={14} /> {t('Pronouns')}</span><strong>{form.pronouns}</strong></div>
                {/if}
              </section>
              <ProfileFacts birthday={form.birthday} showZodiac={form.showZodiac} location={form.location} languages={form.languages} website={form.website} occupation={form.occupation} relationship={form.relationship} />
              <section class="profile-panel">
                <div class="profile-row"><span><Clock size={14} /> {t('Last seen')}</span><strong>{profileSeen({ ...ui.me, timezone: form.timezone || deviceZone() }, nowClock.t)}</strong></div>
              </section>
              <div class="pop-meta">
                <div>
                  <span>{t('Member since')}</span>
                  <strong>{joinedLabel(ui.me?.createdAt)}</strong>
                </div>
                <div>
                  <span>{t('User id')}</span>
                  <strong>{ui.me?.uid != null ? `#${ui.me.uid}` : '—'}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/if}
    </div>
  </div>
  {#if accountDialog}
    <div class="poll-overlay" role="presentation" onclick={() => (accountDialog = '')}>
      <div class="poll-sheet acct-dialog" role="dialog" onclick={(e) => e.stopPropagation()}>
        <div class="row">
          <h3>{accountDialog === 'username' ? t('Update your username') : accountDialog === 'email' ? t('Update your email') : accountDialog === 'delete' ? t('Delete account') : t('Update your password')}</h3>
          <button type="button" class="btn icon" onclick={() => (accountDialog = '')}><X size={16} /></button>
        </div>
        {#if accountDialog === 'username'}
          <p class="hint">{t('This is the name people use to find you.')}</p>
          <div class="field name-check" class:ok={nameStatus === 'available' || nameStatus === 'yours'} class:bad={nameStatus === 'taken' || nameStatus === 'invalid' || nameStatus === 'period' || nameStatus === 'reserved'}>
            <label>{t('Username')}</label>
            <div class="name-field">
              <input bind:value={draftUser} maxlength="32" autocomplete="off" spellcheck="false" />
              {#if nameStatus === 'available' || nameStatus === 'yours'}
                <span class="name-mark ok" aria-label={t('Available')}><Check size={14} strokeWidth={3} /></span>
              {:else if nameStatus === 'taken' || nameStatus === 'invalid' || nameStatus === 'period' || nameStatus === 'reserved'}
                <span class="name-mark bad" aria-label={t('Unavailable')}><X size={14} strokeWidth={3} /></span>
              {/if}
            </div>
            {#if nameMessage}<p class="name-status" class:ok={nameStatus === 'available' || nameStatus === 'yours'} class:bad={nameStatus === 'taken' || nameStatus === 'invalid' || nameStatus === 'period' || nameStatus === 'reserved'}>{nameMessage}</p>{/if}
          </div>
          <div class="modify-actions">
            <button type="button" class="btn" onclick={() => (accountDialog = '')}>{t('Cancel')}</button>
            <button type="button" class="btn brand" disabled={accountBusy || !nameReady} onclick={saveUsername}>{t('Done')}</button>
          </div>
        {:else if accountDialog === 'email'}
          <p class="hint">{t('Enter your password to confirm this change.')}</p>
          <div class="field"><label>{t('Email')}</label><input bind:value={draftEmail} maxlength="120" /></div>
          <div class="field"><label>{t('Password')}</label><input type={showPw ? 'text' : 'password'} bind:value={emailPassword} /></div>
          <div class="modify-actions">
            <button type="button" class="btn" onclick={() => (accountDialog = '')}>{t('Cancel')}</button>
            <button type="button" class="btn brand" disabled={accountBusy} onclick={saveEmail}>{t('Done')}</button>
          </div>
        {:else if accountDialog === 'delete'}
          <p class="hint">{t('Enter the account password. This deletes the profile, messages, direct messages, files, and servers you alone own right away. The username is free again. This cannot be undone.')}</p>
          <div class="field"><label>{t('Password')}</label><input type="password" bind:value={deletePassword} autocomplete="current-password" /></div>
          <div class="modify-actions">
            <button type="button" class="btn" onclick={() => (accountDialog = '')}>{t('Cancel')}</button>
            <button type="button" class="btn danger-fill" disabled={accountBusy || !deletePassword} onclick={deleteAccount}>{t('Delete account')}</button>
          </div>
        {:else}
          <p class="hint">{t('Enter your current password and a new password.')}</p>
          <div class="field">
            <label>{t('Current password')}</label>
            <input type={showPw ? 'text' : 'password'} bind:value={currentPassword} />
          </div>
          <div class="field">
            <label>{t('New password')}</label>
            <input type={showPw ? 'text' : 'password'} bind:value={nextPassword} />
          </div>
          <div class="field">
            <label>{t('Confirm new password')}</label>
            <input type={showPw ? 'text' : 'password'} bind:value={confirmPassword} />
          </div>
          <button type="button" class="btn ghost sm" onclick={() => (showPw = !showPw)}>
            {#if showPw}<EyeOff size={14} /> {t('Hide')}{:else}<Eye size={14} /> {t('Show')}{/if}
          </button>
          <div class="modify-actions">
            <button type="button" class="btn" onclick={() => (accountDialog = '')}>{t('Cancel')}</button>
            <button type="button" class="btn brand" disabled={accountBusy} onclick={savePassword}>{t('Done')}</button>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>
