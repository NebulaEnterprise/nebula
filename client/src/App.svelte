<script>
  import { onMount } from 'svelte';
  import { UserRound, Flag, Hash, FolderPlus, Bell, Pencil, Trash2, MicOff, HeadphoneOff, MessageSquare, Clock, Phone, PhoneOff, X, Ban, DoorOpen, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Volume2 } from '@lucide/svelte';
  import { ui, boot, unlockSound, copyText, staffReport, applySiteTitle, openPopout, muteRoom, roomMuted, togglePin, closeConversation, pinnedChats, developerMode, markChannelRead, deleteChannel, openVoiceRoom, catchUpVisible, confirmSwitch, cancelSwitch, canModerateMembers, guildAction, loadMembers, toast, stepTextChannel, markServerRead, reloadSettings, hasPerm, closeExplorer, toggleExplorer } from './lib/state.svelte.js';
  import { pullSharedTheme } from './lib/look.svelte.js';
  import { answerCall, declineCall, joinVoice, toggleMute, toggleDeafen, moderateVoice, userVolume, setUserVolume } from './lib/voice.js';
  import { PERM } from './lib/format.js';
  import { matchBind, isRecordingBind, pttKeyDown, pttChord, chordUsesMouse, mouseName } from './lib/keybinds.js';
  import { playEvent } from './lib/sounds.js';
  import Avatar from './lib/components/Avatar.svelte';
  import Auth from './lib/components/Auth.svelte';
  import Home from './lib/components/Home.svelte';
  import Rail from './lib/components/Rail.svelte';
  import Sidebar from './lib/components/Sidebar.svelte';
  import Chat from './lib/components/Chat.svelte';
  import Members from './lib/components/Members.svelte';
  import Friends from './lib/components/Friends.svelte';
  import ServerExplorer from './lib/components/ServerExplorer.svelte';
  import ServerHome from './lib/components/ServerHome.svelte';
  import Discover from './lib/components/Discover.svelte';
  import CallBar from './lib/components/CallBar.svelte';
  import Popout from './lib/components/Popout.svelte';
  import UserSettings from './lib/components/UserSettings.svelte';
  import ServerSettings from './lib/components/ServerSettings.svelte';
  import Dialogs from './lib/components/Dialogs.svelte';
  import Quick from './lib/components/Quick.svelte';
  import Switcher from './lib/components/Switcher.svelte';
  import DesktopChrome from './lib/components/DesktopChrome.svelte';
  import { legalPageFromPath } from './lib/legal.js';
  import { guideIdFromPath } from './lib/guide.js';
  import { profileNameFromPath } from './lib/format.js';
  import { authPageFromPath, claimDirectLink } from './lib/site.js';

  const paneFriends = $derived(ui.hub === 'friends' || ui.hub === 'add' || (!ui.hub && (ui.mode === 'friends' || ui.mode === 'add')));
  const paneHome = $derived(ui.hub === 'home' || ui.hub === 'servers' || (!ui.hub && ui.mode === 'servers'));
  const paneDiscover = $derived(ui.hub === 'discover' || (!ui.hub && ui.mode === 'discover'));
  const panePick = $derived(!ui.hub && ui.mode === 'messages');
  const paneChat = $derived(!ui.hub && (ui.mode === 'dm' || ui.mode === 'group' || ui.mode === 'chat' || ui.mode === 'thread'));
  let seenFriends = $state(true);
  let seenHome = $state(true);
  let seenDiscover = $state(false);
  let seenChat = $state(false);
  $effect(() => { if (paneFriends) seenFriends = true; });
  $effect(() => { if (paneHome) seenHome = true; });
  $effect(() => { if (paneDiscover) seenDiscover = true; });
  $effect(() => { if (paneChat) seenChat = true; });

  claimDirectLink();
  if (typeof location !== 'undefined') {
    const opened = authPageFromPath(location.pathname);
    if (opened) {
      ui.auth = opened;
      ui.authGate = true;
    }
  }

  let siteGuide = $state(typeof location !== 'undefined' && !!guideIdFromPath(location.pathname));
  let siteLegal = $state(typeof location !== 'undefined' && !guideIdFromPath(location.pathname) && !!legalPageFromPath(location.pathname));
  let siteProfile = $state(typeof location !== 'undefined' && !!profileNameFromPath(location.pathname));
  let lastProfile = typeof location !== 'undefined' ? profileNameFromPath(location.pathname) : '';

  $effect(() => {
    ui.activity;
    ui.incoming;
    ui.missedCalls;
    applySiteTitle();
  });

  let switchSecret = $state('');
  let switchBusy = $state(false);
  let switchError = $state('');

  let modBox = $state(null);
  let modBusy = $state(false);

  function moderateMember(person, kind) {
    ui.memberMenu = null;
    if (!person?.id) return;
    modBox = {
      kind,
      person,
      nick: person.nick || '',
      reason: '',
      minutes: '10',
    };
  }

  async function categoryAct(body) {
    ui.channelMenu = null;
    try {
      await guildAction(body);
      await reloadSettings();
    } catch (err) {
      toast(err.message);
    }
  }

  function roleTop(person) {
    if (!person) return 0;
    if (person.serverOwner || (ui.serverMeta?.owner && String(person.id) === String(ui.me?.id))) return 100000;
    return (person.roles || []).reduce((max, role) => Math.max(max, Number(role?.position) || 0), 0);
  }

  function canTouchCall(person) {
    if (!person || String(person.id) === String(ui.me?.id)) return false;
    const listed = (ui.members || []).find((member) => String(member.id) === String(person.id));
    const targetUid = Number(person.uid ?? listed?.uid);
    if (Number(ui.me?.uid) === 1) return targetUid !== 1;
    if (person.serverOwner || targetUid === 1) return false;
    if (ui.serverMeta?.owner || hasPerm(PERM.ADMIN) || canModerateMembers()) return true;
    const me = (ui.members || []).find((member) => String(member.id) === String(ui.me?.id));
    return roleTop(me) > roleTop(person);
  }

  async function runVoiceMod(person, action, channelId) {
    const voice = ui.memberMenu?.voice;
    ui.memberMenu = null;
    if (!voice || !person?.id) return;
    try {
      await moderateVoice(person.id, action, { serverId: voice.serverId, channelId: voice.channelId, toChannelId: channelId || '' });
      toast(action === 'disconnect' ? 'Disconnected' : action === 'move' ? 'Moved' : 'Updated');
    } catch (err) {
      toast(err.message || 'Could not do that');
    }
  }

  async function runMod() {
    const box = modBox;
    if (!box || modBusy) return;
    modBusy = true;
    try {
      if (box.kind === 'voice') {
        await guildAction({ type: 'voice-ban', userId: box.person.id, reason: box.reason });
        toast('Banned from voice');
      } else if (box.kind === 'nick') {
        await guildAction({ type: 'nick-other', userId: box.person.id, nick: box.nick });
        toast('Nickname updated');
        await loadMembers();
      } else if (box.kind === 'timeout') {
        const minutes = Math.max(0, Number(box.minutes) || 0);
        await guildAction({ type: 'timeout', userId: box.person.id, minutes });
        toast(minutes ? 'Timed out' : 'Timeout cleared');
      } else if (box.kind === 'kick') {
        await guildAction({ type: 'kick', userId: box.person.id });
        toast('Kicked');
        await loadMembers();
      } else if (box.kind === 'ban') {
        await guildAction({ type: 'ban', userId: box.person.id, reason: box.reason });
        toast('Banned');
        await loadMembers();
      }
      modBox = null;
    } catch (err) {
      toast(err.message || 'Could not do that');
    } finally {
      modBusy = false;
    }
  }

  async function openSwitched() {
    switchBusy = true;
    switchError = '';
    try {
      await confirmSwitch(switchSecret.trim());
      switchSecret = '';
    } catch (err) {
      switchError = err.message || 'That recovery code or passphrase is wrong';
    } finally {
      switchBusy = false;
    }
  }

  let callDrag = $state({ x: 0, y: 0 });
  let callDragging = $state(false);
  let callDragFor = '';

  $effect(() => {
    const call = ui.incomingCall;
    if (!call) return;
    const at = Number(call.at) || Date.now();
    const wait = Math.max(0, 22000 - (Date.now() - at));
    const id = call.id;
    const timer = setTimeout(() => {
      if (ui.incomingCall && ui.incomingCall.id === id) ui.incomingCall = null;
    }, wait);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    const id = String(ui.incomingCall?.id || '');
    if (id === callDragFor) return;
    callDragFor = id;
    callDrag = { x: 0, y: 0 };
  });

  function dragCall(event) {
    if (event.button !== 0 || event.target.closest('button')) return;
    const box = event.currentTarget;
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = callDrag.x;
    const originY = callDrag.y;
    callDragging = true;
    const move = (e) => {
      const width = box.offsetWidth;
      const height = box.offsetHeight;
      const baseLeft = window.innerWidth / 2 - width / 2;
      const baseTop = 76;
      let x = originX + e.clientX - startX;
      let y = originY + e.clientY - startY;
      x = Math.min(window.innerWidth - width - 8 - baseLeft, Math.max(8 - baseLeft, x));
      y = Math.min(window.innerHeight - height - 8 - baseTop, Math.max(8 - baseTop, y));
      callDrag = { x, y };
    };
    const up = () => {
      callDragging = false;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  }

  let docsOpened = false;
  $effect(() => {
    if (docsOpened || !ui.me) return;
    if (new URLSearchParams(window.location.search).get('docs') === '1') {
      docsOpened = true;
      ui.userPage = 'devdocs';
      ui.userSettings = true;
    }
  });

  onMount(() => {
    const syncRoute = () => {
      siteGuide = !!guideIdFromPath(location.pathname);
      const legal = !siteGuide && !!legalPageFromPath(location.pathname);
      siteLegal = legal;
      const profile = !siteGuide && !legal ? profileNameFromPath(location.pathname) : '';
      if (profile !== lastProfile) {
        lastProfile = profile;
        ui.profilePassed = false;
      }
      siteProfile = !!profile && !ui.profilePassed;
      if (ui.addingAccount) return;
      const auth = authPageFromPath(location.pathname);
      if (auth && !ui.me) {
        ui.authGate = true;
        if (ui.auth === 'login' || ui.auth === 'register') ui.auth = auth;
      } else if (!auth && !ui.me) ui.authGate = false;
      if (ui.me && !ui.addingAccount && auth) history.replaceState(null, '', '/' + location.search + location.hash);
    };
    syncRoute();
    window.addEventListener('popstate', syncRoute);
    const shared = pullSharedTheme();
    if (shared) toast(shared);
    boot().finally(syncRoute);
    const vv = window.visualViewport;
    const fitKeyboard = () => {
      const phone = window.matchMedia('(max-width: 900px)').matches;
      const root = document.documentElement;
      const app = document.getElementById('app');
      const reset = () => {
        root.classList.remove('kb');
        root.style.setProperty('--kb', '0px');
        if (!app) return;
        app.style.removeProperty('top');
        app.style.removeProperty('height');
        app.style.removeProperty('bottom');
        app.style.removeProperty('transform');
      };
      if (!phone || !vv || !app || !app.querySelector('.shell')) {
        reset();
        return;
      }
      if (vv.offsetTop > 1 || window.scrollY > 0) window.scrollTo(0, 0);
      const overlap = Math.max(0, Math.round(window.innerHeight - vv.offsetTop - vv.height));
      const layoutShrunk = window.innerHeight <= vv.height + 40;
      app.style.removeProperty('top');
      app.style.removeProperty('height');
      app.style.removeProperty('bottom');
      app.style.removeProperty('transform');
      root.style.setProperty('--kb', layoutShrunk ? '0px' : overlap + 'px');
      root.classList.toggle('kb', overlap > 60);
    };
    fitKeyboard();
    vv?.addEventListener('resize', fitKeyboard);
    vv?.addEventListener('scroll', fitKeyboard);
    window.addEventListener('resize', fitKeyboard);
    const onVisible = () => { if (!document.hidden && ui.me) catchUpVisible(); };
    document.addEventListener('visibilitychange', onVisible);
    const typing = (event) => {
      const node = event.target;
      if (!node || !node.tagName) return false;
      return node.tagName === 'INPUT' || node.tagName === 'TEXTAREA' || node.isContentEditable;
    };
    const onShortcut = (e) => {
      if (isRecordingBind()) return false;
      const typingPlain = typing(e) && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (matchBind('mute', e) && ui.voice) {
        e.preventDefault();
        toggleMute();
        return true;
      }
      if (matchBind('deafen', e) && ui.voice) {
        e.preventDefault();
        toggleDeafen();
        return true;
      }
      if (matchBind('switcher', e)) {
        e.preventDefault();
        ui.switcher = !ui.switcher;
        return true;
      }
      if (matchBind('help', e)) {
        e.preventDefault();
        ui.userPage = 'keybinds';
        ui.userSettings = true;
        return true;
      }
      if (!typingPlain && matchBind('prev', e)) {
        e.preventDefault();
        stepTextChannel(-1, false);
        return true;
      }
      if (!typingPlain && matchBind('next', e)) {
        e.preventDefault();
        stepTextChannel(1, false);
        return true;
      }
      if (!typingPlain && matchBind('prev-unread', e)) {
        e.preventDefault();
        stepTextChannel(-1, true);
        return true;
      }
      if (!typingPlain && matchBind('next-unread', e)) {
        e.preventDefault();
        stepTextChannel(1, true);
        return true;
      }
      if (!typingPlain && matchBind('mark-read', e)) {
        e.preventDefault();
        markServerRead();
        return true;
      }
      if (matchBind('edit-last', e) && !String(ui.composer || '').trim()) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('nebula-edit-last'));
        return true;
      }
      if (!typingPlain && matchBind('clip', e)) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('nebula-clip'));
        return true;
      }
      if (!e.repeat && !typing(e) && ui.voice && localStorage.getItem('nebula-input') === 'ptt' && pttKeyDown(e)) {
        e.preventDefault();
        if (ui.voice.muted) toggleMute();
        playEvent('ptt-down');
        return true;
      }
      return false;
    };
    const onKey = (e) => {
      if (onShortcut(e)) return;
      if (e.key !== 'Escape') return;
      if (ui.dialog?.kind === 'leave') { ui.dialog = null; return; }
      if (ui.explorerOpen) { closeExplorer(); return; }
      ui.switcher = false;
      ui.menuOpen = false;
      ui.popout = null;
      ui.picker = '';
      ui.attachOpen = false;
      ui.dmMenu = null;
      ui.memberMenu = null;
      ui.channelMenu = null;
    };
    const stopMouseHistory = (e) => {
      if (e.button !== 3 && e.button !== 4) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const onPointerDown = (e) => {
      stopMouseHistory(e);
      if (e.button < 0) return;
      if (isRecordingBind()) return;
      if (onShortcut(e)) return;
      if (e.button === 3 && !chordUsesMouse('Mouse4')) stepTextChannel(-1, false);
      if (e.button === 4 && !chordUsesMouse('Mouse5')) stepTextChannel(1, false);
    };
    const onClick = (e) => {
      const node = e.target instanceof Element ? e.target : null;
      if (node && !node.isConnected) return;
      const inside = (selector) => !!(node && node.closest(selector));
      if (!inside('.menu') && !inside('.title')) ui.menuOpen = false;
      if (!inside('.pop') && !inside('.member') && !inside('.msg')) ui.popout = null;
      if (!inside('.picker') && !inside('.picker-toggle') && !inside('.react-picker')) ui.picker = '';
      if (!inside('.attach-menu') && !inside('.attach-toggle')) ui.attachOpen = false;
      if (!inside('.id-menu')) ui.idMenu = null;
      if (!inside('.dm-menu')) ui.dmMenu = null;
      if (!inside('.member-menu') && Date.now() - (ui.memberMenu?.openedAt || 0) > 400) ui.memberMenu = null;
      if (!inside('.channel-menu')) ui.channelMenu = null;
      if (!inside('.inbox-pop') && !inside('.inbox-btn')) ui.inboxOpen = false;
    };
    const onGesture = () => unlockSound();
    const onLink = (e) => {
      const node = e.target instanceof Element ? e.target : null;
      const link = node && node.closest('a.msg-link');
      if (!link) return;
      const url = link.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(url)) return;
      e.preventDefault();
      e.stopPropagation();
      ui.dialog = { kind: 'leave', url };
    };
    const onKeyUp = (e) => {
      if (isRecordingBind() || localStorage.getItem('nebula-input') !== 'ptt' || !ui.voice || typing(e)) return;
      const key = e.key === ' ' ? 'Space' : e.key;
      if (key.toLowerCase() !== String(pttChord().key || '').toLowerCase()) return;
      if (!ui.voice.muted) toggleMute();
      playEvent('ptt-up');
    };
    const onPointerUp = (e) => {
      stopMouseHistory(e);
      if (isRecordingBind() || localStorage.getItem('nebula-input') !== 'ptt' || !ui.voice) return;
      const key = mouseName(e.button);
      if (!key || key.toLowerCase() !== String(pttChord().key || '').toLowerCase()) return;
      if (!ui.voice.muted) toggleMute();
      playEvent('ptt-up');
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('mousedown', stopMouseHistory, true);
    window.addEventListener('mouseup', stopMouseHistory, true);
    window.addEventListener('auxclick', stopMouseHistory, true);
    window.addEventListener('click', onClick);
    window.addEventListener('click', onLink, true);
    window.addEventListener('auxclick', onLink, true);
    window.addEventListener('pointerdown', onGesture);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
      window.removeEventListener('mousedown', stopMouseHistory, true);
      window.removeEventListener('mouseup', stopMouseHistory, true);
      window.removeEventListener('auxclick', stopMouseHistory, true);
      window.removeEventListener('click', onClick);
      window.removeEventListener('click', onLink, true);
      window.removeEventListener('auxclick', onLink, true);
      window.removeEventListener('pointerdown', onGesture);
      vv?.removeEventListener('resize', fitKeyboard);
      vv?.removeEventListener('scroll', fitKeyboard);
      window.removeEventListener('resize', fitKeyboard);
      document.removeEventListener('visibilitychange', onVisible);
    };
  });
</script>

<DesktopChrome web={!!ui.me && !ui.booting && !siteGuide && !siteLegal && !siteProfile} />
{#if ui.booting}
  <div class="boot" role="status" aria-label="Nebula">
    <div>
      <img src="./logo.webp?v=3" alt="" />
      <strong>Nebula</strong>
      <i></i>
    </div>
  </div>
{:else if siteGuide || siteLegal || siteProfile || !ui.me}
  {#if !siteGuide && !siteLegal && !siteProfile && (ui.addingAccount || ui.authGate)}
    <Auth />
  {:else}
    <Home />
  {/if}
{:else}
  <div class="shell" class:directory={paneFriends || paneDiscover || panePick} class:home-dash={paneHome} class:phone-browse={ui.phone === 'browse'} class:phone-chat={ui.phone === 'chat'} class:phone-people={ui.phone === 'people'}>
    <Rail />
    {#if paneHome}
      <button type="button" class="exp-handle" class:open={ui.explorerOpen} title="Servers" aria-expanded={ui.explorerOpen} onclick={toggleExplorer}>
        {#if ui.explorerOpen}<ChevronLeft size={16} />{:else}<ChevronRight size={16} />{/if}
      </button>
    {/if}
    {#if seenHome}
      <div class="exp-layer" class:open={ui.explorerOpen} hidden={!paneHome} aria-hidden={!ui.explorerOpen}>
        {#if ui.explorerOpen}
          <button type="button" class="exp-scrim" aria-label="Close servers" onclick={closeExplorer}></button>
        {/if}
        <div class="exp-drawer"><ServerExplorer /></div>
      </div>
    {/if}
    <div class="side-host" hidden={!(paneChat || panePick)}><Sidebar /></div>
    <div class="home-stage">
      <main class="main">
        {#if seenFriends}
          <div class="main-pane" hidden={!paneFriends}><Friends /></div>
        {/if}
        {#if seenHome}
          <div class="main-pane" hidden={!paneHome}><ServerHome /></div>
        {/if}
        {#if seenDiscover}
          <div class="main-pane" hidden={!paneDiscover}><Discover /></div>
        {/if}
        {#if panePick}
          <div class="pick-chat">
            <strong>Pick a conversation</strong>
            <p>Choose someone from Messages, or add a friend and say hi.</p>
          </div>
        {/if}
        {#if seenChat}
          <div class="main-pane" hidden={!paneChat}><Chat /></div>
        {/if}
      </main>
      {#if paneHome && ui.seeMembers !== false}
        <Members variant="home" />
      {:else if paneChat && (ui.mode === 'chat' || ui.mode === 'thread') && ui.showMembers !== false && ui.seeMembers !== false}
        <Members />
      {/if}
    </div>
  </div>
  {#if ui.voice && (ui.hub || paneFriends || paneDiscover || panePick)}
    <CallBar />
  {/if}
  <Quick />
  {#if ui.switcher}<Switcher />{/if}
  {#if ui.popout}<Popout />{/if}
  {#if ui.switchPrompt}
    <div class="overlay" role="presentation">
      <form class="sheet switch-lock" onsubmit={(e) => { e.preventDefault(); openSwitched(); }}>
        <div class="sheet-h">
          <h3>Unlock {ui.switchHold?.name || 'account'}</h3>
          <button class="btn icon" type="button" aria-label="Close" onclick={() => { switchSecret = ''; switchError = ''; cancelSwitch(); }}><X size={16} /></button>
        </div>
        <div class="body">
          <p>Enter the recovery code or passphrase for this account.</p>
          <div class="field"><label>Recovery code or passphrase</label><input bind:value={switchSecret} type="password" autocomplete="current-password" /></div>
          {#if switchError}<p class="hint">{switchError}</p>{/if}
          <button class="btn brand" type="submit" disabled={switchBusy}>Open account</button>
        </div>
      </form>
    </div>
  {/if}
  {#if ui.userSettings}<UserSettings />{/if}
  {#if ui.serverSettings}<ServerSettings />{/if}
  {#if ui.dialog}<Dialogs />{/if}
  {#if ui.incomingCall?.from}
    <div class="incoming-call" class:dragging={callDragging} role="dialog" aria-label="Incoming call" style="transform: translate(calc(-50% + {callDrag.x}px), {callDrag.y}px)" onpointerdown={dragCall}>
      <Avatar user={ui.incomingCall.from} size={80} dot={false} />
      <strong>{ui.incomingCall.from?.displayName || ui.incomingCall.from?.username || 'Someone'}</strong>
      <span>Incoming Call...</span>
      <div class="incoming-actions">
        <button type="button" class="decline" title="Ignore" onclick={declineCall}><X size={18} /></button>
        <button type="button" class="accept" title="Accept" onclick={answerCall}><Phone size={18} /></button>
      </div>
    </div>
  {/if}
{/if}
{#if ui.toast}<div class="toast">{ui.toast}</div>{/if}
{#if ui.dmMenu}
  {@const person = ui.dmMenu.user}
  {@const pinKey = 'dm:' + person?.id}
  <div class="msg-menu dm-menu" style="left:{ui.dmMenu.x}px;top:{ui.dmMenu.y}px">
    <button type="button" onclick={() => { openPopout(person, ui.dmMenu.x, ui.dmMenu.y); ui.dmMenu = null; }}>View Profile</button>
    <button type="button" onclick={() => (ui.dmMenu = { ...ui.dmMenu, notify: !ui.dmMenu.notify })}>Notifications</button>
    {#if ui.dmMenu.notify}
      <button type="button" onclick={() => { muteRoom(pinKey, 15 * 60 * 1000); ui.dmMenu = null; }}>For 15 minutes</button>
      <button type="button" onclick={() => { muteRoom(pinKey, 60 * 60 * 1000); ui.dmMenu = null; }}>For 1 hour</button>
      <button type="button" onclick={() => { muteRoom(pinKey, 8 * 60 * 60 * 1000); ui.dmMenu = null; }}>For 8 hours</button>
      <button type="button" onclick={() => { muteRoom(pinKey, 24 * 60 * 60 * 1000); ui.dmMenu = null; }}>For 24 hours</button>
      <button type="button" onclick={() => { muteRoom(pinKey, 'forever'); ui.dmMenu = null; }}>Until I turn it back on</button>
      {#if roomMuted(pinKey)}<button type="button" onclick={() => { muteRoom(pinKey, 0); ui.dmMenu = null; }}>Unmute</button>{/if}
    {/if}
    <button type="button" onclick={() => togglePin(pinKey)}>{pinnedChats().includes(pinKey) ? 'Unpin DM' : 'Pin DM'}</button>
    <button type="button" onclick={() => { const row = (ui.dms || []).find((dm) => String(dm.other?.id) === String(person?.id)); closeConversation(pinKey, row && row.lastId); ui.dmMenu = null; }}>Close chat</button>
  </div>
{/if}
{#if ui.memberMenu}
  {@const person = ui.memberMenu.user}
  {@const self = person && String(person.id) === String(ui.me?.id)}
  {@const mod = !self && (canModerateMembers() || hasPerm(PERM.ADMIN) || ui.serverMeta?.owner)}
  {@const call = ui.memberMenu.voice}
  {@const touch = !self && !!call && canTouchCall(person)}
  {@const live = call ? ((ui.voiceRooms[call.channelId] || []).find((row) => String(row.id) === String(person?.id)) || person) : person}
  <div class="msg-menu member-menu" class:call-menu={!!call} style="left:{ui.memberMenu.x}px;top:{ui.memberMenu.y}px">
    <button type="button" onclick={() => { openPopout(person, ui.memberMenu.x, ui.memberMenu.y); ui.memberMenu = null; }}><UserRound size={16} /> Profile</button>
    {#if !self}
      <button type="button" class="danger" onclick={() => { ui.dialog = { kind: 'user-report', user: person }; ui.memberMenu = null; }}><Flag size={16} /> Report</button>
      {#if call}
        <hr />
        <label class="voice-vol"><Volume2 size={16} /> User Volume<input type="range" min="0" max="100" value={userVolume(person.id)} oninput={(e) => setUserVolume(person.id, e.currentTarget.value)} /></label>
        {#if touch && (hasPerm(PERM.MUTE_MEMBERS) || mod)}
          <button type="button" onclick={() => runVoiceMod(person, live?.serverMuted ? 'unmute' : 'mute')}><MicOff size={16} /> {live?.serverMuted ? 'Server Unmute' : 'Server Mute'}</button>
        {/if}
        {#if touch && (hasPerm(PERM.DEAFEN_MEMBERS) || mod)}
          <button type="button" onclick={() => runVoiceMod(person, live?.serverDeafened ? 'undeafen' : 'deafen')}><HeadphoneOff size={16} /> {live?.serverDeafened ? 'Server Undeafen' : 'Server Deafen'}</button>
        {/if}
        {#if touch && (hasPerm(PERM.MOVE_MEMBERS) || mod)}
          <button type="button" onclick={() => { ui.memberMenu = { ...ui.memberMenu, moveOpen: !ui.memberMenu.moveOpen }; }}>Move To</button>
          {#if ui.memberMenu.moveOpen}
            {#each (ui.channels || []).filter((ch) => ch.type === 'voice' && ch.id !== call.channelId) as ch (ch.id)}
              <button type="button" class="voice-move" onclick={() => runVoiceMod(person, 'move', ch.id)}>{ch.name}</button>
            {/each}
          {/if}
          <button type="button" class="danger" onclick={() => runVoiceMod(person, 'disconnect')}><PhoneOff size={16} /> Disconnect</button>
        {/if}
      {/if}
      {#if mod || hasPerm(PERM.MANAGE_NICKS) || hasPerm(PERM.MANAGE_ROLES) || hasPerm(PERM.KICK) || hasPerm(PERM.BAN)}
        <hr />
        {#if mod || hasPerm(PERM.MANAGE_ROLES)}
          <button type="button" onclick={() => { openPopout(person, ui.memberMenu.x, ui.memberMenu.y); ui.memberMenu = null; }}>Manage Roles</button>
        {/if}
        {#if mod}
          <button type="button" class="danger" onclick={() => moderateMember(person, 'voice')}><MicOff size={16} /> Ban from voice...</button>
        {/if}
        {#if mod || hasPerm(PERM.MANAGE_NICKS)}
          <button type="button" onclick={() => moderateMember(person, 'nick')}><Pencil size={16} /> Change Nickname</button>
        {/if}
        {#if mod}
          <button type="button" class="danger" onclick={() => moderateMember(person, 'timeout')}><Clock size={16} /> Time out...</button>
        {/if}
        {#if mod || hasPerm(PERM.KICK)}
          <button type="button" class="danger" onclick={() => moderateMember(person, 'kick')}><DoorOpen size={16} /> Kick Member</button>
        {/if}
        {#if mod || hasPerm(PERM.BAN)}
          <button type="button" class="danger" onclick={() => moderateMember(person, 'ban')}><Ban size={16} /> Ban Member</button>
        {/if}
      {/if}
    {/if}
    {#if developerMode() && !self}
      <button type="button" onclick={() => copyText(person?.id, 'user ID')}>Copy User ID</button>
    {/if}
  </div>
{/if}
{#if modBox}
  {@const who = modBox.person.displayName || modBox.person.username || 'this member'}
  <div class="overlay" role="presentation" onclick={() => { if (!modBusy) modBox = null; }}>
    <div class="sheet mod-sheet" role="dialog" onclick={(e) => e.stopPropagation()}>
      <div class="sheet-h">
        <h3>
          {#if modBox.kind === 'kick'}Kick {who}
          {:else if modBox.kind === 'ban'}Ban {who}
          {:else if modBox.kind === 'voice'}Ban {who} from voice
          {:else if modBox.kind === 'timeout'}Time out {who}
          {:else}Set nickname{/if}
        </h3>
        <button class="btn icon" type="button" aria-label="Close" onclick={() => { if (!modBusy) modBox = null; }}><X size={16} /></button>
      </div>
      <div class="body">
        {#if modBox.kind === 'kick'}
          <p>They can rejoin with an invite.</p>
        {:else if modBox.kind === 'ban'}
          <p>They cannot rejoin until someone unbans them.</p>
          <label class="field">Reason<input bind:value={modBox.reason} maxlength="200" /></label>
        {:else if modBox.kind === 'voice'}
          <p>They stay in the server, but they cannot join voice.</p>
          <label class="field">Reason<input bind:value={modBox.reason} maxlength="200" /></label>
        {:else if modBox.kind === 'timeout'}
          <label class="field">Minutes<input bind:value={modBox.minutes} inputmode="numeric" /> <span class="hint">0 clears a timeout.</span></label>
        {:else}
          <label class="field">Nickname<input bind:value={modBox.nick} maxlength="32" /></label>
        {/if}
        <div class="mod-acts">
          <button type="button" class="btn" disabled={modBusy} onclick={() => (modBox = null)}>Cancel</button>
          <button type="button" class="btn danger" disabled={modBusy} onclick={runMod}>
            {#if modBox.kind === 'kick'}Kick
            {:else if modBox.kind === 'ban' || modBox.kind === 'voice'}Ban
            {:else if modBox.kind === 'timeout'}Time out
            {:else}Save{/if}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}
{#if ui.channelMenu}
  {@const menu = ui.channelMenu}
  <div class="msg-menu channel-menu" style="left:{menu.x}px;top:{menu.y}px">
    {#if menu.kind === 'category'}
      {@const order = ui.categoryOrder?.length ? ui.categoryOrder : ['text', 'voice', ...(ui.categories || []).map((row) => row.id)]}
      {@const catIndex = order.indexOf(menu.categoryId)}
      {#if menu.canChannels}
        <button type="button" onclick={() => { ui.dialog = menu.fixed === 'voice' ? { kind: 'channel', voice: true } : menu.categoryId === 'text' ? { kind: 'channel', voice: false } : { kind: 'channel', categoryId: menu.fixed ? '' : (menu.categoryId || '') }; ui.channelMenu = null; }}><Hash size={16} /> Create channel</button>
        <button type="button" disabled={catIndex <= 0} onclick={() => categoryAct({ type: 'category-move', categoryId: menu.categoryId, dir: 'up' })}><ChevronUp size={16} /> Move up</button>
        <button type="button" disabled={catIndex < 0 || catIndex >= order.length - 1} onclick={() => categoryAct({ type: 'category-move', categoryId: menu.categoryId, dir: 'down' })}><ChevronDown size={16} /> Move down</button>
        {#if !menu.fixed}
          <button type="button" class="danger" onclick={() => categoryAct({ type: 'category-delete', categoryId: menu.categoryId })}><Trash2 size={16} /> Delete category</button>
        {/if}
      {/if}
    {:else if menu.kind === 'blank'}
      {#if menu.canChannels}
        <button type="button" onclick={() => { ui.dialog = { kind: 'channel', categoryId: menu.categoryId || '' }; ui.channelMenu = null; }}><Hash size={16} /> Create channel</button>
      {/if}
      {#if menu.canServer}
        <button type="button" onclick={() => { ui.dialog = { kind: 'category' }; ui.channelMenu = null; }}><FolderPlus size={16} /> Create category</button>
      {/if}
    {:else if menu.kind === 'voice'}
      <button type="button" onclick={() => { joinVoice(menu.channel, { muted: true }); ui.channelMenu = null; }}><MicOff size={16} /> Join muted</button>
      <button type="button" onclick={() => { joinVoice(menu.channel, { deafened: true }); ui.channelMenu = null; }}><HeadphoneOff size={16} /> Join deafened</button>
      <button type="button" onclick={() => { const ch = menu.channel; ui.channelMenu = null; openVoiceRoom(ch).catch((err) => { ui.toast = err.message; }); }}><MessageSquare size={16} /> Open chat</button>
      <button type="button" onclick={() => { ui.dialog = { kind: 'voice-log', channel: menu.channel }; ui.channelMenu = null; }}><Clock size={16} /> Voice log</button>
      <button type="button" onclick={() => markChannelRead(menu.channel.id)}>Mark as read</button>
      <button type="button" onclick={() => { ui.dialog = { kind: 'channel-notify', channel: menu.channel }; ui.channelMenu = null; }}><Bell size={16} /> Notifications</button>
      {#if menu.canChannels}
        <button type="button" onclick={() => { ui.dialog = { kind: 'edit-channel', channel: menu.channel }; ui.channelMenu = null; }}><Pencil size={16} /> Edit channel</button>
        <button type="button" class="danger" onclick={() => deleteChannel(menu.channel)}><Trash2 size={16} /> Delete channel</button>
      {/if}
    {:else}
      <button type="button" onclick={() => markChannelRead(menu.channel.id)}>Mark as read</button>
      <button type="button" onclick={() => { ui.dialog = { kind: 'channel-notify', channel: menu.channel }; ui.channelMenu = null; }}><Bell size={16} /> Notifications</button>
      {#if menu.canChannels}
        <button type="button" onclick={() => { ui.dialog = { kind: 'edit-channel', channel: menu.channel }; ui.channelMenu = null; }}><Pencil size={16} /> Edit channel</button>
        <button type="button" class="danger" onclick={() => deleteChannel(menu.channel)}><Trash2 size={16} /> Delete channel</button>
      {/if}
    {/if}
    {#if developerMode() && menu.channel}
      <button type="button" onclick={() => copyText(menu.channel.id, 'channel ID')}>Copy Channel ID</button>
    {/if}
  </div>
{/if}
{#if ui.idMenu}
  <div class="msg-menu id-menu" style="left:{ui.idMenu.x}px;top:{ui.idMenu.y}px">
    {#each ui.idMenu.items as item}
      <button type="button" onclick={() => copyText(item.value, item.label)}>Copy {item.label}</button>
    {/each}
  </div>
{/if}
{#if ui.reportPopup}
  <div class="report-slide">
    <article>
      <strong>New report</strong>
      <p>@{ui.reportPopup.target?.username || 'someone'} was reported{ui.reportPopup.text ? ': ' + ui.reportPopup.text : ''}.</p>
      <div>
        <button type="button" onclick={() => { if (ui.me) localStorage.setItem('nebula-report-seen:' + ui.me.id, ui.reportPopup.id); ui.userPage = 'admin'; ui.userSettings = true; ui.reportPopup = null; }}>View</button>
        <button type="button" onclick={() => staffReport(ui.reportPopup.id, 'close')}>Dismiss</button>
      </div>
    </article>
  </div>
{/if}
