<script>
  import { onMount, tick } from 'svelte';
  import { AtSign, Hash, Plus, Smile, Sticker, FileUp, Trash2, MoreHorizontal, Reply, Pencil, Forward, SmilePlus, Eye, EyeOff, Search, Phone, PhoneOff, Bell, Pin, Image as ImageIcon, MessagesSquare, UserRound, UserPlus, Users, ChevronLeft, Mic, MicOff, Headphones, HeadphoneOff, Monitor, Link, Flag, Mail, X, Maximize2, PictureInPicture2, Settings, Video, AudioLines, Scissors, Volume2, Square, Megaphone, Hand, ChartColumn, Sun, Moon } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import NameExtras from './NameExtras.svelte';
  import Picker from './Picker.svelte';
  import PollCard from './PollCard.svelte';
  import Attachment from './Attachment.svelte';
  import { ui, nowClock, sendMessage, sendFiles, sendPoll, openPopout, peekProfile, noteTyping, noteKeyDown, noteKeyUp, noteTypingBlur, typingLine, mentionsMessage, loadMembers, reactTo, removeMessage, forwardMessage, dismissLocal, toast, pinMessage, muteRoom, roomMuted, channelNotify, setChannelNotify, leaveThread, developerMode, copyText, messageLink, markUnread, relation, friendAct, pollActivity, hasPerm, channelBlocksSend, openServer, openVoiceRoom, openDm, openGroup, openMemberMenu } from '../state.svelte.js';
  import { seenPhrase, countsAsOnline } from '../seen.js';
  import { look, setLook } from '../look.svelte.js';
  import { startCall, joinOpenCall, joinVoice, leaveVoice, toggleMute, toggleDeafen, toggleShare, changeShare, setWatching, localScreen, remoteScreen, partnerInCall, callDevices, setCallMic, setCallSpeaker, setCallProcessing, takeClip, stageAct, canRunStage } from '../voice.js';
  import Dock from './Dock.svelte';
  import StreamQuality from './StreamQuality.svelte';
  import { formatContent, emojiScale, inviteSlugs, continueListLine, PERM } from '../format.js';
  import { prefs } from '../prefs.svelte.js';
  import { t } from '../i18n.svelte.js';
  import { isSealedText } from '../vault.js';
  import InviteCard from './InviteCard.svelte';
  import { fileUrl, api } from '../api.js';
  import { videoPoster } from '../media.js';

  const channel = $derived(ui.channels.find((c) => c.id === ui.channelId));
  const voiceChat = $derived.by(() => {
    const topic = String(channel?.topic || '');
    if (!topic.startsWith('voice-chat:')) return null;
    const id = topic.slice('voice-chat:'.length);
    return (ui.channels || []).find((row) => row.id === id) || { id, name: channel?.name || 'Voice' };
  });
  const typingPhrase = $derived(typingLine(ui.typers));
  const locked = $derived(!!(ui.onboarding && ui.onboarding.mustFinish));
  const dmBlocked = $derived(ui.mode === 'dm' && !!ui.dmUser && relation(ui.dmUser.id) === 'blocked');
  const noChannelSend = $derived.by(() => {
    if (ui.mode !== 'chat' && ui.mode !== 'thread') return false;
    const ch = ui.channels.find((row) => row.id === ui.channelId);
    return channelBlocksSend(ch);
  });
  let shownBlocked = $state({});

  function authorBlocked(msg) {
    if (!msg || msg.kind === 'clyde' || msg.kind === 'call') return false;
    const id = msg.author?.id || msg.authorId;
    if (!id || (ui.me && String(id) === String(ui.me.id))) return false;
    return relation(id) === 'blocked';
  }

  function toggleBlocked(key) {
    shownBlocked = { ...shownBlocked, [key]: !shownBlocked[key] };
  }

  const chatRows = $derived.by(() => {
    const list = ui.messages || [];
    const open = shownBlocked;
    const out = [];
    let i = 0;
    while (i < list.length) {
      if (!authorBlocked(list[i])) {
        const msg = list[i];
        if (msg && (msg.locked || isSealedText(msg.content))) {
          i += 1;
          continue;
        }
        out.push({ kind: 'msg', key: msg.clientKey || msg.id, msg, index: i });
        i += 1;
        continue;
      }
      const start = i;
      while (i < list.length && authorBlocked(list[i])) i += 1;
      const first = list[start];
      const key = 'blocked-' + (first.clientKey || first.id);
      out.push({ kind: 'blocked', key, count: i - start, open: !!open[key] });
      if (open[key]) {
        for (let j = start; j < i; j += 1) {
          const msg = list[j];
          out.push({ kind: 'msg', key: msg.clientKey || msg.id, msg, index: j });
        }
      }
    }
    return out;
  });

  let blockedRoom = '';
  $effect(() => {
    const room = [ui.mode, ui.dmUser?.id || '', ui.group?.id || '', ui.thread?.id || '', ui.channelId || ''].join(':');
    if (blockedRoom === room) return;
    blockedRoom = room;
    shownBlocked = {};
  });
  const emoji = $derived.by(() => {
    const map = new Map();
    for (const row of ui.emoji || []) if (row?.name) map.set(row.name, row);
    for (const pack of ui.packs || []) for (const row of pack.emoji || []) if (row?.name) map.set(row.name, row);
    return [...map.values()];
  });
  const stickers = $derived.by(() => {
    const map = new Map();
    for (const row of ui.stickers || []) if (row?.name) map.set(row.name, row);
    for (const pack of ui.packs || []) for (const row of pack.stickers || []) if (row?.name) map.set(row.name, row);
    return [...map.values()];
  });
  const peopleNames = $derived.by(() => {
    const names = new Set();
    const add = (person) => {
      if (!person) return;
      if (person.username) names.add(person.username);
      if (person.displayName) names.add(person.displayName);
      if (person.nick) names.add(person.nick);
    };
    for (const person of ui.members || []) add(person);
    add(ui.dmUser);
    add(ui.me);
    return names;
  });

  function namesFor(msg) {
    const names = new Set(peopleNames);
    const flags = msg && msg.mentions;
    if (!flags || flags.everyone) names.add('everyone');
    if (!flags || flags.here) names.add('here');
    for (const role of ui.roles || []) {
      if (!role || role.id === 'everyone' || role.id === 'here' || role.id === 'owner') continue;
      const token = String(role.name || '').replace(/^@/, '');
      if (!token) continue;
      if (!flags || (flags.roles || []).includes(role.id)) names.add(token);
    }
    return [...names];
  }

  function firstStyle(people, key) {
    for (const person of people) {
      const value = person && person[key];
      if (Array.isArray(value) ? value.length : value) return value;
    }
    return key === 'nameColors' ? [] : '';
  }

  function liveAuthor(author) {
    if (!author) return author;
    const member = ui.members.find((m) => m.id === author.id);
    const mine = author.id === ui.me?.id ? ui.me : null;
    const dm = ui.dmUser && ui.dmUser.id === author.id ? ui.dmUser : null;
    const chain = [mine, member, dm, author];
    const uid = mine?.uid ?? member?.uid ?? dm?.uid ?? author.uid ?? null;
    const inServer = ui.mode === 'chat' || ui.mode === 'thread';
    const nick = inServer ? (member?.nick || '') : '';
    return {
      ...author,
      uid,
      nick,
      username: mine?.username || author.username || member?.username,
      displayName: nick || mine?.displayName || author.displayName || member?.displayName,
      nameEffect: firstStyle(chain, 'nameEffect'),
      nameFont: firstStyle(chain, 'nameFont'),
      nameColors: firstStyle(chain, 'nameColors'),
      avatarUrl: mine ? (mine.avatarUrl || '') : (member ? (member.avatarUrl || '') : (author.avatarUrl || '')),
      avatarColor: mine?.avatarColor || member?.avatarColor || author.avatarColor,
      accentColor: mine?.accentColor || member?.accentColor || author.accentColor || '',
      bannerUrl: mine ? (mine.bannerUrl || '') : (member ? (member.bannerUrl || '') : (author.bannerUrl || '')),
      bannerPos: mine?.bannerPos || member?.bannerPos || dm?.bannerPos || author.bannerPos,
      bannerColor: mine?.bannerColor || member?.bannerColor || author.bannerColor || '',
      profileColors: member?.profileColors || mine?.profileColors || author.profileColors,
      staff: member?.staff || mine?.staff || author.staff || '',
      developer: !!(member?.developer || mine?.developer || author.developer),
      showcase: mine ? (mine.showcase || null) : (member?.showcase || dm?.showcase || author.showcase || null),
      showcaseBadge: mine ? (mine.showcaseBadge || '') : (member?.showcaseBadge || dm?.showcaseBadge || author.showcaseBadge || ''),
      badges: mine?.badges || author.badges || member?.badges,
      roleIcon: member?.roleIcon || '',
      serverOwner: (ui.mode === 'chat' || ui.mode === 'thread') && !!member?.serverOwner,
    };
  }

  function nameInk(author) {
    const live = liveAuthor(author);
    if (live?.nameEffect) return '';
    return 'white';
  }

  function callLook(person) {
    if (!person) return person;
    const live = liveAuthor(person);
    const member = (ui.members || []).find((row) => String(row.id) === String(person.id));
    const grouped = (ui.group?.members || []).find((row) => String(row.id) === String(person.id));
    const inServer = ui.mode === 'chat' || ui.mode === 'thread';
    return {
      ...person,
      ...live,
      nick: inServer ? (member?.nick || person.nick || '') : '',
      nameEffect: live?.nameEffect || grouped?.nameEffect || person.nameEffect || '',
      nameFont: live?.nameFont || grouped?.nameFont || person.nameFont || '',
      nameColors: (live?.nameColors && live.nameColors.length) ? live.nameColors : (grouped?.nameColors || person.nameColors || []),
      roleColor: member?.roleColor || person.roleColor || '',
      accentColor: live?.accentColor || grouped?.accentColor || person.accentColor || '',
    };
  }

  function callInk(person) {
    const shown = callLook(person);
    if (shown?.nameEffect) return '';
    return shown?.roleColor || shown?.accentColor || 'inherit';
  }

  let menu = $state(null);
  let forward = $state(null);
  let forwardTargets = $state({ channels: [], dms: [] });
  let forwardBusy = $state(false);
  const quickReacts = ['💯', '👍', '👎', '❤️'];
  const holdReacts = ['👍', '❤️', '😂', '🔥', '😮', '😢'];

  const reactionEmoji = $derived.by(() => {
    const rows = [];
    const seen = new Set();
    const add = (emoji, url, pack) => {
      if (!emoji || seen.has(emoji)) return;
      seen.add(emoji);
      rows.push({ emoji, url: url || '', pack: pack || '' });
    };
    for (const glyph of ['💯', '👍', '👎', '❤️', '☝️', '👀', '😩', '😂', '✅', '❌']) add(glyph);
    for (const pack of ui.packs || []) {
      for (const item of pack.emoji || []) add(':' + item.name + ':', item.url, pack.name);
    }
    for (const item of ui.emoji || []) add(':' + item.name + ':', item.url, ui.serverMeta?.name || 'This server');
    return rows;
  });

  function emojiSrc(token) {
    const hit = reactionEmoji.find((row) => row.emoji === token);
    return hit && hit.url ? fileUrl(hit.url) : '';
  }

  let bell = $state(false);
  const inboxBadge = $derived((ui.incoming || []).length + (ui.missedCalls || []).length + Object.values(ui.activity.channels || {}).reduce((sum, row) => sum + (Number(row?.mentions) || 0), 0));
  function toggleInbox() {
    bell = false;
    ui.inboxOpen = false;
    const opening = ui.dock !== 'inbox';
    toggleDock('inbox');
    if (opening) pollActivity();
  }
  let threadMenu = $state(false);
  let renaming = $state(false);
  let threadName = $state('');

  const muteKey = $derived(
    ui.mode === 'dm' && ui.dmUser ? 'dm:' + ui.dmUser.id
      : ui.mode === 'group' && ui.group ? 'group:' + ui.group.id
        : ui.mode === 'thread' && ui.thread ? 'thread:' + ui.thread.id
          : 'ch:' + (ui.channelId || '')
  );
  const muted = $derived(roomMuted(muteKey));
  const statusLabel = $derived(seenPhrase(ui.dmUser, nowClock.t));
  const titleName = $derived(
    ui.mode === 'dm' ? (ui.dmUser?.displayName || ui.dmUser?.username || 'Message')
      : ui.mode === 'group' ? (ui.group?.name || 'Group')
        : ui.mode === 'thread' ? (ui.thread?.name || 'Thread')
          : (voiceChat?.name || channel?.name || 'channel')
  );

  let holdTimer = 0;
  let heldMenu = false;
  let holdMove = null;
  let phoneMenu = $state(false);

  $effect(() => {
    const media = window.matchMedia('(max-width: 900px)');
    const apply = () => (phoneMenu = media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  });

  function openMenu(event, msg) {
    event.preventDefault();
    event.stopPropagation();
    const point = event.type === 'contextmenu';
    const rect = event.currentTarget.getBoundingClientRect();
    const x = point ? event.clientX : rect.right - 232;
    const y = point ? event.clientY : rect.bottom + 6;
    if (phoneMenu && composerEl) composerEl.blur();
    menu = {
      id: msg.id,
      mine: msg.author?.id === ui.me?.id,
      x: Math.max(8, Math.min(x, window.innerWidth - 250)),
      y: Math.max(8, Math.min(y, window.innerHeight - 320)),
      react: false,
    };
  }

  function pressStart(event, msg) {
    if (msg.pending || msg.failed || event.pointerType === 'mouse') return;
    heldMenu = false;
    const target = event.currentTarget;
    const x = event.clientX;
    const y = event.clientY;
    pressEnd();
    holdMove = (ev) => {
      if (Math.abs(ev.clientX - x) > 10 || Math.abs(ev.clientY - y) > 10) pressEnd();
    };
    window.addEventListener('pointermove', holdMove);
    holdTimer = window.setTimeout(() => {
      pressEnd();
      heldMenu = true;
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (_) {}
      openMenu({
        preventDefault() {},
        stopPropagation() {},
        type: 'contextmenu',
        clientX: x,
        clientY: y,
        currentTarget: target,
      }, msg);
    }, 420);
  }

  function pressEnd() {
    if (holdMove) {
      window.removeEventListener('pointermove', holdMove);
      holdMove = null;
    }
    if (!holdTimer) return;
    clearTimeout(holdTimer);
    holdTimer = 0;
  }

  function toggleDock(name) {
    ui.dock = ui.dock === name ? '' : name;
  }

  function togglePeople() {
    const phone = typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches;
    if (phone && (ui.mode === 'chat' || ui.mode === 'thread')) {
      ui.showMembers = true;
      ui.phone = 'people';
      return;
    }
    if (ui.mode === 'chat' || ui.mode === 'thread') ui.showMembers = ui.showMembers === false;
    else toggleDock(ui.mode === 'group' ? 'group' : 'profile');
  }

  async function onPin(msg) {
    menu = null;
    try { await pinMessage(msg.id, !msg.pinned); }
    catch (err) { toast(err.message); }
  }

  function createThread(msg) {
    menu = null;
    const text = previewText(msg);
    ui.threadDraft = { name: text.slice(0, 80), content: text };
    ui.dock = 'threads';
  }

  async function threadAct(type, extra) {
    if (!ui.thread) return;
    threadMenu = false;
    try {
      const data = await api('/api/threads/' + ui.thread.id + '/action', { method: 'POST', body: { type, ...extra } });
      if (data.deleted || type === 'close') {
        await leaveThread();
        return;
      }
      if (data.thread) ui.thread = { ...ui.thread, ...data.thread };
      renaming = false;
    } catch (err) {
      toast(err.message);
    }
  }

  function replyLine(text) {
    const value = String(text || '').trim();
    if (!value || value.startsWith('NEB2.') || value === 'Encrypted message' || value === 'Encrypted file') return '';
    return value;
  }

  function previewText(msg) {
    const text = String(msg?.content || '').replace(/\[\[(?:gif|sticker):[^\]]+\]\]/g, '').trim();
    if (isSealedText(text)) return 'Message';
    if (text) return text.slice(0, 140);
    if (msg?.files?.length) return msg.files[0].name || 'Attachment';
    if (msg?.poll) return msg.poll.question || 'Poll';
    return 'Message';
  }

  const replyTargets = $derived(Array.isArray(ui.reply) ? ui.reply : (ui.reply?.id ? [ui.reply] : []));
  const replyPeople = $derived.by(() => {
    const seen = new Set();
    const people = [];
    for (const reply of replyTargets) {
      const person = reply.author || { displayName: reply.name, username: reply.name };
      const key = person.id || person.username || person.displayName || reply.id;
      if (seen.has(key)) continue;
      seen.add(key);
      people.push({ ...person, id: person.id || key });
    }
    return people;
  });

  function setReplies(list) {
    ui.reply = list.length ? list.slice(0, 5) : null;
  }

  function beginReply(msg) {
    if (!msg || msg.pending || msg.failed) return;
    const pinned = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 140;
    ui.editing = null;
    const current = replyTargets;
    if (current.some((row) => row.id === msg.id)) {
      setReplies(current.filter((row) => row.id !== msg.id));
    } else if (current.length >= 5) {
      toast('You can reply to 5 messages');
    } else {
      const author = liveAuthor(msg.author);
      setReplies([...current, {
        id: msg.id,
        name: author?.displayName || author?.username || 'Someone',
        preview: previewText(msg),
        author,
      }]);
    }
    menu = null;
    if (pinned) pinBottom();
    queueMicrotask(() => composerEl && composerEl.focus({ preventScroll: true }));
  }

  function onMessageClick(event, msg) {
    if (heldMenu) { heldMenu = false; return; }
    if (event.target.closest('button, a, input, textarea, label, video, img, .file-card, .poll-card, .msg-tools, .reacts, .md-spoiler')) return;
    const selected = window.getSelection();
    if (selected && String(selected).trim()) return;
    beginReply(msg);
  }

  function messageReplies(msg) {
    if (Array.isArray(msg?.replies) && msg.replies.length) return msg.replies.slice(0, 5);
    return msg?.reply?.id ? [msg.reply] : [];
  }

  function replyPerson(reply) {
    const src = ui.messages.find((row) => row.id === reply?.id);
    const author = liveAuthor(src?.author || reply?.author || {});
    return {
      ...author,
      displayName: author?.displayName || reply?.name || 'Someone',
      username: author?.username || reply?.name || '',
    };
  }

  let flashId = $state('');
  let reactTip = $state(null);
  let reactionView = $state('');
  let reactionPick = $state('');

  function reactWho(react) {
    const people = Array.isArray(react?.users) ? react.users : [];
    const names = people.slice(0, 3).map((person) => person.displayName || person.username).filter(Boolean);
    const extra = Math.max(0, (react?.count || people.length) - names.length);
    const label = react?.emoji || 'That';
    if (!names.length) return label + ' reacted by ' + (react?.count || 0);
    const head = extra
      ? names.join(', ') + ', and ' + extra + (extra === 1 ? ' other' : ' others')
      : names.length === 1
        ? names[0]
        : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
    return label + ' reacted by ' + head;
  }

  function showReactTip(event, react) {
    const rect = event.currentTarget.getBoundingClientRect();
    reactTip = { x: rect.left + rect.width / 2, y: rect.top, text: reactWho(react) };
  }

  async function loadReactors(message) {
    if (!message?.id) return;
    const missing = (message.reactions || []).some((row) => row && row.count && !(row.users && row.users.length));
    if (!missing) return;
    try {
      const data = await api('/api/messages/' + encodeURIComponent(message.id) + '/reactions');
      if (!Array.isArray(data.reactions)) return;
      ui.messages = ui.messages.map((row) => row.id === message.id ? { ...row, reactions: data.reactions } : row);
      const fresh = data.reactions.find((row) => reactTip && row.emoji && reactTip.text.startsWith(row.emoji));
      if (fresh && reactTip) reactTip = { ...reactTip, text: reactWho(fresh) };
    } catch (_) {}
  }

  function openReactions(message) {
    reactionView = message?.id || '';
    reactionPick = message?.reactions?.[0]?.emoji || '';
    menu = null;
    loadReactors(message);
  }

  $effect(() => {
    const id = ui.jumpTo;
    if (!id || !ui.messages.some((row) => row && row.id === id)) return;
    queueMicrotask(() => jumpTo(id));
    ui.jumpTo = '';
  });

  function jumpTo(id) {
    if (!id || !box) return;
    const node = box.querySelector('[data-id="' + CSS.escape(id) + '"]');
    if (!node) return;
    follow = false;
    node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    flashId = id;
    setTimeout(() => { if (flashId === id) flashId = ''; }, 1600);
  }

  function beginEdit(msg) {
    if (!msg || isSealedText(msg.content)) return;
    ui.reply = null;
    ui.editing = { id: msg.id };
    ui.composer = msg.content || '';
    menu = null;
    queueMicrotask(() => composerEl && composerEl.focus());
  }

  onMount(() => {
    const onEdit = () => {
      if (String(ui.composer || '').trim()) return;
      const me = String(ui.me?.id || '');
      const mine = [...(ui.messages || [])].reverse().find((msg) => msg && String(msg.authorId || msg.author?.id || '') === me && msg.content && !isSealedText(msg.content));
      if (mine) beginEdit(mine);
    };
    const onClip = () => saveClip();
    const onFull = () => {
      if (streamFull) bindFullVideo();
    };
    const onFullKey = (event) => {
      if (event.key === 'Escape' && streamFull) exitStreamFull();
    };
    window.addEventListener('nebula-edit-last', onEdit);
    window.addEventListener('nebula-clip', onClip);
    document.addEventListener('fullscreenchange', onFull);
    window.addEventListener('keydown', onFullKey);
    return () => {
      window.removeEventListener('nebula-edit-last', onEdit);
      window.removeEventListener('nebula-clip', onClip);
      document.removeEventListener('fullscreenchange', onFull);
      window.removeEventListener('keydown', onFullKey);
      exitStreamFull();
    };
  });

  async function beginForward(msg) {
    menu = null;
    forward = msg;
    forwardBusy = true;
    try {
      const data = await api('/api/forward-targets');
      forwardTargets = { channels: data.channels || [], dms: data.dms || [] };
    } catch (err) {
      toast(err.message);
      forward = null;
    } finally {
      forwardBusy = false;
    }
  }

  async function sendForward(target) {
    if (!forward) return;
    forwardBusy = true;
    try {
      await forwardMessage(forward.id, target);
      toast('Forwarded');
      forward = null;
    } catch (err) {
      toast(err.message);
    } finally {
      forwardBusy = false;
    }
  }

  async function onReact(id, emoji) {
    menu = null;
    try { await reactTo(id, emoji); }
    catch (err) { toast(err.message); }
  }

  async function onDelete(id) {
    menu = null;
    try { await removeMessage(id); }
    catch (err) { toast(err.message); }
  }

  $effect(() => {
    if (!menu) return;
    const close = (event) => {
      if (event.target?.closest?.('.msg-menu') || event.target?.closest?.('.msg-more') || event.target?.closest?.('.react-picker')) return;
      menu = null;
    };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  });

  let box = $state(null);
  let follow = true;
  let stream = $state(null);
  let composerEl = $state(null);
  let mentionAt = $state(-1);
  let mentionQ = $state('');
  let mentionPick = $state(0);

  function myRoleIds() {
    const ids = new Set(['everyone']);
    const me = (ui.members || []).find((member) => member.id === ui.me?.id);
    for (const role of me?.roles || []) if (role?.id) ids.add(role.id);
    if (ui.serverMeta?.owner) ids.add('owner');
    return ids;
  }

  function canMention(role) {
    if (!role || ui.mode !== 'chat') return false;
    if (ui.serverMeta?.owner) return true;
    const mine = myRoleIds();
    if (role.id === 'everyone' || role.id === 'here') {
      if (hasPerm(PERM.ADMIN) || hasPerm(PERM.MENTION_EVERYONE)) return true;
      if (ui.me?.developer || ui.me?.staff) return true;
      if (['og', 'admin', 'manager', 'moderator', 'developer', 'owner'].some((id) => mine.has(id))) return true;
    }
    if (!Array.isArray(role.mentionBy)) return true;
    if (!role.mentionBy.length) return false;
    return role.mentionBy.some((id) => mine.has(id));
  }

  const mentionChoices = $derived.by(() => {
    if (mentionAt < 0) return [];
    const q = mentionQ.toLowerCase();
    const rows = [];
    if (ui.mode === 'chat') {
      const everyone = (ui.roles || []).find((role) => role.id === 'everyone');
      const here = (ui.roles || []).find((role) => role.id === 'here');
      if ('everyone'.startsWith(q) && canMention(everyone || { id: 'everyone', mentionBy: ['og', 'admin'] })) {
        rows.push({ id: 'everyone', username: 'everyone', displayName: 'everyone', detail: 'Notify everyone in this channel' });
      }
      if ('here'.startsWith(q) && canMention(here || { id: 'here', mentionBy: ['og', 'admin'] })) {
        rows.push({ id: 'here', username: 'here', displayName: 'here', detail: 'Notify people who are online' });
      }
    }
    const people = ui.mode === 'dm' && ui.dmUser ? [ui.dmUser] : (ui.members || []);
    for (const person of people) {
      if (!person || person.id === ui.me?.id) continue;
      const username = String(person.username || '').toLowerCase();
      const display = String(person.nick || person.displayName || '').toLowerCase();
      if (!q || username.includes(q) || display.includes(q)) rows.push(person);
    }
    if (ui.mode === 'chat') {
      for (const role of ui.roles || []) {
        if (!role || role.id === 'everyone' || role.id === 'here' || role.id === 'owner') continue;
        const token = String(role.name || '').replace(/^@/, '');
        if (!token) continue;
        if (q && !token.toLowerCase().includes(q)) continue;
        if (!canMention(role)) continue;
        rows.push({ id: 'role:' + role.id, username: token, displayName: role.name, detail: 'Notify this role' });
      }
    }
    return rows.slice(0, 10);
  });

  function fitComposer() {
    const el = composerEl;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 180) + 'px';
  }

  function syncMention(event) {
    noteTyping((event.currentTarget || event.target).value);
    fitComposer();
    const el = event.currentTarget || event.target;
    const value = String(el.value || '');
    const pos = el.selectionStart ?? value.length;
    const upto = value.slice(0, pos);
    const match = upto.match(/(^|\s)@([^\s@]{0,32})$/);
    if (!match) {
      mentionAt = -1;
      return;
    }
    mentionAt = pos - match[2].length - 1;
    mentionQ = match[2];
    mentionPick = 0;
    if (ui.mode === 'chat' && !(ui.members || []).length) loadMembers(true);
  }

  function applyMention(person) {
    const name = person.username || 'user';
    const el = composerEl;
    const value = el ? String(el.value || '') : String(ui.composer || '');
    const end = mentionAt + 1 + mentionQ.length;
    const next = value.slice(0, mentionAt) + '@' + name + ' ' + value.slice(end);
    const caret = mentionAt + name.length + 2;
    ui.composer = next;
    mentionAt = -1;
    queueMicrotask(() => {
      if (!composerEl) return;
      composerEl.focus();
      composerEl.setSelectionRange(caret, caret);
    });
  }

  function onComposerKey(event) {
    if (mentionAt >= 0 && mentionChoices.length) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        mentionPick = (mentionPick + 1) % mentionChoices.length;
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        mentionPick = (mentionPick - 1 + mentionChoices.length) % mentionChoices.length;
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        applyMention(mentionChoices[Math.min(mentionPick, mentionChoices.length - 1)]);
        return;
      }
      if (event.key === 'Escape') {
        mentionAt = -1;
        return;
      }
    }
    if (event.key === 'Escape' && (ui.editing || ui.reply)) {
      ui.editing = null;
      ui.reply = null;
      ui.composer = '';
      noteTyping();
      return;
    }
    if (event.key === 'Enter') {
      const combo = event.ctrlKey || event.metaKey;
      const sends = !event.shiftKey && (prefs.enterToSend || combo);
      if (sends) {
        event.preventDefault();
        submitComposer();
        return;
      }
      const el = event.currentTarget || composerEl;
      if (el && el.selectionStart === el.selectionEnd) {
        const next = continueListLine(el.value, el.selectionStart);
        if (next) {
          event.preventDefault();
          ui.composer = next.text;
          queueMicrotask(() => {
            if (!composerEl) return;
            composerEl.focus();
            composerEl.setSelectionRange(next.caret, next.caret);
            fitComposer();
          });
          noteTyping(next.text);
          return;
        }
      }
    }
    noteKeyDown(event);
  }

  $effect(() => {
    ui.composer;
    queueMicrotask(fitComposer);
  });
  let pollOpen = $state(false);
  let pollQuestion = $state('');
  let pollNext = 3;
  let pollAnswers = $state([{ id: 1, text: '' }, { id: 2, text: '' }]);
  let pollHours = $state(24);
  let pollMulti = $state(false);
  let pollBusy = $state(false);
  const pollReady = $derived(!!pollQuestion.trim() && pollAnswers.filter((row) => row.text.trim()).length >= 2);

  function openPoll() {
    if (locked || ui.editing) return;
    ui.attachOpen = false;
    pollQuestion = '';
    pollNext = 3;
    pollAnswers = [{ id: 1, text: '' }, { id: 2, text: '' }];
    pollHours = 24;
    pollMulti = false;
    pollOpen = true;
  }

  function addPollAnswer() {
    if (pollAnswers.length >= 10) return;
    pollAnswers = [...pollAnswers, { id: pollNext++, text: '' }];
  }

  function removePollAnswer(id) {
    if (pollAnswers.length <= 2) {
      pollAnswers = pollAnswers.map((row) => row.id === id ? { ...row, text: '' } : row);
      return;
    }
    pollAnswers = pollAnswers.filter((row) => row.id !== id);
  }

  async function createPoll() {
    const question = pollQuestion.trim().slice(0, 300);
    const options = pollAnswers.map((row) => row.text.trim().slice(0, 100)).filter(Boolean).slice(0, 10);
    if (!question || options.length < 2 || pollBusy) return;
    pollBusy = true;
    try {
      await sendPoll({ question, options, hours: pollHours, multi: pollMulti });
      pollOpen = false;
    } catch (err) {
      toast(err.message);
    } finally {
      pollBusy = false;
    }
  }

  let drafts = $state([]);
  let sendingFiles = false;
  let editAt = $state(-1);
  let editName = $state('');
  let editAlt = $state('');
  let editSpoiler = $state(false);
  let draftRoom = '';
  let fileDrop = $state(false);
  let dropDepth = 0;

  $effect(() => {
    const key = ui.mode === 'dm' ? 'dm:' + (ui.dmUser?.id || '') : 'ch:' + (ui.channelId || '');
    if (draftRoom && draftRoom !== key) {
      for (const row of drafts) {
        if (row.preview) URL.revokeObjectURL(row.preview);
        if (row.poster) URL.revokeObjectURL(row.poster);
      }
      drafts = [];
      editAt = -1;
      pollOpen = false;
      cancelVoice();
      dropDepth = 0;
      fileDrop = false;
    }
    draftRoom = key;
  });

  function pastedName(file) {
    const type = file.type || '';
    if (type === 'image/jpeg') return 'image.jpg';
    if (type === 'image/gif') return 'image.gif';
    if (type === 'image/webp') return 'image.webp';
    if (type.startsWith('video/')) return 'video.mp4';
    if (type.startsWith('image/')) return 'image.png';
    return file.name || 'file';
  }

  function stageFiles(list) {
    if (ui.editing) {
      toast('Finish editing before attaching a file');
      return;
    }
    const next = [];
    for (const file of list) {
      if (!file) continue;
      if (drafts.length + next.length >= 10) break;
      const named = file.name && file.name !== 'image.png' ? file : new File([file], pastedName(file), { type: file.type });
      const id = Math.random().toString(36).slice(2);
      const audio = /^audio\//.test(named.type || '') || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(named.name || '');
      const video = !audio && (/^video\//.test(named.type || '') || /\.(mp4|webm|mov|m4v|ogv)$/i.test(named.name || ''));
      next.push({
        id,
        file: named,
        name: named.name || pastedName(file),
        alt: '',
        spoiler: false,
        preview: URL.createObjectURL(named),
        poster: '',
        image: /^image\//.test(named.type || '') || /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(named.name || ''),
        video,
        audio,
      });
      if (video) {
        videoPoster(named).then((blob) => {
          if (!blob) return;
          const poster = URL.createObjectURL(blob);
          drafts = drafts.map((item) => {
            if (item.id !== id) return item;
            if (item.poster) URL.revokeObjectURL(item.poster);
            return { ...item, poster };
          });
        });
      }
    }
    if (drafts.length >= 10) toast('You can attach up to 10 files');
    if (!next.length) return;
    drafts = [...drafts, ...next];
    ui.attachOpen = false;
  }

  function removeDraft(id) {
    const row = drafts.find((item) => item.id === id);
    if (row?.preview) URL.revokeObjectURL(row.preview);
    if (row?.poster) URL.revokeObjectURL(row.poster);
    drafts = drafts.filter((item) => item.id !== id);
    if (editAt >= drafts.length) editAt = -1;
  }

  function toggleSpoiler(id) {
    drafts = drafts.map((item) => item.id === id ? { ...item, spoiler: !item.spoiler } : item);
  }

  function openEdit(index) {
    const row = drafts[index];
    if (!row) return;
    editAt = index;
    editName = row.name;
    editAlt = row.alt;
    editSpoiler = row.spoiler;
  }

  function saveEdit() {
    if (editAt < 0 || !drafts[editAt]) return;
    const current = drafts[editAt];
    const name = editName.trim().slice(0, 80) || current.name;
    drafts = drafts.map((row, index) => index === editAt ? { ...row, name, alt: editAlt.trim().slice(0, 300), spoiler: editSpoiler } : row);
    editAt = -1;
  }

  async function unblockDm() {
    if (!ui.dmUser) return;
    try {
      await friendAct('unblock', { userId: ui.dmUser.id });
    } catch (err) {
      toast(err.message || 'Could not unblock');
    }
  }

  async function submitComposer() {
    if (locked || dmBlocked || noChannelSend) return;
    if (ui.editing || !drafts.length) {
      sendMessage();
      return;
    }
    if (sendingFiles) return;
    sendingFiles = true;
    const payload = drafts.map((row) => ({ file: row.file, name: row.name, alt: row.alt, spoiler: row.spoiler }));
    for (const row of drafts) {
      if (row.preview) URL.revokeObjectURL(row.preview);
      if (row.poster) URL.revokeObjectURL(row.poster);
    }
    drafts = [];
    editAt = -1;
    try { await sendFiles(payload); }
    finally { sendingFiles = false; }
  }

  function onPaste(event) {
    const items = [...(event.clipboardData?.items || [])];
    const files = items
      .filter((item) => item.kind === 'file' && /^(image|video)\//.test(item.type || ''))
      .map((item) => item.getAsFile())
      .filter(Boolean);
    if (!files.length) return;
    event.preventDefault();
    stageFiles(files);
  }


  function openPicker(tab) {
    ui.attachOpen = false;
    ui.picker = ui.picker === tab ? '' : tab;
  }

  function onFiles(event) {
    const list = [...(event.target.files || [])];
    event.target.value = '';
    if (list.length) stageFiles(list);
  }

  function dragFiles(event) {
    const types = event.dataTransfer?.types;
    return !!types && [...types].includes('Files');
  }

  function playStillGif(event) {
    const btn = event.target?.closest?.('.gif-still');
    if (!btn) return;
    const img = document.createElement('img');
    img.className = 'gif';
    img.alt = '';
    img.src = btn.dataset.src || '';
    btn.replaceWith(img);
  }

  function onDragEnter(event) {
    if (!dragFiles(event) || locked || dmBlocked) return;
    event.preventDefault();
    dropDepth += 1;
    fileDrop = true;
  }

  function onDragOver(event) {
    if (!dragFiles(event) || locked || dmBlocked) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
  }

  function onDragLeave() {
    dropDepth = Math.max(0, dropDepth - 1);
    if (!dropDepth) fileDrop = false;
  }

  function onDropFiles(event) {
    dropDepth = 0;
    fileDrop = false;
    if (!dragFiles(event) || locked || dmBlocked) return;
    event.preventDefault();
    const list = [...(event.dataTransfer?.files || [])];
    if (list.length) stageFiles(list);
  }

  let voiceRec = null;
  let voiceChunks = [];
  let voiceTimer = 0;
  let voiceDrop = false;
  let voiceRecording = $state(false);
  let voiceSeconds = $state(0);
  let voicePreview = $state(null);

  function voiceClock(seconds) {
    const s = Math.max(0, Number(seconds) || 0);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function discardVoice() {
    if (voicePreview?.url) URL.revokeObjectURL(voicePreview.url);
    voicePreview = null;
  }

  function cancelVoice() {
    voiceDrop = true;
    if (voiceTimer) clearInterval(voiceTimer);
    voiceTimer = 0;
    if (voiceRec && voiceRec.state !== 'inactive') voiceRec.stop();
    else discardVoice();
  }

  async function startVoice() {
    if (locked || dmBlocked || voiceRecording) return;
    if (ui.editing) {
      toast('Finish editing before recording');
      return;
    }
    ui.picker = '';
    ui.attachOpen = false;
    voiceDrop = false;
    discardVoice();
    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (_) {
      toast('Allow the microphone to record a voice message');
      return;
    }
    voiceChunks = [];
    const mime = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
    let rec = null;
    try {
      rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch (_) {
      stream.getTracks().forEach((track) => track.stop());
      toast('This browser cannot record a voice message');
      return;
    }
    voiceRec = rec;
    rec.ondataavailable = (event) => {
      if (event.data && event.data.size) voiceChunks.push(event.data);
    };
    rec.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      voiceRecording = false;
      if (voiceDrop) {
        voiceDrop = false;
        voiceChunks = [];
        return;
      }
      const recorded = rec.mimeType || 'audio/webm';
      const type = /mp4|m4a|aac/i.test(recorded) ? 'audio/mp4' : 'audio/webm';
      const blob = new Blob(voiceChunks, { type });
      const ext = type === 'audio/mp4' ? 'm4a' : 'webm';
      const file = new File([blob], 'voice-message.' + ext, { type });
      voicePreview = { url: URL.createObjectURL(blob), file };
    };
    rec.start();
    voiceRecording = true;
    voiceSeconds = 0;
    if (voiceTimer) clearInterval(voiceTimer);
    voiceTimer = setInterval(() => { voiceSeconds += 1; }, 1000);
  }

  function stopVoice() {
    if (voiceTimer) clearInterval(voiceTimer);
    voiceTimer = 0;
    if (voiceRec && voiceRec.state !== 'inactive') voiceRec.stop();
    else voiceRecording = false;
  }

  async function sendVoice() {
    const file = voicePreview?.file;
    if (!file || sendingFiles) return;
    const url = voicePreview.url;
    voicePreview = null;
    if (url) URL.revokeObjectURL(url);
    sendingFiles = true;
    try { await sendFiles([{ file, name: 'Voice message', alt: '', spoiler: false, voice: true }]); }
    finally { sendingFiles = false; }
  }

  let pinning = false;
  let behind = $state(false);

  function chatOnScreen() {
    if (typeof window === 'undefined') return true;
    if (!window.matchMedia('(max-width: 900px)').matches) return true;
    return ui.phone === 'chat';
  }

  let pinGen = 0;

  function atBottom(node = box) {
    if (!node) return true;
    return node.scrollHeight - node.scrollTop - node.clientHeight < 80;
  }

  function pinBottom() {
    if (!box) return;
    const gen = ++pinGen;
    pinning = true;
    follow = true;
    behind = false;
    const node = box;
    const go = () => { if (node) node.scrollTop = node.scrollHeight; };
    go();
    requestAnimationFrame(() => {
      if (gen !== pinGen || !node) return;
      go();
      requestAnimationFrame(() => {
        if (gen !== pinGen || !node) return;
        go();
        pinning = false;
      });
    });
  }

  function releaseFollow() {
    if (!box || atBottom()) return;
    follow = false;
    pinning = false;
    pinGen += 1;
  }

  $effect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onKb = () => {
      if (!follow || !chatOnScreen()) return;
      const overlap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      if (overlap > 80) pinBottom();
    };
    vv.addEventListener('resize', onKb);
    return () => vv.removeEventListener('resize', onKb);
  });

  function onComposerFocus() {
    menu = null;
    follow = true;
    if (window.scrollY) window.scrollTo(0, 0);
    requestAnimationFrame(() => pinBottom());
  }

  function trackScroll() {
    if (!box || pinning || !chatOnScreen()) return;
    if (box.scrollHeight <= box.clientHeight + 8) {
      follow = true;
      behind = false;
      return;
    }
    if (atBottom()) {
      follow = true;
      behind = false;
    } else {
      follow = false;
    }
  }

  function onWheel(event) {
    if (event.deltaY < -4) releaseFollow();
  }

  let touchY = 0;
  function onTouchStart(event) {
    touchY = event.touches && event.touches[0] ? event.touches[0].clientY : 0;
  }
  function onTouchMove(event) {
    const y = event.touches && event.touches[0] ? event.touches[0].clientY : 0;
    if (y - touchY > 10) releaseFollow();
  }

  function roomToken() {
    if (ui.mode === 'dm') return 'dm:' + (ui.dmUser?.id || '');
    if (ui.mode === 'group') return 'group:' + (ui.group?.id || '');
    if (ui.mode === 'thread') return 'thread:' + (ui.thread?.id || '');
    return 'ch:' + (ui.channelId || '');
  }

  let roomKey = '';
  let shownKey = '';
  $effect(() => {
    const next = roomToken();
    ui.phone;
    const visible = chatOnScreen();
    const token = (visible ? 'v:' : 'h:') + next;
    if (token === shownKey) return;
    shownKey = token;
    roomKey = next;
    if (!visible) return;
    follow = true;
    behind = false;
    queueMicrotask(() => pinBottom());
  });

  let stickKey = '';
  let stickCount = -1;
  let stickRoom = '';
  $effect(() => {
    const last = ui.messages[ui.messages.length - 1];
    const key = (last && (last.clientKey || last.id)) || '';
    const count = ui.messages.length;
    const room = roomToken();
    ui.chatLoading;
    ui.reply;
    ui.editing;
    if (composerEl) fitComposer();
    if (room !== stickRoom) {
      stickRoom = room;
      stickKey = '';
      stickCount = -1;
      follow = true;
      behind = false;
    }
    if (!box) return;
    if (key === stickKey && count === stickCount) return;
    const first = stickCount < 0;
    const added = stickCount >= 0 && count > stickCount;
    stickKey = key;
    stickCount = count;
    if (follow || first) pinBottom();
    else if (added) behind = true;
  });

  $effect(() => {
    const node = stream;
    if (!node || typeof ResizeObserver === 'undefined') return;
    const watcher = new ResizeObserver(() => {
      if (!follow || !box) return;
      const gen = pinGen;
      pinning = true;
      box.scrollTop = box.scrollHeight;
      requestAnimationFrame(() => {
        if (gen === pinGen) pinning = false;
      });
    });
    watcher.observe(node);
    return () => watcher.disconnect();
  });

  function dayStart(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  }

  function dayKey(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
  }

  function dayLabel(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const diff = dayStart(new Date()) - dayStart(d);
    if (diff === 0) return 'Today';
    if (diff === 86400000) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
  }

  const callPeople = $derived.by(() => {
    const voice = ui.voice;
    if (!voice || voice.serverId !== 'call') return [];
    const meId = ui.me?.id;
    const room = ui.voiceRooms[voice.channelId] || [];
    const people = [];
    const seen = new Set();
    for (const person of room) {
      if (!person || seen.has(String(person.id))) continue;
      seen.add(String(person.id));
      if (String(person.id) === String(meId)) {
        people.push({ ...person, speaking: !!(voice.speaking && !voice.muted && !voice.deafened) });
      } else {
        people.push(person);
      }
    }
    if (ui.me && meId && !seen.has(String(meId))) {
      people.unshift({
        id: meId,
        displayName: ui.me.displayName || ui.me.username,
        username: ui.me.username,
        avatarUrl: ui.me.avatarUrl || '',
        avatarColor: ui.me.avatarColor,
        speaking: !!(voice.speaking && !voice.muted && !voice.deafened),
      });
    }
    return people;
  });

  const callRoomId = $derived.by(() => {
    if (ui.mode === 'group' && ui.group) return 'group:' + ui.group.id;
    if (ui.mode === 'dm' && ui.me && ui.dmUser) return 'dm:' + [ui.me.id, ui.dmUser.id].sort().join(':');
    return '';
  });
  const rejoinPeople = $derived.by(() => {
    if (!callRoomId || (ui.voice && ui.voice.channelId === callRoomId)) return [];
    return (ui.voiceRooms[callRoomId] || []).filter((person) => String(person.id) !== String(ui.me?.id));
  });
  function callFace(msg) {
    if (!msg || msg.kind !== 'call') return '';
    const token = msg.callToken || '';
    const age = nowClock.t - Date.parse(msg.createdAt || '');
    if (token === 'missed' || msg.callMissed || (token === 'ring' && age > 30000)) return 'missed';
    if (token === 'declined' || msg.callDeclined) return 'declined';
    if (Number(msg.callSeconds) > 0) return 'done';
    return 'live';
  }

  const liveCallMessage = $derived.by(() => {
    if (ui.mode !== 'dm' || !partnerInCall(ui.dmUser)) return '';
    for (let i = ui.messages.length - 1; i >= 0; i -= 1) {
      const msg = ui.messages[i];
      if (callFace(msg) === 'live') return msg.id;
    }
    return '';
  });
  let streamPop = null;
  let gearOpen = $state(false);
  let tileGear = $state(false);
  let stagePop = $state('');
  let stageTopic = $state('');
  let callGear = $state(null);
  let clipUrl = $state('');
  const serverVoice = $derived(!!(ui.voice && ui.voice.serverId !== 'call'));
  const inStagedCall = $derived(!!(ui.voiceStage && ui.voice && ui.voice.channelId === ui.voiceStage.id && ui.voice.serverId !== 'call'));
  const previewing = $derived(!!(ui.voiceStage && !inStagedCall && ui.mode === 'chat'));
  const streamLive = $derived(!!(ui.screen?.local || ui.screen?.remote));
  const inBoardCall = $derived.by(() => {
    if (!ui.voice) return false;
    if (ui.mode === 'dm' || ui.mode === 'group') {
      return ui.voice.serverId === 'call' && String(ui.voice.channelId) === String(callRoomId);
    }
    return true;
  });
  const boardRoomId = $derived((ui.mode === 'dm' || ui.mode === 'group') ? callRoomId : (ui.voice?.channelId || ''));
  const mineStream = $derived(!!(inBoardCall && (ui.voice?.sharing || ui.screen?.local)));
  const remoteSharer = $derived.by(() => {
    if (mineStream) return null;
    const room = ui.voiceRooms[boardRoomId] || [];
    return room.find((person) => person.sharing && String(person.id) !== String(ui.me?.id)) || null;
  });
  const stageBoard = $derived(previewing || !!(inStagedCall && ui.voice?.stage));
  const viewingVoiceChannel = $derived(!!(
    ui.voice &&
    ui.voice.serverId !== 'call' &&
    ui.voiceStage &&
    String(ui.voiceStage.id) === String(ui.voice.channelId) &&
    ui.mode === 'chat'
  ));
  const dmRoomPeople = $derived(callRoomId ? (ui.voiceRooms[callRoomId] || []) : []);
  const dmCallHere = $derived((ui.mode === 'dm' || ui.mode === 'group') && dmRoomPeople.length > 0 && ui.streamUi?.view !== 'off');
  const serverCallBoard = $derived(viewingVoiceChannel && ui.streamUi?.view === 'wide');
  const wideOpen = $derived(stageBoard || serverCallBoard || dmCallHere);
  const showBoard = $derived(wideOpen);
  const callDock = $derived(!!ui.voice || rejoinPeople.length > 0);
  const dmCallStrip = $derived(dmCallHere && !ui.streamUi?.hideChat);
  const miniOpen = $derived(!!ui.voice && ui.streamUi?.view === 'mini' && !showBoard && (streamLive || !!remoteSharer || !!mineStream));
  const boardPeople = $derived((ui.mode === 'dm' || ui.mode === 'group') ? dmRoomPeople : (ui.voiceRooms[ui.voice?.channelId || ''] || []));
  const sharer = $derived.by(() => {
    if (mineStream) return ui.me;
    const room = ui.voiceRooms[boardRoomId] || [];
    return room.find((person) => person.sharing) || null;
  });
  const watcherCount = $derived.by(() => {
    const room = ui.voiceRooms[boardRoomId] || [];
    const host = sharer?.id;
    return room.filter((person) => person.watching && String(person.id) !== String(host)).length;
  });

  function joinStaged() {
    const stage = ui.voiceStage;
    if (!stage) return;
    const ch = (ui.channels || []).find((row) => row.id === stage.id) || { id: stage.id, name: stage.name, type: 'voice' };
    joinVoice(ch);
  }

  function callDmPerson(channelId) {
    const voice = ui.voice;
    if (voice?.person?.id) return voice.person;
    const other = String(channelId || '').slice(3).split(':').find((id) => id && id !== String(ui.me?.id || ''));
    if (!other) return null;
    const known = (ui.dms || []).find((row) => row.other && String(row.other.id) === String(other));
    return (known && known.other) || { id: other, username: voice?.name || 'user', displayName: voice?.name || 'User' };
  }

  async function openCallPlace() {
    const voice = ui.voice;
    if (!voice) return;
    try {
      if (voice.serverId === 'call') {
        const channelId = String(voice.channelId || '');
        if (channelId.startsWith('group:')) {
          const id = channelId.slice(6);
          const group = (ui.groups || []).find((row) => String(row.id) === String(id)) || { id, name: voice.name || 'Group' };
          await openGroup(group);
        } else {
          const person = callDmPerson(channelId);
          if (person) await openDm(person);
        }
      } else {
        if (voice.serverId && String(voice.serverId) !== String(ui.serverId)) {
          await openServer(voice.serverId, { keepVoice: true });
        }
        const channel = (ui.channels || []).find((row) => row.id === voice.channelId) || { id: voice.channelId, name: voice.name, type: 'voice' };
        await openVoiceRoom(channel);
      }
      ui.streamUi = { ...(ui.streamUi || {}), view: 'wide', hideChat: voice.serverId !== 'call' };
    } catch (err) {
      toast(err.message || 'Could not open that call');
    }
  }

  const stageChannel = $derived((ui.channels || []).find((row) => row.id === ui.voiceStage?.id && row.stage) || null);
  const viewingStage = $derived(!!stageChannel && (previewing || !!(inStagedCall && ui.voice?.stage)));
  const stagePeople = $derived(stageChannel ? (ui.voiceRooms[stageChannel.id] || []) : []);
  const stageSpeakers = $derived(stagePeople.filter((person) => person.role === 'speaker'));
  const stageAudience = $derived(stagePeople.filter((person) => person.role !== 'speaker').sort((a, b) => Number(!!b.hand) - Number(!!a.hand)));
  const stageMeta = $derived(stageChannel ? (ui.stages?.[stageChannel.id] || { live: false, topic: '' }) : { live: false, topic: '' });
  const stageLive = $derived(!!(stageMeta.live || stagePeople.length));
  const stageHost = $derived(canRunStage());
  const meOnStage = $derived(stagePeople.find((person) => String(person.id) === String(ui.me?.id)) || null);

  async function runStage(action, extra = {}) {
    if (!stageChannel) return;
    try {
      await stageAct(stageChannel.id, { action, ...extra });
      if (action === 'end') await leaveVoice(true);
    } catch (err) {
      toast(err.message);
    }
  }

  async function beginStage() {
    if (!stageChannel) return;
    try {
      await stageAct(stageChannel.id, { action: 'start', topic: stageTopic.trim() });
      await joinVoice(stageChannel, { speaker: true, topic: stageTopic.trim() });
    } catch (err) {
      toast(err.message);
    }
  }

  function enterAudience() {
    if (stageChannel) joinVoice(stageChannel, { muted: true });
  }

  function enterAsSpeaker() {
    if (stageChannel) joinVoice(stageChannel, { speaker: true });
  }

  function setStream(patch) {
    ui.streamUi = { ...ui.streamUi, ...patch };
  }

  function watchStream() {
    if (!ui.voice) {
      joinOpenCall().then(() => setStream({ watching: true, view: 'auto', hideChat: false }));
      return;
    }
    setStream({ watching: true, view: 'wide', hideChat: false });
  }

  function dockStream() {
    setStream({ view: 'mini', watching: true, hideChat: false });
  }

  function stopWatching() {
    gearOpen = false;
    setStream({ view: 'off', watching: false });
  }

  function openWide() {
    setStream({ view: 'wide', watching: true, hideChat: false });
  }

  function toggleChat() {
    const hidden = !!ui.streamUi?.hideChat;
    if (hidden) setStream({ hideChat: false });
    else setStream({ hideChat: true, view: 'wide' });
  }

  function toggleCall() {
    if (showBoard) setStream({ view: 'off', hideChat: false });
    else setStream({ view: 'wide', hideChat: false });
  }

  $effect(() => {
    const on = !!(ui.voice && (streamLive || ui.streamUi?.watching) && ui.streamUi?.view !== 'off' && (ui.streamUi?.view === 'mini' || ui.streamUi?.view === 'wide' || ui.streamUi?.watching));
    setWatching(on);
  });

  $effect(() => {
    if (!ui.voice) return;
    const sharing = !!(ui.voice.sharing || remoteSharer || streamLive);
    if (sharing && ui.streamUi?.view !== 'off' && ui.streamUi?.view !== 'mini' && ui.streamUi?.view !== 'wide') {
      setStream({ view: 'wide', watching: true });
    }
    if (!sharing && ui.streamUi?.view === 'mini') setStream({ view: 'wide', watching: false });
  });

  function streamTitle() {
    if (remoteScreen && !localScreen) {
      const room = ui.voiceRooms[ui.voice?.channelId] || [];
      const host = room.find((person) => person.sharing && String(person.id) !== String(ui.me?.id));
      return (host?.displayName || host?.username || 'Someone') + ' is sharing';
    }
    return 'Your screen';
  }

  function paintPopout(win, stream) {
    if (!win || win.closed) return;
    let video = win.document.querySelector('video');
    if (!video) {
      win.document.title = 'Nebula stream';
      win.document.body.innerHTML = '';
      const style = win.document.createElement('style');
      style.textContent = 'html,body{margin:0;height:100%;background:#000;color:#fff;font-family:system-ui,sans-serif}.bar{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:linear-gradient(#000,transparent)}button{background:#2b2d31;color:#fff;border:0;border-radius:8px;padding:8px 12px;cursor:pointer;font-weight:700}video{width:100%;height:100%;object-fit:contain;background:#000}';
      win.document.head.appendChild(style);
      const bar = win.document.createElement('div');
      bar.className = 'bar';
      const name = win.document.createElement('strong');
      name.className = 'who';
      const back = win.document.createElement('button');
      back.textContent = 'Return to Nebula';
      back.onclick = () => win.close();
      bar.append(name, back);
      video = win.document.createElement('video');
      video.autoplay = true;
      video.playsInline = true;
      win.document.body.append(video, bar);
    }
    const name = win.document.querySelector('.who');
    if (name) name.textContent = streamTitle();
    if (video.srcObject !== stream) {
      video.srcObject = stream || null;
      if (stream) video.play().catch(() => {});
    }
  }

  function popOutStream() {
    const stream = remoteScreen || localScreen;
    if (!stream) return;
    const win = window.open('', 'nebula-stream', 'popup=yes,width=1100,height=700');
    if (!win) {
      toast('Allow pop-ups to pop the stream out');
      return;
    }
    streamPop = win;
    paintPopout(win, stream);
  }

  let streamFull = $state(false);

  function liveScreen() {
    if (ui.screen?.local && localScreen) return localScreen;
    return remoteScreen || localScreen || null;
  }

  function bindFullVideo() {
    const video = document.querySelector('.stream-full-stage video');
    const stream = liveScreen();
    if (!video || !stream) return;
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    if (video.srcObject !== stream) video.srcObject = stream;
    video.play().catch(() => {});
  }

  function portal(node) {
    document.body.appendChild(node);
    bindFullVideo();
    return {
      destroy() {
        node.remove();
      },
    };
  }

  function exitStreamFull() {
    streamFull = false;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

  async function fillScreen() {
    if (streamFull) {
      exitStreamFull();
      return;
    }
    streamFull = true;
    await tick();
    bindFullVideo();
    requestAnimationFrame(() => bindFullVideo());
  }

  $effect(() => {
    const stream = remoteScreen || localScreen;
    const tick = ui.screen?.at;
    if (!streamPop || streamPop.closed || (tick == null && !stream)) return;
    paintPopout(streamPop, stream);
  });

  $effect(() => {
    if (!streamFull) return;
    ui.screen?.at;
    bindFullVideo();
  });

  function callLength(seconds) {
    const s = Number(seconds) || 0;
    if (s < 60) return 'a few seconds';
    const minutes = Math.round(s / 60);
    if (minutes < 60) return minutes + (minutes === 1 ? ' minute' : ' minutes');
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return hours + (hours === 1 ? ' hour' : ' hours') + (rest ? ' ' + rest + (rest === 1 ? ' minute' : ' minutes') : '');
  }

  function attach(node, stream) {
    node.srcObject = stream || null;
    if (stream) node.play().catch(() => {});
    return {
      update(next) {
        node.srcObject = next || null;
        if (next) node.play().catch(() => {});
      },
    };
  }

  function time(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const clock = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const diff = dayStart(new Date()) - dayStart(d);
    if (diff === 0) return clock;
    if (diff === 86400000) return 'Yesterday at ' + clock;
    return d.toLocaleDateString([], { month: 'numeric', day: 'numeric', year: '2-digit' }) + ', ' + clock;
  }

  async function openStagePop(kind) {
    stagePop = stagePop === kind ? '' : kind;
    if (stagePop === 'device') {
      try { callGear = await callDevices(); } catch (_) { callGear = null; }
    }
  }

  async function refreshGear() {
    try { callGear = await callDevices(); } catch (_) {}
  }

  async function saveClip() {
    try {
      const blob = await takeClip();
      if (!blob) {
        toast('Stay in the call a little longer, then clip the last 30 seconds');
        return;
      }
      if (clipUrl) URL.revokeObjectURL(clipUrl);
      clipUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = clipUrl;
      link.download = 'nebula-clip.webm';
      link.click();
      toast('Saved the last 30 seconds');
    } catch (err) {
      toast(err.message || 'Could not make a clip');
    }
  }

</script>

<div class="chat-frame">
<div class="chat-col" role="region" aria-label="Conversation" class:voice-full={(serverCallBoard || stageBoard) && !dmCallStrip} class:chat-hidden={!!ui.streamUi?.hideChat && (serverCallBoard || stageBoard || dmCallHere)} ondragenter={onDragEnter} ondragover={onDragOver} ondragleave={onDragLeave} ondrop={onDropFiles} onclick={playStillGif}>
{#if fileDrop}
  <div class="file-drop"><strong>Drop files to attach</strong></div>
{/if}
<div class="top" class:dm-bar={ui.mode === 'dm' || ui.mode === 'group'}>
  <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
  {#if ui.mode === 'thread'}
    <button class="crumb" title="Back to channel" onclick={leaveThread}><ChevronLeft size={16} /> #{ui.thread?.channelName || channel?.name || 'channel'}</button>
  {:else if ui.mode !== 'dm' && ui.mode !== 'group'}
    <Hash size={18} />
  {/if}
  {#if ui.mode === 'dm'}
    <Avatar user={ui.dmUser} size={32} />
    <div class="dm-id">
      <h2>{titleName}</h2>
      {#if partnerInCall(ui.dmUser)}
        <span class="status-word">In a call</span>
      {:else if typingPhrase.kind}
        <span class="status-word typing">{typingPhrase.kind === 'one' ? typingPhrase.names[0] + ' is typing...' : 'Several people are typing...'}</span>
      {:else}
        <span class="status-word" class:live={countsAsOnline(ui.dmUser, nowClock.t)}>{statusLabel}</span>
      {/if}
    </div>
  {:else if ui.mode === 'group'}
    {#if ui.group?.iconUrl}
      <img class="group-face" src={fileUrl(ui.group.iconUrl)} alt="" />
    {:else}
      <span class="group-face">{(ui.group?.name || 'G').slice(0, 1)}</span>
    {/if}
    <div class="dm-id">
      <h2>{titleName}</h2>
      <span class="status-word">{ui.group?.memberCount || (ui.group?.members || []).length || 0} members</span>
    </div>
  {:else}
    <h2>{titleName}</h2>
    {#if ui.mode !== 'thread'}
      <span class="topic">{voiceChat ? 'Voice chat' : (channel?.topic || '')}</span>
    {:else}
      <span class="topic"></span>
    {/if}
  {/if}
  {#if ui.mode === 'thread'}
    <button class="btn sm" onclick={() => threadAct((ui.thread?.followers || []).includes(ui.me?.id) ? 'unfollow' : 'follow')}>
      {(ui.thread?.followers || []).includes(ui.me?.id) ? 'Unfollow' : 'Follow'}
    </button>
    <button class="btn sm" onclick={() => { renaming = !renaming; threadName = ui.thread?.name || ''; }}>Edit</button>
    <button class="btn icon" title="Thread options" onclick={() => (threadMenu = !threadMenu)}><MoreHorizontal size={16} /></button>
  {/if}
  <div class="top-tools">
    <button type="button" class="bar-tool inbox-btn" class:on={ui.dock === 'inbox'} title="Inbox" onclick={toggleInbox}>
      <AtSign size={18} />
      {#if inboxBadge}<em class="inbox-badge">{inboxBadge > 99 ? '99+' : inboxBadge}</em>{/if}
    </button>
    {#if ui.mode === 'dm' || ui.mode === 'group'}
      <button type="button" class="bar-tool" title="Start a call" onclick={startCall}><Phone size={18} /></button>
      <button type="button" class="bar-tool" title="Start a video call" onclick={startCall}><Video size={18} /></button>
    {/if}
    {#if ui.mode === 'group'}
      <button type="button" class="bar-tool" title="Add members" onclick={() => (ui.dialog = { kind: 'add-group', group: ui.group })}><UserPlus size={18} /></button>
    {/if}
    <button type="button" class="bar-tool" class:on={muted} title="Notifications" onclick={() => (bell = !bell)}><Bell size={18} /></button>
    <button type="button" class="bar-tool" class:on={ui.dock === 'pins'} title="Pinned messages" onclick={() => toggleDock('pins')}><Pin size={18} /></button>
    <button type="button" class="bar-tool" class:on={ui.dock === 'media'} title={t('Media')} onclick={() => toggleDock('media')}><ImageIcon size={18} /></button>
    {#if ui.mode === 'chat' || ui.mode === 'thread'}
      <button type="button" class="bar-tool" class:on={ui.dock === 'threads'} title="Threads" onclick={() => toggleDock('threads')}><MessagesSquare size={18} /></button>
    {/if}
    {#if (ui.mode !== 'chat' && ui.mode !== 'thread') || ui.seeMembers !== false}
      <button type="button" class="bar-tool" class:on={(ui.mode === 'chat' || ui.mode === 'thread') ? ui.showMembers !== false : ui.dock === (ui.mode === 'group' ? 'group' : 'profile')} title={ui.mode === 'chat' || ui.mode === 'thread' ? 'Members' : 'Profile'} onclick={togglePeople}><UserRound size={18} /></button>
    {/if}
    <label class="top-search">
      <Search size={15} />
      <input placeholder={ui.mode === 'dm' ? t('Search') : t('Search') + ' ' + (ui.mode === 'group' ? (ui.group?.name || 'group') : titleName)} bind:value={ui.dockQuery} onfocus={() => (ui.dock = 'search')} />
    </label>
    <button type="button" class="bar-tool" title={look.theme === 'light' ? 'Switch to dark' : 'Switch to light'} onclick={() => setLook({ theme: look.theme === 'light' ? 'dark' : 'light' })}>
      {#if look.theme === 'light'}<Moon size={18} />{:else}<Sun size={18} />{/if}
    </button>
  </div>
</div>
{#if renaming && ui.mode === 'thread'}
  <form class="thread-rename" onsubmit={(e) => { e.preventDefault(); threadAct('rename', { name: threadName }); }}>
    <input bind:value={threadName} maxlength="100" />
    <button class="btn sm" type="submit">Save</button>
  </form>
{/if}
{#if threadMenu}
  <div class="thread-menu">
    <button type="button" onclick={() => threadAct('close')}>Close</button>
    <button type="button" class="danger" onclick={() => threadAct('delete')}>Delete</button>
  </div>
{/if}
{#if bell}
  <div class="bell-menu">
    <strong>{ui.mode === 'chat' || ui.mode === 'thread' ? 'Notification settings' : 'Mute chat'}</strong>
    {#if ui.mode === 'chat'}
      {#each [['default', 'Use server default'], ['all', 'All messages'], ['mentions', 'Only @mentions'], ['nothing', 'Nothing']] as [id, label]}
        <button type="button" class:on={channelNotify(ui.channelId) === id} onclick={() => { setChannelNotify(ui.channelId, id); bell = false; }}>{label}</button>
      {/each}
    {/if}
    <button type="button" onclick={() => { muteRoom(muteKey, 15 * 60 * 1000); bell = false; }}>For 15 minutes</button>
    <button type="button" onclick={() => { muteRoom(muteKey, 60 * 60 * 1000); bell = false; }}>For 1 hour</button>
    <button type="button" onclick={() => { muteRoom(muteKey, 8 * 60 * 60 * 1000); bell = false; }}>For 8 hours</button>
    <button type="button" onclick={() => { muteRoom(muteKey, 24 * 60 * 60 * 1000); bell = false; }}>For 24 hours</button>
    <button type="button" onclick={() => { muteRoom(muteKey, 'forever'); bell = false; }}>Until I turn it back on</button>
    {#if muted}<button type="button" onclick={() => { muteRoom(muteKey, 0); bell = false; }}>Unmute</button>{/if}
  </div>
{/if}
{#if showBoard}
  <div class="call-board" class:wide={!dmCallStrip && (serverCallBoard || stageBoard || (showBoard && ui.streamUi?.hideChat))} class:dm-strip={dmCallStrip} class:focus={!!(remoteSharer || mineStream)}>
    {#if viewingStage}
      <div class="stage-hall">
        <div class="stage-top">
          <Megaphone size={28} />
          <div>
            <p class="stage-kicker">{stageLive ? 'Live' : 'Stage'}</p>
            <h2>{stageChannel.name}</h2>
            <p>{stageMeta.topic || (stageLive ? 'Listeners are muted until a moderator brings them up.' : 'A moderator starts the stage. Everyone else joins to listen.')}</p>
          </div>
        </div>
        {#if !stageLive}
          {#if stageHost}
            <label class="stage-topic">
              <span>Topic</span>
              <input bind:value={stageTopic} maxlength="120" placeholder="What is this stage about?" />
            </label>
            <button type="button" class="btn brand" onclick={beginStage}>Start the Stage</button>
          {:else}
            <p>Waiting for a moderator to start this stage.</p>
          {/if}
        {:else}
          <section class="stage-block">
            <h3>Speakers — {stageSpeakers.length}</h3>
            <div class="stage-grid">
              {#each stageSpeakers as person (person.id)}
                <div class="person-tile" class:speaking={person.speaking} oncontextmenu={(e) => openMemberMenu(e, person, { channelId: ui.voice?.channelId || ui.voiceStage?.id, serverId: ui.voice?.serverId || ui.serverId })}>
                  <Avatar user={person} size={64} dot={false} />
                  <Name user={callLook(person)} color={callInk(person)} />
                  {#if person.muted}<em>Muted</em>{/if}
                  {#if stageHost && String(person.id) !== String(ui.me?.id)}
                    <span class="stage-actions">
                      <button type="button" onclick={() => runStage('audience', { userId: person.id })}>Move to audience</button>
                      <button type="button" onclick={() => runStage('disconnect', { userId: person.id })}>Disconnect</button>
                    </span>
                  {/if}
                </div>
              {:else}
                <p>No one is speaking yet.</p>
              {/each}
            </div>
          </section>
          <section class="stage-block">
            <h3>Audience — {stageAudience.length}</h3>
            <div class="stage-grid">
              {#each stageAudience as person (person.id)}
                <div class="person-tile" oncontextmenu={(e) => openMemberMenu(e, person, { channelId: ui.voice?.channelId || ui.voiceStage?.id, serverId: ui.voice?.serverId || ui.serverId })}>
                  <Avatar user={person} size={48} dot={false} />
                  <Name user={callLook(person)} color={callInk(person)} />
                  {#if person.hand}<em>Hand raised</em>{/if}
                  {#if stageHost && String(person.id) !== String(ui.me?.id)}
                    <span class="stage-actions">
                      <button type="button" onclick={() => runStage('speak', { userId: person.id })}>Bring up</button>
                      <button type="button" onclick={() => runStage('invite', { userId: person.id })}>Invite</button>
                      <button type="button" onclick={() => runStage('disconnect', { userId: person.id })}>Disconnect</button>
                    </span>
                  {/if}
                </div>
              {:else}
                <p>No listeners yet.</p>
              {/each}
            </div>
            <p>{stageAudience.length} listening · microphones off</p>
          </section>
          <div class="stage-actions">
            {#if !meOnStage}
              <button type="button" class="btn brand" onclick={enterAudience}>Join the audience</button>
              {#if stageHost}<button type="button" class="btn" onclick={enterAsSpeaker}>Join as speaker</button>{/if}
              {#if stageHost}<button type="button" class="btn" onclick={() => runStage('end')}>End stage</button>{/if}
            {:else if meOnStage.invited}
              <p>A moderator invited you to speak.</p>
              <button type="button" class="btn brand" onclick={() => runStage('answer', { accept: true })}>Accept</button>
              <button type="button" class="btn" onclick={() => runStage('answer', { accept: false })}>Decline</button>
            {:else if meOnStage.role !== 'speaker'}
              <button type="button" class="btn brand" onclick={() => runStage('hand', { up: !meOnStage.hand })}>
                <Hand size={16} /> {meOnStage.hand ? 'Lower hand' : 'Raise hand'}
              </button>
              {#if stageHost}<button type="button" class="btn" onclick={() => runStage('speak', { userId: ui.me.id })}>Speak</button>{/if}
            {/if}
          </div>
        {/if}
      </div>
    {:else if previewing}
      {@const here = ui.voiceRooms[ui.voiceStage.id] || []}
      <div class="voice-lobby">
        <Volume2 size={42} />
        <h2>{ui.voiceStage.name}</h2>
        {#if ui.voiceMusic[ui.voiceStage.id]}
          <div class="now-playing">
            <AudioLines size={16} />
            <div>
              <strong>{ui.voiceMusic[ui.voiceStage.id].title || 'YouTube'}</strong>
              <em>Playing now</em>
            </div>
          </div>
        {/if}
        {#if here.length}
          <div class="lobby-people">
            {#each here as person (person.id)}
              <div class="person-tile" class:speaking={person.speaking} oncontextmenu={(e) => openMemberMenu(e, person, { channelId: ui.voiceStage?.id, serverId: ui.serverId })}>
                <Avatar user={person} size={72} dot={false} />
                <span><Name user={callLook(person)} color={callInk(person)} />{#if person.bot}<span class="bot-tag">BOT</span>{/if}</span>
              </div>
            {/each}
          </div>
        {:else}
          <p>No one's here yet. Jump in and wait for people to show up.</p>
        {/if}
        <button type="button" class="btn brand" onclick={joinStaged}>Join Voice</button>
      </div>
    {:else}
    <div class="call-tiles">
      {#if remoteSharer && !ui.streamUi?.watching}
        <button type="button" class="watch-tile" onclick={watchStream}>Watch Stream</button>
      {/if}
      {#if mineStream || (ui.streamUi?.watching && (streamLive || remoteSharer))}
        <div class="stream-tile" class:main={!!ui.streamUi?.watching} onclick={() => (wideOpen ? dockStream() : setStream({ watching: true }))}>
          {#if ui.screen?.remote && !mineStream}
            <video class="call-video" autoplay playsinline use:attach={remoteScreen}></video>
          {:else if ui.screen?.local}
            <video class="call-video" autoplay playsinline muted use:attach={localScreen}></video>
          {/if}
          <div class="tile-hover" onclick={(event) => event.stopPropagation()}>
            <button type="button" title="Full screen" onclick={() => fillScreen()}><Maximize2 size={16} /></button>
            <button type="button" title="Pop out" onclick={popOutStream}><PictureInPicture2 size={16} /></button>
            {#if !mineStream}<button type="button" title="Stop watching" onclick={stopWatching}><EyeOff size={16} /></button>{/if}
            {#if wideOpen}<button type="button" title="Pop down" onclick={dockStream}><ChevronLeft size={16} /></button>{/if}
            {#if mineStream}<button type="button" title="Stream quality" onclick={() => (tileGear = !tileGear)}><Settings size={16} /></button>{/if}
          </div>
          {#if tileGear && mineStream}
            <div class="stream-gear tile-quality" onclick={(event) => event.stopPropagation()}>
              <StreamQuality compact />
            </div>
          {/if}
          <span class="tile-name">{#if sharer}<Name user={callLook(sharer)} color={callInk(sharer)} />{:else}Stream{/if}</span>
          {#if mineStream}<em class="watch-count"><Eye size={14} /> {watcherCount}</em>{/if}
        </div>
      {/if}
      {#if ui.voice?.music}
        <div class="now-playing">
          <AudioLines size={16} />
          <div>
            <strong>{ui.voice.music.title || 'YouTube'}</strong>
            <em>Playing in this call</em>
          </div>
        </div>
      {/if}
      <div class="call-people">
        {#each boardPeople as person (person.id)}
          <div class="person-tile" class:speaking={person.speaking} oncontextmenu={(e) => openMemberMenu(e, person, ui.voice && ui.voice.serverId !== 'call' ? { channelId: ui.voice.channelId, serverId: ui.voice.serverId } : null)}>
            <Avatar user={person} size={72} dot={false} />
            <span><Name user={callLook(person)} color={callInk(person)} />{#if person.bot}<span class="bot-tag">BOT</span>{/if}</span>
          </div>
        {/each}
      </div>
    </div>
    {/if}
    {#if ui.streamUi?.hideChat || previewing || dmCallStrip}
    <div class="call-controls">
      {#if stagePop === 'device' && callGear}
        <div class="stage-pop">
          <label>Microphone
            <select value={callGear.micId} onchange={(e) => setCallMic(e.target.value).then(refreshGear).catch((err) => toast(err.message))}>
              <option value="">Default</option>
              {#each callGear.mics as mic (mic.deviceId)}<option value={mic.deviceId}>{mic.label || 'Microphone'}</option>{/each}
            </select>
          </label>
          <label>Speakers
            <select value={callGear.speakerId} onchange={(e) => setCallSpeaker(e.target.value).then(refreshGear).catch((err) => toast(err.message))}>
              <option value="">Default</option>
              {#each callGear.speakers as speaker (speaker.deviceId)}<option value={speaker.deviceId}>{speaker.label || 'Speakers'}</option>{/each}
            </select>
          </label>
          <label class="check"><input type="checkbox" checked={callGear.noise} onchange={(e) => { setCallProcessing({ noise: e.target.checked }); refreshGear(); }} /> Noise suppression</label>
          <label class="check"><input type="checkbox" checked={callGear.echo} onchange={(e) => { setCallProcessing({ echo: e.target.checked }); refreshGear(); }} /> Echo cancellation</label>
        </div>
      {:else if stagePop === 'sound'}
        <div class="stage-pop">
          <strong>Soundboard</strong>
          <p>No sounds yet. This server has no sounds.</p>
        </div>
      {:else if stagePop === 'clip'}
        <div class="stage-pop">
          <strong>Clip</strong>
          <p>The last 30 seconds of your microphone stay on this device until you save them.</p>
          {#if clipUrl}<audio src={clipUrl} controls></audio>{/if}
          <button type="button" class="btn sm" onclick={saveClip}>Save last 30 seconds</button>
        </div>
      {/if}
      {#if viewingStage && ui.voice?.stage}
        {#if ui.voice.role === 'speaker'}
          <button type="button" class:on={ui.voice.muted} title={ui.voice.muted ? 'Unmute' : 'Mute'} onclick={toggleMute}>
            {#if ui.voice.muted}<MicOff size={18} />{:else}<Mic size={18} />{/if}
          </button>
        {/if}
        {#if stageHost}<button type="button" title="End stage" onclick={() => runStage('end')}>End stage</button>{/if}
        <button type="button" class="hang" title="Leave quietly" onclick={() => leaveVoice(true)}><PhoneOff size={18} /></button>
      {:else if previewing}
      {:else if inBoardCall}
        <button type="button" class:on={ui.voice.muted} title={ui.voice.muted ? 'Unmute' : 'Mute'} onclick={toggleMute}>
          {#if ui.voice.muted}<MicOff size={18} />{:else}<Mic size={18} />{/if}
        </button>
        <button type="button" class:on={ui.voice.deafened} title={ui.voice.deafened ? 'Undeafen' : 'Deafen'} onclick={toggleDeafen}>
          {#if ui.voice.deafened}<HeadphoneOff size={18} />{:else}<Headphones size={18} />{/if}
        </button>
        <button type="button" class:on={stagePop === 'device'} title="Call device" onclick={() => openStagePop('device')}><Settings size={18} /></button>
        <button type="button" class:on={ui.voice.sharing} title={ui.voice.sharing ? 'Stop sharing' : 'Share screen'} onclick={toggleShare}>
          <Monitor size={18} />
        </button>
        <button type="button" class:on={stagePop === 'sound'} title="Soundboard" onclick={() => openStagePop('sound')}><AudioLines size={18} /></button>
        <button type="button" class:on={stagePop === 'clip'} title="Clip the last few seconds" onclick={() => openStagePop('clip')}><Scissors size={18} /></button>
        <button type="button" class="hang" title="Disconnect" onclick={leaveVoice}><PhoneOff size={18} /></button>
      {:else}
        <button type="button" class="join-cam" title="Join call" onclick={joinOpenCall}><Video size={18} /></button>
        <button type="button" class="join-back" title="Join call" onclick={joinOpenCall}><Phone size={18} /></button>
      {/if}
      {#if !previewing}
        <button type="button" class="hide-chat" onclick={toggleCall}>Hide call</button>
        <button type="button" class="hide-chat" onclick={toggleChat}>{ui.streamUi?.hideChat ? 'Show chat' : 'Hide chat'}</button>
      {/if}
    </div>
    {/if}
  </div>
{/if}
<div class="messages" bind:this={box} onscroll={trackScroll} onwheel={onWheel} ontouchstart={onTouchStart} ontouchmove={onTouchMove}>
  <div class="msg-stream" bind:this={stream}>
  {#if ui.chatLoading && !ui.messages.length}
    <div class="skel-list" aria-hidden="true">
      {#each [78, 64, 86, 58, 72, 48] as width}
        <div class="skel">
          <span></span>
          <i style="width:{width}%"></i>
        </div>
      {/each}
    </div>
  {:else if !ui.messages.length}
    <div class="welcome">
      <h2>{ui.mode === 'dm' ? (ui.dmUser?.displayName || 'Direct message') : ui.mode === 'group' ? (ui.group?.name || 'Group') : ui.mode === 'thread' ? (ui.thread?.name || 'Thread') : voiceChat ? (voiceChat.name || 'Voice') : '#' + (channel?.name || 'channel')}</h2>
      <p>{ui.mode === 'dm' ? t('This is the start of your conversation.') : ui.mode === 'group' ? 'Welcome to the beginning of the ' + (ui.group?.name || 'group') + ' group.' : ui.mode === 'thread' ? 'Welcome to #' + (ui.thread?.name || 'thread') + '. This is the start of the thread.' : voiceChat ? 'This is the start of the chat in ' + (voiceChat.name || 'this voice channel') + '.' : t('This is the start of the channel. Say hi.')}</p>
    </div>
  {/if}
  {#each chatRows as row (row.key)}
    {#if row.kind === 'blocked'}
      <div class="blocked-fold">
        <EyeOff size={16} />
        <span>{row.count} blocked {row.count === 1 ? 'message' : 'messages'}</span>
        <button type="button" onclick={() => toggleBlocked(row.key)}>{row.open ? 'Hide' : 'Show'}</button>
      </div>
    {:else}
    {@const msg = row.msg}
    {@const index = row.index}
    {#if dayKey(msg.createdAt) && dayKey(msg.createdAt) !== dayKey(ui.messages[index - 1]?.createdAt)}
      <div class="day-line"><span>{dayLabel(msg.createdAt)}</span></div>
    {/if}
    {#if msg.kind === 'clyde'}
      <article class="clyde">
        <img class="clyde-av" src="./logo.webp?v=3" alt="" />
        <div class="clyde-body">
          <div class="clyde-head">
            <strong>Nebula</strong>
            <time>{time(msg.createdAt)}</time>
          </div>
          {#if msg.tone === 'friends'}
            <p>Your message could not be delivered. Send a friend request first and start the conversation once they've accepted.</p>
          {:else if msg.tone === 'links'}
            <p>Your message could not be delivered. They are not accepting links from you.</p>
          {:else if msg.tone === 'media'}
            <p>Your message could not be delivered. They are not accepting photos, videos, or files from you.</p>
          {:else}
            <p>Your message could not be delivered.</p>
          {/if}
          <p class="clyde-only"><Eye size={14} /> Only you can see this · <button type="button" onclick={() => dismissLocal(msg.id)}>Dismiss message</button></p>
        </div>
      </article>
    {:else if msg.system}
      <div class="call-note group-note">
        <Users size={16} />
        <span>{msg.content}</span>
        <time>{time(msg.createdAt)}</time>
      </div>
    {:else if msg.kind === 'call'}
      <div class="call-note">
        <Phone size={16} />
        <span>
          {#if callFace(msg) === 'missed' && String(msg.authorId) !== String(ui.me?.id)}
            You missed a call from <Name user={liveAuthor(msg.author)} />.
          {:else if callFace(msg) === 'missed'}
            Your call wasn't answered.
          {:else if callFace(msg) === 'declined'}
            The call was declined.
          {:else}
            <Name user={liveAuthor(msg.author)} /> started a call{msg.callSeconds ? ' that lasted ' + callLength(msg.callSeconds) : ''}.
            {#if msg.id === liveCallMessage}<button type="button" class="join-link" onclick={joinOpenCall}>Join the call</button>{/if}
          {/if}
        </span>
        <time>{time(msg.createdAt)}</time>
      </div>
    {:else}
    <article class="msg" class:has-reply={messageReplies(msg).length > 0} class:many={messageReplies(msg).length > 1} class:mentioned={mentionsMessage(msg)} class:picked={replyTargets.some((row) => row.id === msg.id)} class:menu-open={menu?.id === msg.id} class:pending={msg.pending} class:flash={flashId === msg.id} data-id={msg.id} onclick={(e) => onMessageClick(e, msg)} oncontextmenu={(e) => { if (!msg.pending && !msg.failed) openMenu(e, msg); }} onpointerdown={(e) => pressStart(e, msg)} onpointerup={pressEnd} onpointercancel={pressEnd} onpointerleave={pressEnd}>
      {#if !msg.pending && !msg.failed}
      <div class="msg-tools">
        {#each quickReacts as glyph}
          <button type="button" title="React" onclick={() => onReact(msg.id, glyph)}>{glyph}</button>
        {/each}
        <button type="button" class="msg-more" title="More" onclick={(e) => openMenu(e, msg)}><MoreHorizontal size={18} /></button>
      </div>
      {/if}
      {#if messageReplies(msg).length}
        <div class="reply-stack" class:many={messageReplies(msg).length > 1}>
          {#each messageReplies(msg) as reply (reply.id)}
            {@const person = replyPerson(reply)}
            {@const line = replyLine(reply.preview)}
            <button type="button" class="reply-ref" onclick={() => jumpTo(reply.id)}>
              <span class="reply-main">
                <i class="reply-spine"></i>
                <Avatar user={person} size={messageReplies(msg).length > 1 ? 12 : 16} dot={false} />
                <strong><Name user={person} /></strong>
                {#if line}<em>{line}</em>{/if}
              </span>
            </button>
          {/each}
        </div>
      {/if}
      <button type="button" class="msg-av" onpointerenter={() => { if (!msg.webhook) peekProfile(liveAuthor(msg.author)); }} onclick={(e) => { if (!msg.webhook) openPopout(liveAuthor(msg.author), e.clientX, e.clientY); }}>
        <Avatar user={liveAuthor(msg.author)} size={40} dot={false} />
      </button>
      <div class="msg-body">
        <div class="msg-head">
          <span class="msg-id"><button type="button" class="msg-name" onpointerenter={() => { if (!msg.webhook) peekProfile(liveAuthor(msg.author)); }} onclick={(e) => { if (!msg.webhook) openPopout(liveAuthor(msg.author), e.clientX, e.clientY); }}><strong><Name user={liveAuthor(msg.author)} color={nameInk(msg.author)} /></strong></button>{#if msg.webhook || msg.bot || msg.author?.bot}<span class="bot-tag">BOT</span>{/if}<NameExtras user={liveAuthor(msg.author)} /></span>
          <time>{time(msg.createdAt)}</time>
          {#if msg.editedAt}<span class="edited">(edited)</span>{/if}
        </div>
        {#if msg.forward}
          <p class="forward-tag">Forwarded from {msg.forward.name}</p>
        {/if}
        {#if msg.content && !msg.locked && !isSealedText(msg.content)}
          <div class="msg-content" class:jumbo={emojiScale(msg.content) === 'jumbo'} class:jumbo-mid={emojiScale(msg.content) === 'jumbo-mid'} class:jumbo-sm={emojiScale(msg.content) === 'jumbo-sm'}>{@html formatContent(msg.content, emoji, stickers, namesFor(msg), { plain: !prefs.messageFormatting, stillGifs: !prefs.autoplayGifs })}</div>
          {#each inviteSlugs(msg.content) as slug (slug)}
            <InviteCard {slug} />
          {/each}
        {/if}
        {#if prefs.linkPreviews}{#each msg.embeds || [] as embed, index (`${msg.id}-embed-${index}`)}
          <div class="hook-embed" style:border-color={embed.color ? '#' + embed.color.toString(16).padStart(6, '0') : ''}>
            {#if embed.title}<strong>{embed.title}</strong>{/if}
            {#if embed.description}<p>{embed.description}</p>{/if}
            {#if embed.fields?.length}
              <div class="hook-fields">
                {#each embed.fields as field, fieldIndex (`${msg.id}-field-${index}-${fieldIndex}`)}
                  <div><strong>{field.name}</strong><p>{field.value}</p></div>
                {/each}
              </div>
            {/if}
            {#if embed.footer}<span class="hook-foot">{embed.footer}</span>{/if}
            {#if embed.url}<a href={embed.url} target="_blank" rel="noopener noreferrer">{embed.url}</a>{/if}
          </div>
        {/each}
        {/if}
        {#if msg.files?.length}
          <div class="msg-files">
            {#each msg.files as file}
              <Attachment file={file} room={{ mode: ui.mode, dmUserId: ui.dmUser?.id || '', groupId: ui.group?.id || '', serverId: ui.serverId || '' }} />
            {/each}
          </div>
        {/if}
        {#if msg.failed}
          <button type="button" class="msg-fail" onclick={() => dismissLocal(msg.id)}>Couldn't send. {msg.error || 'Tap to remove.'}</button>
        {/if}
        {#if msg.poll}
          <PollCard poll={msg.poll} messageId={msg.id} />
        {/if}
        {#if msg.reactions?.length}
          <div class="reacts">
            {#each msg.reactions as react}
              <button type="button" class:on={react.me} title={reactWho(react)} onclick={() => onReact(msg.id, react.emoji)} onmouseenter={(e) => { showReactTip(e, react); loadReactors(msg); }} onmouseleave={() => (reactTip = null)}>
                {#if emojiSrc(react.emoji)}
                  <img src={emojiSrc(react.emoji)} alt={react.emoji} />
                {:else}
                  {react.emoji}
                {/if}
                <span>{react.count}</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
    </article>
    {/if}
    {/if}
  {/each}
  </div>
</div>
{#if behind}
  <button type="button" class="history-jump" onclick={pinBottom}>
    <strong>{t("You're viewing older messages")}</strong>
    <span>{t('Scroll down to see new messages')}</span>
  </button>
{/if}
{#if reactTip}
  <div class="react-tip" style="left:{reactTip.x}px;top:{reactTip.y}px">{reactTip.text}</div>
{/if}
{#if reactionView}
  {@const viewed = ui.messages.find((row) => row.id === reactionView)}
  {@const rows = viewed?.reactions || []}
  {@const chosen = rows.find((row) => row.emoji === reactionPick) || rows[0]}
  <div class="overlay react-overlay" role="presentation" onclick={() => (reactionView = '')}>
    <div class="sheet react-sheet" role="dialog" onclick={(e) => e.stopPropagation()}>
      <div class="sheet-h">
        <h3>Reactions</h3>
        <button class="btn icon" type="button" aria-label="Close" onclick={() => (reactionView = '')}><X size={16} /></button>
      </div>
      <div class="react-board">
        <aside>
          {#each rows as row}
            <button type="button" class:on={(chosen && chosen.emoji) === row.emoji} onclick={() => (reactionPick = row.emoji)}>
              {#if emojiSrc(row.emoji)}<img src={emojiSrc(row.emoji)} alt="" />{:else}<span>{row.emoji}</span>{/if}
              <em>{row.count}</em>
            </button>
          {/each}
        </aside>
        <div class="react-people">
          {#each chosen?.users || [] as person (person.id)}
            <button type="button" onclick={() => openPopout(person, window.innerWidth / 2, 120)}>
              <Avatar user={person} size={36} dot={false} />
              <span>
                <strong>{person.displayName || person.username}</strong>
                <em>@{person.username}</em>
              </span>
            </button>
          {:else}
            <p class="hint">Nobody is on this reaction.</p>
          {/each}
        </div>
      </div>
    </div>
  </div>
{/if}
{#if menu && phoneMenu}
  {@const current = ui.messages.find((msg) => msg.id === menu.id)}
  <div class="msg-sheet-back" role="presentation" onclick={() => (menu = null)}>
    <div class="msg-sheet" role="dialog" aria-label="Message actions" onclick={(e) => e.stopPropagation()}>
      {#if menu.react}
        <button type="button" class="sheet-back" onclick={() => (menu = { ...menu, react: false })}><ChevronLeft size={18} /> Quick reactions</button>
        <Picker onpick={(emoji) => current && onReact(current.id, emoji)} />
      {:else}
        <div class="menu-reacts">
          {#each holdReacts as glyph}
            <button type="button" onclick={() => current && onReact(current.id, glyph)}>{glyph}</button>
          {/each}
          <button type="button" class="react-more" title="All emoji" onclick={() => (menu = { ...menu, react: true })}><Smile size={22} /></button>
        </div>
        {#if current?.reactions?.length}
          <button type="button" onclick={() => openReactions(current)}><SmilePlus size={16} /> View Reactions</button>
        {/if}
        {#if current && menu.mine}
          <button type="button" onclick={() => beginEdit(current)}><Pencil size={16} /> Edit Message</button>
        {/if}
        {#if current}
          <button type="button" onclick={() => beginReply(current)}><Reply size={16} /> {replyTargets.some((row) => row.id === current.id) ? 'Remove Reply' : 'Reply'}</button>
          <button type="button" onclick={() => beginForward(current)}><Forward size={16} /> Forward</button>
          <button type="button" onclick={() => onPin(current)}><Pin size={16} /> {current.pinned ? 'Unpin Message' : 'Pin Message'}</button>
          {#if developerMode()}
            <button type="button" onclick={() => copyText(current.id, 'message ID')}>Copy Message ID</button>
            <button type="button" onclick={() => copyText(current.author?.id, 'user ID')}>Copy User ID</button>
          {/if}
          {#if ui.mode === 'chat'}
            <button type="button" onclick={() => createThread(current)}><MessagesSquare size={16} /> Create Thread</button>
          {/if}
          <button type="button" onclick={() => { copyText(messageLink(current), 'message link'); menu = null; }}><Link size={16} /> Copy Message Link</button>
          <button type="button" onclick={() => { markUnread(current); menu = null; }}><Mail size={16} /> Mark Unread</button>
          {#if !menu.mine}
            <button type="button" class="danger" onclick={() => { ui.dialog = { kind: 'user-report', user: current.author, message: current }; menu = null; }}><Flag size={16} /> Report Message</button>
          {/if}
        {/if}
        {#if current && menu.mine}
          <button type="button" class="danger" onclick={() => onDelete(current.id)}><Trash2 size={16} /> Delete Message</button>
        {/if}
      {/if}
    </div>
  </div>
{:else if menu}
  {@const current = ui.messages.find((msg) => msg.id === menu.id)}
  <div class="msg-menu" style="left:{menu.x}px;top:{menu.y}px" onclick={(e) => e.stopPropagation()}>
    {#if current?.reactions?.length}
      <button type="button" onclick={() => openReactions(current)}><SmilePlus size={16} /> View Reactions</button>
    {/if}
    <button type="button" onclick={() => (menu = { ...menu, react: !menu.react })}><SmilePlus size={16} /> Add Reaction</button>
    {#if menu.react}
      <div class="react-picker" style="left:{menu.x + 636 < window.innerWidth ? menu.x + 228 : Math.max(8, menu.x - 416)}px;top:{Math.max(8, Math.min(menu.y, window.innerHeight - 500))}px">
        <Picker onpick={(emoji) => current && onReact(current.id, emoji)} />
      </div>
    {/if}
    {#if current && menu.mine}
      <button type="button" onclick={() => beginEdit(current)}><Pencil size={16} /> Edit Message</button>
    {/if}
    {#if current}
      <button type="button" onclick={() => beginReply(current)}><Reply size={16} /> {replyTargets.some((row) => row.id === current.id) ? 'Remove Reply' : 'Reply'}</button>
      <button type="button" onclick={() => beginForward(current)}><Forward size={16} /> Forward</button>
      <button type="button" onclick={() => onPin(current)}><Pin size={16} /> {current.pinned ? 'Unpin Message' : 'Pin Message'}</button>
      {#if developerMode()}
        <button type="button" onclick={() => copyText(current.id, 'message ID')}>Copy Message ID</button>
        <button type="button" onclick={() => copyText(current.author?.id, 'user ID')}>Copy User ID</button>
      {/if}
      {#if ui.mode === 'chat'}
        <button type="button" onclick={() => createThread(current)}><MessagesSquare size={16} /> Create Thread</button>
      {/if}
      <button type="button" onclick={() => { copyText(messageLink(current), 'message link'); menu = null; }}><Link size={16} /> Copy Message Link</button>
      <button type="button" onclick={() => { markUnread(current); menu = null; }}><Mail size={16} /> Mark Unread</button>
      {#if !menu.mine}
        <button type="button" class="danger" onclick={() => { ui.dialog = { kind: 'user-report', user: current.author, message: current }; menu = null; }}><Flag size={16} /> Report Message</button>
      {/if}
    {/if}
    {#if current && menu.mine}
      <button type="button" class="danger" onclick={() => onDelete(current.id)}><Trash2 size={16} /> Delete Message</button>
    {/if}
  </div>
{/if}
<div class="composer-wrap">
  {#if ui.picker}
    <Picker />
  {/if}
  <p class="typing" class:on={!!typingPhrase.kind} aria-live="polite">
    <span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span>
    {#if typingPhrase.kind === 'one'}
      <strong>{typingPhrase.names[0]}</strong> is typing...
    {:else if typingPhrase.kind === 'two'}
      <strong>{typingPhrase.names[0]}</strong> and <strong>{typingPhrase.names[1]}</strong> are typing...
    {:else if typingPhrase.kind === 'many'}
      Several people are typing...
    {/if}
  </p>
  {#if replyTargets.length}
    <div class="compose-note reply-note">
      <span class="reply-label">
        <span>Replying to</span>
        {#each replyPeople as person (person.id || person.username || person.displayName)}
          <Avatar user={person} size={16} dot={false} />
          <Name user={person} />
        {/each}
      </span>
      <button type="button" class="btn icon" title="Cancel reply" onclick={() => (ui.reply = null)}>✕</button>
    </div>
  {/if}
  {#if ui.editing}
    <div class="compose-note">
      <strong>Editing message</strong>
      <button type="button" class="btn icon" onclick={() => { ui.editing = null; ui.composer = ''; }}>✕</button>
    </div>
  {/if}
  {#if mentionChoices.length}
    <div class="mention-menu">
      {#each mentionChoices as person, index}
        <button type="button" class:on={index === mentionPick} onmousedown={(e) => e.preventDefault()} onclick={() => applyMention(person)}>
          <strong>@{person.username}</strong>
          <span>{person.detail || person.displayName || ''}</span>
        </button>
      {/each}
    </div>
  {/if}
  {#if drafts.length}
    <div class="staged">
      {#each drafts as row, index (row.id)}
        <div class="staged-card">
          <div class="staged-tools">
            <button type="button" title={row.spoiler ? 'Remove spoiler' : 'Mark as spoiler'} onclick={() => toggleSpoiler(row.id)}>
              {#if row.spoiler}<EyeOff size={14} />{:else}<Eye size={14} />{/if}
            </button>
            <button type="button" title="Modify attachment" onclick={() => openEdit(index)}><Pencil size={14} /></button>
            <button type="button" class="danger" title="Remove attachment" onclick={() => removeDraft(row.id)}><Trash2 size={14} /></button>
          </div>
          {#if row.spoiler}
            <div class="staged-cover"><span>SPOILER</span></div>
          {:else if row.audio}
            <audio src={row.preview} controls preload="metadata"></audio>
          {:else if row.poster || row.image}
            <img src={row.poster || row.preview} alt={row.alt || row.name} />
          {:else if row.video}
            <video src={row.preview} muted playsinline preload="auto" autoplay={!!prefs.mediaAutoplay && prefs.autoMedia !== false}></video>
          {:else}
            <div class="staged-cover"><span>FILE</span></div>
          {/if}
          <em>{row.name}</em>
        </div>
      {/each}
    </div>
  {/if}
  {#if dmBlocked}
    <div class="composer blocked-bar">
      <span>You cannot send messages to a user you have blocked.</span>
      <button type="button" onclick={unblockDm}>Unblock</button>
    </div>
  {:else if noChannelSend}
    <div class="composer blocked-bar">
      <span>You don't have permissions to this channel</span>
    </div>
  {:else}
  <form class="composer" onsubmit={(e) => { e.preventDefault(); submitComposer(); }}>
    {#if voiceRecording || voicePreview}
      <div class="voice-draft">
        <button type="button" class="btn icon" title="Discard" onclick={cancelVoice}><Trash2 size={18} /></button>
        {#if voiceRecording}
          <span class="rec-dot"></span>
          <span class="rec-time">{voiceClock(voiceSeconds)}</span>
          <button type="button" class="btn icon mic-btn recording" title="Stop" onclick={stopVoice}><Square size={16} /></button>
        {:else}
          <audio src={voicePreview.url} controls preload="metadata"></audio>
          <button type="button" class="btn brand voice-send" onclick={sendVoice}>Send</button>
        {/if}
      </div>
    {:else}
    <button type="button" class="btn icon attach-toggle" title="Attach" disabled={locked} onclick={() => { ui.attachOpen = !ui.attachOpen; ui.picker = ''; }}>
      <Plus size={20} />
    </button>
    {#if ui.attachOpen}
      <div class="attach-menu">
        <label class="attach-file" for="nebula-file">
          <FileUp size={16} /> Upload a File
        </label>
        {#if !ui.editing}
          <button type="button" onclick={openPoll}>
            <ChartColumn size={16} /> Create a Poll
          </button>
        {/if}
      </div>
    {/if}
    <textarea
      bind:this={composerEl}
      bind:value={ui.composer}
      rows="1"
      onkeydown={onComposerKey}
      onpaste={onPaste}
      onkeyup={noteKeyUp}
      oninput={syncMention}
      onfocus={onComposerFocus}
      onblur={noteTypingBlur}
      maxlength="2000"
      spellcheck={prefs.spellcheck !== false}
      disabled={locked}
      placeholder=""
    ></textarea>
    {#if prefs.emojiSuggestions !== false}<button type="button" class="btn icon picker-toggle" title="Emoji, stickers, and GIFs" disabled={locked} onclick={() => openPicker('emoji')}><Smile size={20} /></button>{/if}
    <button type="button" class="btn icon mic-btn" title="Voice message" disabled={locked} onclick={startVoice}><Mic size={18} /></button>
    {/if}
    <input id="nebula-file" class="file-input" type="file" accept="image/*,video/*,audio/*,.gif,.png,.jpg,.jpeg,.webp,.mp4,.webm,.mov,.mp3,.m4a,.wav,.ogg" multiple onchange={onFiles} />
    {#if callDock}
      <div class="voice-dock" class:compact={showBoard}>
        <button type="button" class="voice-dock-copy" title={ui.voice?.name || 'Call'} onclick={openCallPlace}>
          {#if !showBoard}<span class="voice-status-dot" aria-hidden="true"></span>{/if}
          <strong>{ui.voice?.name || 'Call'}</strong>
        </button>
        <div class="call-controls">
          {#if stagePop === 'device' && callGear}
            <div class="stage-pop">
              <label>Microphone
                <select value={callGear.micId} onchange={(e) => setCallMic(e.target.value).then(refreshGear).catch((err) => toast(err.message))}>
                  <option value="">Default</option>
                  {#each callGear.mics as mic (mic.deviceId)}<option value={mic.deviceId}>{mic.label || 'Microphone'}</option>{/each}
                </select>
              </label>
              <label>Speakers
                <select value={callGear.speakerId} onchange={(e) => setCallSpeaker(e.target.value).then(refreshGear).catch((err) => toast(err.message))}>
                  <option value="">Default</option>
                  {#each callGear.speakers as speaker (speaker.deviceId)}<option value={speaker.deviceId}>{speaker.label || 'Speakers'}</option>{/each}
                </select>
              </label>
              <label class="check"><input type="checkbox" checked={callGear.noise} onchange={(e) => { setCallProcessing({ noise: e.target.checked }); refreshGear(); }} /> Noise suppression</label>
              <label class="check"><input type="checkbox" checked={callGear.echo} onchange={(e) => { setCallProcessing({ echo: e.target.checked }); refreshGear(); }} /> Echo cancellation</label>
            </div>
          {:else if stagePop === 'sound'}
            <div class="stage-pop">
              <strong>Soundboard</strong>
              <p>No sounds yet. This server has no sounds.</p>
            </div>
          {:else if stagePop === 'clip'}
            <div class="stage-pop">
              <strong>Clip</strong>
              <p>The last 30 seconds of your microphone stay on this device until you save them.</p>
              {#if clipUrl}<audio src={clipUrl} controls></audio>{/if}
              <button type="button" class="btn sm" onclick={saveClip}>Save last 30 seconds</button>
            </div>
          {/if}
          {#if ui.voice}
            <button type="button" class:on={ui.voice.muted} title={ui.voice.muted ? 'Unmute' : 'Mute'} onclick={toggleMute}>
              {#if ui.voice.muted}<MicOff size={18} />{:else}<Mic size={18} />{/if}
            </button>
            <button type="button" class:on={ui.voice.deafened} title={ui.voice.deafened ? 'Undeafen' : 'Deafen'} onclick={toggleDeafen}>
              {#if ui.voice.deafened}<HeadphoneOff size={18} />{:else}<Headphones size={18} />{/if}
            </button>
            <button type="button" class:on={stagePop === 'device'} title="Call device" onclick={() => openStagePop('device')}><Settings size={18} /></button>
            <button type="button" class:on={ui.voice.sharing} title={ui.voice.sharing ? 'Stop sharing' : 'Share screen'} onclick={toggleShare}>
              <Monitor size={18} />
            </button>
            <button type="button" class="hang" title="Disconnect" onclick={() => leaveVoice(!!ui.voice?.stage)}><PhoneOff size={18} /></button>
          {:else}
            <button type="button" class="join-back" title="Join call" onclick={joinOpenCall}><Phone size={18} /></button>
          {/if}
          {#if ui.voice || showBoard}
            <button type="button" class="hide-chat" onclick={toggleCall}>{showBoard ? 'Hide call' : 'Show call'}</button>
          {/if}
          {#if showBoard}
            <button type="button" class="hide-chat" onclick={toggleChat}>{ui.streamUi?.hideChat ? 'Show chat' : 'Hide chat'}</button>
          {/if}
        </div>
      </div>
    {/if}
  </form>
  {/if}
  {#if pollOpen}
    <div class="poll-overlay" role="presentation" onclick={() => (pollOpen = false)}>
      <div class="poll-sheet" role="dialog" aria-label="Create a poll" onclick={(e) => e.stopPropagation()}>
        <div class="row">
          <h3>Create a Poll</h3>
          <button type="button" class="btn icon" onclick={() => (pollOpen = false)}>✕</button>
        </div>
        <div class="field">
          <label for="poll-question">Question</label>
          <input id="poll-question" bind:value={pollQuestion} maxlength="300" placeholder="Ask a question" />
        </div>
        <p class="label">Answers</p>
        {#each pollAnswers as row, index (row.id)}
          <div class="poll-answer">
            <input bind:value={row.text} maxlength="100" placeholder={'Answer ' + (index + 1)} />
            <button type="button" class="btn icon" title="Remove answer" onclick={() => removePollAnswer(row.id)}><Trash2 size={16} /></button>
          </div>
        {/each}
        {#if pollAnswers.length < 10}
          <button type="button" class="btn poll-add" onclick={addPollAnswer}>Add answer</button>
        {/if}
        <div class="field">
          <label for="poll-hours">Duration</label>
          <select id="poll-hours" value={pollHours} onchange={(e) => (pollHours = Number(e.target.value))}>
            <option value={1}>1 hour</option>
            <option value={4}>4 hours</option>
            <option value={24}>1 day</option>
            <option value={72}>3 days</option>
            <option value={168}>1 week</option>
          </select>
        </div>
        <label class="spoiler-check">
          <input type="checkbox" bind:checked={pollMulti} />
          Allow multiple answers
        </label>
        <div class="modify-actions">
          <button type="button" class="btn" onclick={() => (pollOpen = false)}>Cancel</button>
          <button type="button" class="btn brand" disabled={!pollReady || pollBusy} onclick={createPoll}>Create</button>
        </div>
      </div>
    </div>
  {/if}
  {#if editAt >= 0 && drafts[editAt]}
    <div class="poll-overlay" role="presentation" onclick={() => (editAt = -1)}>
      <div class="poll-sheet modify-sheet" role="dialog" onclick={(e) => e.stopPropagation()}>
        <div class="row">
          <h3>Modify Attachment</h3>
          <button type="button" class="btn icon" onclick={() => (editAt = -1)}>✕</button>
        </div>
        {#if (drafts[editAt].poster || drafts[editAt].image) && !editSpoiler}
          <img class="modify-preview" src={drafts[editAt].poster || drafts[editAt].preview} alt={editAlt || editName} />
        {:else if drafts[editAt].video && !editSpoiler}
          <video class="modify-preview" src={drafts[editAt].preview} muted playsinline preload="auto"></video>
        {:else if drafts[editAt].audio && !editSpoiler}
          <audio class="modify-preview" src={drafts[editAt].preview} controls preload="metadata"></audio>
        {:else}
          <div class="staged-cover modify-cover"><span>{editSpoiler ? 'SPOILER' : 'FILE'}</span></div>
        {/if}
        <div class="field">
          <label for="file-name">Filename</label>
          <input id="file-name" bind:value={editName} maxlength="80" />
        </div>
        <div class="field">
          <label for="file-alt">Description (Alt Text)</label>
          <textarea id="file-alt" bind:value={editAlt} maxlength="300" rows="3" placeholder="Add a description"></textarea>
        </div>
        <label class="spoiler-check">
          <input type="checkbox" bind:checked={editSpoiler} />
          Mark as spoiler
        </label>
        <div class="modify-actions">
          <button type="button" class="btn" onclick={() => (editAt = -1)}>Cancel</button>
          <button type="button" class="btn brand" onclick={saveEdit}>Save</button>
        </div>
      </div>
    </div>
  {/if}
  {#if forward}
    <div class="poll-overlay" role="presentation" onclick={() => (forward = null)}>
      <div class="poll-sheet" role="dialog" onclick={(e) => e.stopPropagation()}>
        <div class="row">
          <h3>Forward message</h3>
          <button type="button" class="btn icon" onclick={() => (forward = null)}>✕</button>
        </div>
        <p class="hint">{previewText(forward)}</p>
        {#if forwardBusy && !forwardTargets.channels.length && !forwardTargets.dms.length}
          <p class="hint">Loading places you can send…</p>
        {/if}
        <p class="label">Direct messages</p>
        {#each forwardTargets.dms as dm}
          <button type="button" class="forward-row" disabled={forwardBusy} onclick={() => sendForward({ userId: dm.id, boxKey: dm.boxKey, name: dm.name, canSendLinks: dm.canSendLinks, canSendMedia: dm.canSendMedia })}>{dm.name}</button>
        {:else}
          <p class="hint">No direct messages yet.</p>
        {/each}
        <p class="label">Channels you can send in</p>
        {#each forwardTargets.channels as ch}
          <button type="button" class="forward-row" disabled={forwardBusy} onclick={() => sendForward({ channelId: ch.channelId, serverId: ch.serverId })}>{ch.serverName} · #{ch.name}</button>
        {:else}
          <p class="hint">No text channels you can send in.</p>
        {/each}
      </div>
    </div>
  {/if}
</div>
</div>
{#if miniOpen}
  <div class="mini-stream">
    <button type="button" class="mini-back" onclick={openWide}><ChevronLeft size={16} /> {ui.voice?.name || 'Call'}</button>
    {#key ui.screen?.at}
      {#if ui.screen?.remote && !mineStream}
        <video autoplay playsinline use:attach={remoteScreen}></video>
      {:else if ui.screen?.local}
        <video autoplay playsinline muted use:attach={localScreen}></video>
      {/if}
    {/key}
    <div class="mini-bar">
      <strong>{#if sharer}<Name user={callLook(sharer)} color={callInk(sharer)} />{:else}Stream{/if}</strong>
      {#if mineStream}<em class="watch-count"><Eye size={14} /> {watcherCount}</em>{/if}
      <button type="button" title="Pop out" onclick={popOutStream}><PictureInPicture2 size={16} /></button>
      {#if mineStream}
        <button type="button" title="Stream settings" onclick={() => (gearOpen = !gearOpen)}><Settings size={16} /></button>
      {/if}
      <button type="button" title={mineStream ? 'Hide preview' : 'Stop watching'} onclick={stopWatching}><X size={16} /></button>
    </div>
    {#if gearOpen && mineStream}
      <div class="stream-gear">
        <StreamQuality compact />
        <button type="button" onclick={() => { gearOpen = false; toggleShare(); }}>Stop streaming</button>
        <button type="button" onclick={() => { gearOpen = false; changeShare(); }}>Change stream</button>
      </div>
    {/if}
  </div>
{/if}
{#if ui.dock}<Dock />{/if}
{#if streamFull}
  <div class="stream-full-stage" use:portal>
    <video autoplay playsinline muted use:attach={liveScreen()}></video>
    <button type="button" class="stream-full-exit" onclick={() => exitStreamFull()}>Exit full screen</button>
  </div>
{/if}
</div>
