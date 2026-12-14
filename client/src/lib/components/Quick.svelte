<script>
  import { MessageSquare, X, ChevronLeft, ExternalLink, Phone, EyeOff, Mic, Square, Trash2 } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Attachment from './Attachment.svelte';
  import { ui, openQuick, closeQuick, openDm, loadDms, toast, deliveryTone, relation, revealList, prepareRoom, sealRoomText, sendDmVoice } from '../state.svelte.js';
  import { api } from '../api.js';
  import { isSealedText } from '../vault.js';
  import { formatContent, emojiScale } from '../format.js';
  import { startCall } from '../voice.js';

  let messages = $state([]);
  let person = $state(null);
  let draft = $state('');
  let sending = $state(false);
  let loading = $state(false);
  let log = $state(null);
  let dock = $state(null);
  let follow = true;
  let dragging = $state(false);
  let serial = 0;
  let pos = $state(readPlace());
  const quickTyping = $derived(!!(ui.quickUser && ui.dmTyping && ui.dmTyping[ui.quickUser.id]));
  let typeToken = 0;
  const miniWindow = typeof location !== 'undefined' && new URLSearchParams(location.search).get('mini') === '1';
  let popped = $state(false);
  let slot = $state(null);
  let pipWin = null;
  let pipAt = { x: 80, y: 80 };

  function readPlace() {
    try {
      const saved = JSON.parse(localStorage.getItem('nebula-quick-pos') || 'null');
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) && Number.isFinite(saved.w)) return saved;
    } catch (_) {}
    return null;
  }

  const dockStyle = $derived(
    popped
      ? 'position:fixed;inset:0;width:100%;height:100%;right:auto;bottom:auto;margin:0;border-radius:0;box-shadow:none;'
      : (!miniWindow && pos ? `left:${pos.x}px;top:${pos.y}px;right:auto;bottom:auto;width:${pos.w}px;` : '')
  );

  const who = $derived(person && ui.quickUser && String(person.id) === String(ui.quickUser.id) ? { ...ui.quickUser, ...person } : ui.quickUser);
  const unread = $derived(Object.values(ui.activity.dms || {}).reduce((sum, row) => sum + (Number(row?.unread) || 0), 0));
  const hidden = $derived(!miniWindow && (ui.mode === 'dm' || ui.mode === 'group' || ui.mode === 'friends' || ui.mode === 'add'));
  const rows = $derived([...(ui.dms || [])].filter((dm) => dm.other).sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0)));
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
  const names = $derived.by(() => {
    const list = [];
    for (const person of [ui.me, who]) {
      if (!person) continue;
      if (person.username) list.push(person.username);
      if (person.displayName) list.push(person.displayName);
      for (const alias of person.aliases || []) if (alias) list.push(alias);
    }
    return list;
  });

  function time(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const clock = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (d.toDateString() === new Date().toDateString()) return clock;
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + clock;
  }

  function textOf(msg) {
    return String(msg?.content || '').trim();
  }

  function onScroll(event) {
    const node = event.currentTarget;
    follow = node.scrollHeight - node.scrollTop - node.clientHeight < 48;
  }

  async function refresh(id, full) {
    const mine = ++serial;
    const after = !full && messages.length ? messages[messages.length - 1]?.id : '';
    const query = full || !after ? '?all=1' : '?after=' + encodeURIComponent(after);
    const where = { mode: 'dm', dmUserId: id };
    await prepareRoom(where);
    const data = await api('/api/dms/' + encodeURIComponent(id) + '/messages' + query);
    if (mine !== serial || !ui.quickUser || String(ui.quickUser.id) !== String(id)) return;
    let incoming = await revealList(data.messages || [], where);
    if (incoming.some((msg) => msg && (msg.locked || isSealedText(msg.content)))) incoming = await revealList(data.messages || [], where);
    incoming = incoming.filter((msg) => msg && !msg.locked && !isSealedText(msg.content));
    const locals = messages.filter((msg) => String(msg.id || '').startsWith('local-'));
    const withLocal = (rows) => {
      if (!locals.length) return rows;
      const seen = new Set(rows.map((msg) => msg.id));
      return [...rows, ...locals.filter((msg) => !seen.has(msg.id))];
    };
    if (full || !after || data.mode !== 'delta') {
      if (!incoming.length && (data.messages || []).length && messages.length) {
        loading = false;
        return;
      }
      messages = withLocal(incoming);
    } else if (incoming.length) {
      const seen = new Set(messages.map((msg) => msg.id));
      messages = withLocal([...messages.filter((msg) => !String(msg.id || '').startsWith('local-')), ...incoming.filter((msg) => msg && !seen.has(msg.id))]);
    }
    if (data.other) person = data.other;
    loading = false;
  }

  function miniHref() {
    const url = new URL(location.href);
    url.searchParams.set('mini', '1');
    url.hash = '';
    return url.toString();
  }

  function rememberMiniUser() {
    try {
      const user = ui.quickUser;
      localStorage.setItem('nebula-mini-user', user?.id ? JSON.stringify({
        id: user.id,
        username: user.username || '',
        displayName: user.displayName || '',
        avatarUrl: user.avatarUrl || '',
        avatarColor: user.avatarColor || '',
        status: user.status || '',
      }) : '');
    } catch (_) {}
  }

  function placeForEdge(pointer, width, height) {
    let x = pointer.sx - 48;
    let y = Math.max(0, pointer.sy - 28);
    if (pointer.x >= window.innerWidth - 2) x = pointer.sx + 16;
    else if (pointer.x <= 2) x = pointer.sx - width - 16;
    if (pointer.y <= 2) y = pointer.sy - height - 16;
    else if (pointer.y >= window.innerHeight - 2) y = pointer.sy + 16;
    return { x: Math.round(x), y: Math.round(y) };
  }

  function copyMiniStyles(doc) {
    for (const node of document.querySelectorAll('link[rel="stylesheet"], style')) {
      try { doc.head.appendChild(node.cloneNode(true)); } catch (_) {}
    }
  }

  function restoreDock() {
    popped = false;
    pipWin = null;
    if (dock && slot && dock.parentElement !== slot) slot.appendChild(dock);
  }

  function movePip(x, y) {
    pipAt = { x, y };
    try { pipWin?.moveTo(x, y); } catch (_) {}
  }

  function openPicture(spot, width, height) {
    const api = window.documentPictureInPicture;
    if (!api || typeof api.requestWindow !== 'function' || !dock) return false;
    const existing = api.window;
    if (existing && !existing.closed) {
      pipWin = existing;
      popped = true;
      movePip(spot.x, spot.y);
      try { existing.focus(); } catch (_) {}
      return true;
    }
    const opening = api.requestWindow({ width, height });
    opening.then((pip) => {
      pipWin = pip;
      pipAt = spot;
      copyMiniStyles(pip.document);
      pip.document.title = 'Messages';
      pip.document.documentElement.classList.add('mini-app');
      pip.document.body.style.margin = '0';
      pip.document.body.style.background = '#1a1b22';
      pip.document.body.style.overflow = 'hidden';
      popped = true;
      pip.document.body.appendChild(dock);
      movePip(spot.x, spot.y);
      pip.addEventListener('pagehide', () => restoreDock(), { once: true });
    }).catch(() => {
      toast('Could not move Messages onto another screen');
    });
    return true;
  }

  function detachMini(pointer) {
    const width = Math.round(dock?.getBoundingClientRect().width || 360);
    const height = Math.round(dock?.getBoundingClientRect().height || 560);
    const spot = placeForEdge(pointer, width, height);
    const desktop = window.nebulaDesktop;
    if (desktop?.openMini) {
      rememberMiniUser();
      desktop.openMini({ url: miniHref(), x: spot.x, y: spot.y, width, height });
      ui.quickOpen = false;
      return true;
    }
    if (desktop) return openPicture(spot, width, height);
    rememberMiniUser();
    const win = window.open(miniHref(), 'nebula-mini', `popup=yes,width=${width},height=${height},left=${spot.x},top=${spot.y}`);
    if (!win) {
      toast('Allow pop-ups to move Messages onto another screen');
      return false;
    }
    try { win.moveTo(spot.x, spot.y); } catch (_) {}
    ui.quickOpen = false;
    return true;
  }

  function dragPip(event) {
    if (!pipWin || pipWin.closed) return;
    const startX = event.screenX;
    const startY = event.screenY;
    const originX = pipAt.x;
    const originY = pipAt.y;
    const target = event.currentTarget;
    try { target.setPointerCapture?.(event.pointerId); } catch (_) {}
    const move = (e) => movePip(Math.round(originX + (e.screenX - startX)), Math.round(originY + (e.screenY - startY)));
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    event.preventDefault();
  }

  function startDrag(event) {
    if (miniWindow || event.button !== 0) return;
    const target = event.target;
    if (target instanceof Element && target.closest('button')) return;
    if (popped) {
      dragPip(event);
      return;
    }
    const node = dock;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = rect.left;
    const originY = rect.top;
    const width = rect.width;
    let pointer = { x: event.clientX, y: event.clientY, sx: event.screenX, sy: event.screenY };
    dragging = true;
    const move = (e) => {
      pointer = { x: e.clientX, y: e.clientY, sx: e.screenX, sy: e.screenY };
      const maxX = Math.max(8, window.innerWidth - width - 8);
      const maxY = Math.max(8, window.innerHeight - 56);
      pos = {
        x: Math.min(maxX, Math.max(8, originX + (e.clientX - startX))),
        y: Math.min(maxY, Math.max(8, originY + (e.clientY - startY))),
        w: width,
      };
    };
    const up = () => {
      dragging = false;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      const atEdge = pointer.x <= 2 || pointer.y <= 2 || pointer.x >= window.innerWidth - 2 || pointer.y >= window.innerHeight - 2;
      if (atEdge && detachMini(pointer)) return;
      try { localStorage.setItem('nebula-quick-pos', JSON.stringify(pos)); } catch (_) {}
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    event.preventDefault();
  }

  let openId = '';
  let shownBlocked = $state({});

  function quickBlocked(msg) {
    if (!msg || msg.kind === 'clyde') return false;
    const id = msg.author?.id;
    if (!id || (ui.me && String(id) === String(ui.me.id))) return false;
    return relation(id) === 'blocked';
  }

  function toggleQuickBlocked(key) {
    shownBlocked = { ...shownBlocked, [key]: !shownBlocked[key] };
  }

  const quickRows = $derived.by(() => {
    const list = messages || [];
    const open = shownBlocked;
    const out = [];
    let i = 0;
    while (i < list.length) {
      if (!quickBlocked(list[i])) {
        out.push({ kind: 'msg', key: list[i].id, msg: list[i] });
        i += 1;
        continue;
      }
      const start = i;
      while (i < list.length && quickBlocked(list[i])) i += 1;
      const key = 'blocked-' + list[start].id;
      out.push({ kind: 'blocked', key, count: i - start, open: !!open[key] });
      if (open[key]) {
        for (let j = start; j < i; j += 1) out.push({ kind: 'msg', key: list[j].id, msg: list[j] });
      }
    }
    return out;
  });

  $effect(() => {
    const id = (ui.quickOpen && ui.quickUser?.id) || '';
    if (id !== openId) {
      openId = id;
      draft = '';
      follow = true;
      shownBlocked = {};
      messages = [];
      person = null;
      loading = true;
    }
    if (!id) return;
    let stop = false;
    let timer = 0;
    const tick = async (full) => {
      if (stop) return;
      try { await refresh(id, full); } catch (_) { loading = false; }
      if (!stop) timer = setTimeout(() => tick(false), 5000);
    };
    tick(true);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  });

  $effect(() => {
    messages.length;
    messages[messages.length - 1]?.id;
    if (!follow || !log) return;
    log.scrollTop = log.scrollHeight;
  });

  function undeliveredText(tone) {
    if (tone === 'friends') return 'Your message could not be delivered. Send a friend request first and start the conversation once they\'ve accepted.';
    if (tone === 'links') return 'Your message could not be delivered. They are not accepting links from you.';
    if (tone === 'media') return 'Your message could not be delivered. They are not accepting photos, videos, or files from you.';
    return 'Your message could not be delivered.';
  }

  async function send() {
    const content = draft.trim();
    const user = who;
    if (!content || !user?.id || sending) return;
    sending = true;
    draft = '';
    const typingToken = stopQuick(user.id, false);
    const tempId = 'local-' + Math.random().toString(36).slice(2, 10);
    messages = [...messages, {
      id: tempId,
      createdAt: new Date().toISOString(),
      author: ui.me,
      content,
    }];
    follow = true;
    try {
      const where = { mode: 'dm', dmUserId: user.id };
      const sealed = await sealRoomText(where, content);
      const data = await api('/api/dms/' + encodeURIComponent(user.id) + '/messages', { method: 'POST', body: { content: sealed.content, wraps: sealed.wraps, typingToken } });
      const opened = data.message ? (await revealList([data.message]))[0] : null;
      if (opened) messages = [...messages.filter((msg) => msg.id !== tempId && msg.id !== opened.id), opened];
      loadDms();
    } catch (err) {
      const tone = deliveryTone(err.message);
      if (tone) {
        messages = [...messages, {
          id: 'local-clyde-' + Date.now(),
          kind: 'clyde',
          createdAt: new Date().toISOString(),
          content: undeliveredText(tone),
        }];
        return;
      }
      messages = messages.filter((msg) => msg.id !== tempId);
      draft = content;
      toast(err.message || 'Could not send');
    } finally {
      sending = false;
    }
  }

  let quickLive = false;
  let quickAt = 0;
  let quickTimer = 0;

  function stopQuick(id, notify = false) {
    clearTimeout(quickTimer);
    quickTimer = 0;
    const token = ++typeToken;
    if (notify && quickLive && id) api('/api/typing', { method: 'POST', body: { dmUserId: id, token, stop: true } }).catch(() => {});
    quickLive = false;
    quickAt = 0;
    return token;
  }

  function pokeQuick(id) {
    if (!id) return;
    const now = Date.now();
    if (quickLive && now - quickAt < 8000) return;
    quickAt = now;
    quickLive = true;
    const token = ++typeToken;
    api('/api/typing', { method: 'POST', body: { dmUserId: id, token } }).catch(() => {});
  }

  function markQuick(id) {
    if (!id || !draft.trim()) return;
    pokeQuick(id);
  }

  function onKey(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send();
      return;
    }
    const edits = event.key.length === 1 || event.key === 'Backspace' || event.key === 'Delete';
    if (!edits || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
    if ((event.key === 'Backspace' || event.key === 'Delete') && !draft.trim()) return;
    pokeQuick(ui.quickUser?.id);
  }

  $effect(() => {
    const id = ui.quickOpen && ui.quickUser?.id;
    return () => { if (id) stopQuick(id); };
  });

  $effect(() => {
    if (!miniWindow || !ui.me) return;
    ui.quickOpen = true;
    if (ui.quickUser?.id) {
      rememberMiniUser();
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem('nebula-mini-user') || 'null');
      if (saved?.id) ui.quickUser = saved;
    } catch (_) {}
  });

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
    if (sending || voiceRecording) return;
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
      if (voiceTimer) clearInterval(voiceTimer);
      voiceTimer = 0;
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
    const user = who;
    if (!file || !user?.id || sending) return;
    const url = voicePreview.url;
    voicePreview = null;
    if (url) URL.revokeObjectURL(url);
    sending = true;
    const tempId = 'local-' + Math.random().toString(36).slice(2, 10);
    const localUrl = URL.createObjectURL(file);
    messages = [...messages, {
      id: tempId,
      createdAt: new Date().toISOString(),
      author: ui.me,
      content: '',
      files: [{ url: localUrl, name: 'Voice message', kind: 'audio', voice: 1 }],
    }];
    follow = true;
    try {
      const opened = await sendDmVoice(user.id, file);
      if (opened) messages = [...messages.filter((msg) => msg.id !== tempId && msg.id !== opened.id), opened];
      else messages = messages.filter((msg) => msg.id !== tempId);
    } catch (err) {
      messages = messages.filter((msg) => msg.id !== tempId);
      const tone = deliveryTone(err.message);
      if (tone) {
        messages = [...messages, {
          id: 'local-clyde-' + Date.now(),
          kind: 'clyde',
          createdAt: new Date().toISOString(),
          content: undeliveredText(tone),
        }];
        return;
      }
      toast(err.message || 'Could not send');
    } finally {
      URL.revokeObjectURL(localUrl);
      sending = false;
    }
  }

  $effect(() => () => {
    if (voiceTimer) clearInterval(voiceTimer);
    if (voiceRec && voiceRec.state !== 'inactive') {
      voiceDrop = true;
      try { voiceRec.stop(); } catch (_) {}
    }
    if (voicePreview?.url) URL.revokeObjectURL(voicePreview.url);
  });

  async function openFull() {
    const user = ui.quickUser;
    if (!user) return;
    closeQuick();
    await openDm(user);
  }
</script>

{#if ui.me && !hidden}
  {#if !ui.quickOpen}
    <button class="quick-pill" title="Messages" onclick={() => (ui.quickOpen = true)}>
      <MessageSquare size={16} />
      Messages
      {#if unread}<em>{unread > 99 ? '99+' : unread}</em>{/if}
    </button>
  {:else}
    <div class="quick-hold" bind:this={slot}>
    <aside class="quick-dock" class:dragging class:popped bind:this={dock} style={dockStyle}>
      <header onpointerdown={startDrag}>
        {#if ui.quickUser}
          <button class="icon" title="All messages" onclick={() => (ui.quickUser = null)}><ChevronLeft size={16} /></button>
          <Avatar user={who} size={28} />
          <strong>{who.displayName || who.username}</strong>
          <button class="icon" title="Call" onclick={() => startCall(who)}><Phone size={15} /></button>
          <button class="icon" title="Open conversation" onclick={openFull}><ExternalLink size={15} /></button>
        {:else}
          <MessageSquare size={16} />
          <strong>Messages</strong>
          {#if unread}<em>{unread > 99 ? '99+' : unread}</em>{/if}
        {/if}
        <button class="icon" title="Hide" onclick={() => { if (miniWindow) { window.close(); return; } const pip = pipWin; if (popped) restoreDock(); if (pip && !pip.closed) { try { pip.close(); } catch (_) {} } closeQuick(); }}><X size={16} /></button>
      </header>
      {#if ui.quickUser}
        <div class="quick-log" bind:this={log} onscroll={onScroll}>
          {#if loading && !messages.length}
            <p class="quick-empty">Loading history…</p>
          {:else if !messages.length}
            <p class="quick-empty">This is the start of your conversation.</p>
          {/if}
          {#each quickRows as row (row.key)}
            {#if row.kind === 'blocked'}
              <button type="button" class="qbubble notice blocked-fold" onclick={() => toggleQuickBlocked(row.key)}>
                <EyeOff size={14} />
                {row.count} blocked {row.count === 1 ? 'message' : 'messages'} — {row.open ? 'Hide' : 'Show'}
              </button>
            {:else}
            {@const msg = row.msg}
            {@const mine = msg.author?.id === ui.me?.id}
            {@const text = textOf(msg)}
            <div class="qbubble" class:mine class:theirs={!mine} class:notice={msg.kind === 'clyde'}>
              {#if msg.kind === 'call'}<div class="quick-text">{msg.callMissed ? 'Missed call' : msg.callDeclined ? 'Call declined' : 'Call'}</div>
              {:else if text}<div class="quick-text" class:jumbo={emojiScale(text) === 'jumbo'} class:jumbo-mid={emojiScale(text) === 'jumbo-mid'} class:jumbo-sm={emojiScale(text) === 'jumbo-sm'}>{@html formatContent(text, emoji, stickers, names)}</div>{/if}
              {#if msg.files?.length}
                <div class="quick-files">
                  {#each msg.files as file}
                    <Attachment {file} room={{ mode: 'dm', dmUserId: ui.quickUser?.id || '' }} />
                  {/each}
                </div>
              {/if}
              {#if !text && !msg.files?.length && msg.poll?.question}<p>{msg.poll.question}</p>{/if}
              <time>{time(msg.createdAt)}</time>
            </div>
            {/if}
          {/each}
        </div>
        {#if quickTyping}
          <p class="quick-typing"><span class="typing-dots" aria-hidden="true"><i></i><i></i><i></i></span> <strong>{who.displayName || who.username}</strong> is typing...</p>
        {/if}
        <form class="quick-compose" onsubmit={(event) => { event.preventDefault(); voicePreview ? sendVoice() : send(); }}>
          {#if voiceRecording || voicePreview}
            <div class="quick-voice">
              <button type="button" class="icon" title="Discard" onclick={cancelVoice}><Trash2 size={16} /></button>
              {#if voiceRecording}
                <span class="rec-dot"></span>
                <span class="rec-time">{voiceClock(voiceSeconds)}</span>
                <button type="button" class="icon stop" title="Stop" onclick={stopVoice}><Square size={14} /></button>
              {:else}
                <audio src={voicePreview.url} controls preload="metadata"></audio>
                <button class="send" type="submit" disabled={sending}>Send</button>
              {/if}
            </div>
          {:else}
            <button type="button" class="quick-mic" title="Voice message" disabled={sending} onclick={startVoice}><Mic size={16} /></button>
            <input bind:value={draft} maxlength="2000" placeholder={'Message @' + (who?.username || '')} onkeydown={onKey} oninput={() => markQuick(ui.quickUser?.id)} />
            <button class="send" type="submit" disabled={sending || !draft.trim()}>Send</button>
          {/if}
        </form>
      {:else}
        <div class="quick-list">
          {#each rows as dm (dm.id)}
            {@const note = ui.activity.dms[dm.other.id]}
            <button class="quick-person" class:unread={!!note} onclick={() => openQuick(dm.other)}>
              <Avatar user={dm.other} size={32} />
              <span>
                <strong>{dm.other.displayName || dm.other.username}</strong>
              </span>
              {#if note}<i>{note.unread > 99 ? '99+' : note.unread}</i>{/if}
            </button>
          {/each}
          {#if !rows.length}<p class="quick-empty">No direct messages yet.</p>{/if}
        </div>
      {/if}
    </aside>
    </div>
  {/if}
{/if}
