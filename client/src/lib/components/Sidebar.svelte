<script>
  import {
    ChevronDown, Hash, Volume2, Plus, UserPlus, Settings, LogOut, Search, X, MessageSquare,
    Link, Megaphone, FolderPlus, Lock, Bell, AtSign, Pencil, BellOff, Flag, Trash2,
    MicOff, HeadphoneOff,
  } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import Photo from './Photo.svelte';
  import { joinVoice, partnerInCall } from '../voice.js';
  import { ui, hasPerm, serverMuted, showFriends, openDm, openGroup, warmDm, warmChannel, pickChannel, openServerSettings, openServer, toast, chatClosed, closeConversation, openIdMenu, openMemberMenu, pinnedChats, phoneChat, placeChannel, placeChannelIn, openVoiceRoom, isVoiceRoom, guildAction, reloadSettings, orderedSections, channelVisible } from '../state.svelte.js';
  import { recentServerIds, serverFace } from '../serverface.js';
  import { PERM } from '../format.js';
  import { t } from '../i18n.svelte.js';

  const sections = $derived(orderedSections(ui.categories, ui.categoryOrder));
  const noChats = $derived(!(ui.dms || []).some((dm) => dm.other && !chatClosed('dm:' + dm.other.id, dm.lastId)) && !(ui.groups || []).some((group) => !chatClosed('group:' + group.id, group.lastId)));
  let dmQuery = $state('');
  let dragId = $state('');
  let dragCat = $state('');
  let dropId = $state('');
  const canChannels = $derived(hasPerm(PERM.MANAGE_CHANNELS));
  const canServer = $derived(hasPerm(PERM.MANAGE_SERVER));
  const recentServers = $derived.by(() => {
    ui.serverId;
    const byId = new Map((ui.servers || []).map((server) => [String(server.id), server]));
    const picked = [];
    for (const id of recentServerIds()) {
      const server = byId.get(String(id));
      if (!server || picked.some((row) => String(row.id) === String(server.id))) continue;
      picked.push(server);
      if (picked.length === 3) break;
    }
    return picked;
  });
  function serverHasUnread(id) {
    const note = ui.activity?.servers?.[id];
    return !!(note && (Number(note.unread) || Number(note.mentions)));
  }
  function dmLine(text) {
    const value = String(text || '').trim();
    if (!value || value.startsWith('NEB2.') || value === 'Encrypted message' || value === 'Encrypted file') return '';
    return value;
  }
  function dmWhen(ts) {
    const n = Number(ts) || 0;
    if (!n) return '';
    const d = new Date(n);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    if (d.toDateString() === yest.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { weekday: 'short' });
  }

  function channelsIn(cat, type) {
    return ui.channels.filter((c) => c.type === type && (c.categoryId || '') === cat.id && !isVoiceRoom(c) && channelVisible(c));
  }

  const ownsServer = $derived(!!ui.serverMeta?.owner && !ui.previewAs);
  const items = $derived.by(() => {
    if (!ownsServer) {
      const list = [
        { act: 'invite', label: 'Invite people', icon: Link },
        { act: 'notify', label: 'Notification settings', icon: Bell },
        { act: 'nick', label: 'Change Nickname', icon: Pencil },
        { act: 'server-profile', label: 'Edit Server Profile', icon: UserPlus },
        { act: 'mute', label: 'Mute Server', icon: BellOff },
        { act: 'report-server', label: 'Report Server', icon: Flag, danger: true },
      ];
      if (ui.serverId !== 'nebula-official') list.push({ act: 'leave-server', label: 'Leave server', icon: LogOut, danger: true });
      return list;
    }
    const list = [];
    const manage = hasPerm(PERM.MANAGE_SERVER);
    const channels = hasPerm(PERM.MANAGE_CHANNELS);
    if (hasPerm(PERM.INVITE)) list.push({ act: 'invite', label: 'Invite people', icon: Link });
    if (manage) list.push({ act: 'settings', label: 'Server settings', icon: Settings });
    if (hasPerm(PERM.INVITE)) list.push({ act: 'promote', label: 'Promote server', icon: Megaphone });
    if (channels) list.push({ act: 'channel', label: 'Create channel', icon: Hash });
    if (channels) list.push({ act: 'category', label: 'Create category', icon: FolderPlus });
    if (manage) list.push({ act: 'lock', label: 'Lock server', icon: Lock });
    list.push({ act: 'pings', label: 'Ping roles', icon: AtSign });
    list.push({ act: 'notify', label: 'Notifications', icon: Bell });
    list.push({ act: 'nick', label: 'Change nickname', icon: Pencil });
    list.push({ act: 'mute', label: 'Mute server', icon: BellOff });
    list.push({ act: 'report', label: 'Report a member', icon: Flag });
    if (ui.serverId !== 'nebula-official') list.push({ act: 'delete', label: 'Delete server', icon: Trash2, danger: true });
    return list;
  });

  function onVoice(ch) {
    ui.voiceStage = { id: ch.id, name: ch.name };
    if (ch.stage) {
      ui.streamUi = { ...(ui.streamUi || {}), view: 'auto', hideChat: false };
      const room = (ui.channels || []).find((row) => row.type === 'text' && row.topic === 'voice-chat:' + ch.id);
      if (room) openVoiceRoom(ch).catch((err) => toast(err.message));
      return;
    }
    joinVoice(ch);
  }

  function voiceLook(person) {
    const member = (ui.members || []).find((row) => String(row.id) === String(person?.id));
    const mine = person && String(person.id) === String(ui.me?.id) ? ui.me : null;
    const src = mine || member || person || {};
    return {
      ...person,
      nick: member?.nick || person?.nick || '',
      displayName: member?.nick || src.displayName || person?.displayName || person?.username || '',
      nameEffect: src.nameEffect || person?.nameEffect || '',
      nameFont: src.nameFont || person?.nameFont || '',
      nameColors: (src.nameColors && src.nameColors.length) ? src.nameColors : (person?.nameColors || []),
      roleColor: member?.roleColor || person?.roleColor || '',
      accentColor: src.accentColor || person?.accentColor || '',
    };
  }

  function voiceInk(person) {
    const shown = voiceLook(person);
    if (shown.nameEffect) return '';
    return shown.roleColor || shown.accentColor || 'inherit';
  }

  function hostOf(url) {
    try { return new URL(url).host.replace(/^www\./, ''); }
    catch (_) { return url; }
  }

  function dmSharing(other) {
    if (!other || !ui.me) return false;
    const id = 'dm:' + [ui.me.id, other.id].sort().join(':');
    return (ui.voiceRooms[id] || []).some((person) => person.sharing && String(person.id) !== String(ui.me.id));
  }

  async function menu(act) {
    ui.menuOpen = false;
    if (act === 'settings') {
      try { await openServerSettings('overview'); } catch (err) { ui.toast = err.message; }
      return;
    }
    if (act === 'server-profile') {
      ui.userPage = 'profile';
      ui.userSettings = true;
      return;
    }
    ui.dialog = { kind: act };
  }

  function openChannelMenu(event, extra = {}) {
    const channel = extra.channel || null;
    const blank = !channel;
    if (blank && !canChannels && !canServer) {
      if (extra.categoryId) openIdMenu(event, [{ label: 'Category ID', value: extra.categoryId }]);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    ui.idMenu = null;
    ui.channelMenu = {
      x: Math.max(8, Math.min(event.clientX, window.innerWidth - 240)),
      y: Math.max(8, Math.min(event.clientY, window.innerHeight - 320)),
      kind: channel ? channel.type : (extra.categoryId ? 'category' : 'blank'),
      channel,
      categoryId: channel ? (channel.categoryId || '') : (extra.categoryId || ''),
      fixed: extra.fixed || '',
      canChannels,
      canServer,
    };
  }

  async function openVoiceChat(ch, toggle = true) {
    const room = (ui.channels || []).find((row) => row.type === 'text' && row.topic === 'voice-chat:' + ch.id);
    const showing = ui.voiceStage?.id === ch.id && ui.streamUi?.hideChat === false && room && ui.channelId === room.id;
    if (toggle && showing) {
      ui.streamUi = { ...ui.streamUi, hideChat: true };
      return;
    }
    try { await openVoiceRoom(ch); } catch (err) { toast(err.message); }
  }

  function dragCatStart(event, section) {
    if (!canChannels || event.target.closest('button')) {
      event.preventDefault();
      return;
    }
    dragCat = section.id;
    dragId = '';
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', 'cat:' + section.id);
  }

  function channelFits(ch, section) {
    if (!ch || !section) return false;
    if (section.fixed === 'text') return ch.type === 'text';
    if (section.fixed === 'voice') return ch.type === 'voice';
    return true;
  }

  function dragCatOver(event, section) {
    if (dragId) {
      const from = (ui.channels || []).find((row) => row.id === dragId);
      if (!channelFits(from, section)) return;
      event.preventDefault();
      dropId = 'into:' + section.id;
      return;
    }
    if (!dragCat || dragCat === section.id) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const before = event.clientY < rect.top + rect.height / 2;
    dropId = (before ? 'before:' : 'after:') + section.id;
  }

  async function dragCatDrop(event, section) {
    event.preventDefault();
    if (dragId) {
      const id = dragId;
      dragId = '';
      dropId = '';
      const from = (ui.channels || []).find((row) => row.id === id);
      if (!channelFits(from, section)) return;
      try { await placeChannelIn(from, section.fixed ? '' : section.id); }
      catch (err) { toast(err.message); }
      return;
    }
    const raw = dragCat || String(event.dataTransfer?.getData('text/plain') || '');
    const from = raw.startsWith('cat:') ? raw.slice(4) : raw;
    const rect = event.currentTarget.getBoundingClientRect();
    const before = event.clientY < rect.top + rect.height / 2;
    dragCat = '';
    dropId = '';
    if (!from || from === section.id) return;
    const order = sections.map((row) => row.id).filter((id) => id !== from);
    let dest = order.indexOf(section.id);
    if (dest < 0) return;
    if (!before) dest += 1;
    order.splice(dest, 0, from);
    const previous = ui.categoryOrder;
    ui.categoryOrder = order;
    try {
      await guildAction({ type: 'category-order', ids: order });
      await reloadSettings();
    } catch (err) {
      ui.categoryOrder = previous;
      toast(err.message);
    }
  }

  function dragStart(event, ch) {
    if (!canChannels) return;
    dragId = ch.id;
    dragCat = '';
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', ch.id);
  }

  function dragOver(event, ch) {
    if (!dragId || dragId === ch.id) return;
    const from = (ui.channels || []).find((row) => row.id === dragId);
    if (!from || from.type !== ch.type) return;
    event.preventDefault();
    event.stopPropagation();
    dropId = ch.id;
  }

  async function dragDrop(event, ch) {
    if (!dragId) return;
    event.preventDefault();
    event.stopPropagation();
    const id = dragId;
    dragId = '';
    dropId = '';
    const from = (ui.channels || []).find((row) => row.id === id);
    if (!from) return;
    try { await placeChannel(from, ch); }
    catch (err) { toast(err.message); }
  }

  function dragEnd() {
    dragId = '';
    dropId = '';
  }

  function removeChannel(ch) {
    if (!ch) return;
    ui.dialog = { kind: 'delete-channel', channel: ch };
  }
</script>

<aside class="side" class:inbox-side={ui.mode !== 'chat'}>
  {#if ui.mode === 'chat'}
    <button class="side-head title" class:open={ui.menuOpen} onclick={() => (ui.menuOpen = !ui.menuOpen)} oncontextmenu={(e) => openIdMenu(e, [{ label: 'Server ID', value: ui.serverId }])}>
      <span>{ui.serverMeta?.name || 'Server'}</span>
      {#if serverMuted()}<em class="muted-pill">Muted</em>{/if}
      <ChevronDown size={18} />
    </button>
    {#if ui.bannerUrl}
      <div class="side-banner">
        <Photo url={ui.bannerUrl} fill />
      </div>
    {/if}
    {#if ui.menuOpen}
      <div class="menu">
        {#each items as item, i}
          {#if item.danger && i}<hr />{/if}
          <button class:danger={item.danger} onclick={() => menu(item.act)}>
            <item.icon size={16} /> {t(item.label)}
          </button>
        {/each}
      </div>
    {/if}
    {#if hasPerm(PERM.INVITE)}
      <button type="button" class="invite-bar" onclick={() => (ui.dialog = { kind: 'invite' })}>
        <Link size={16} />
        {t('Invite people')}
      </button>
    {/if}
    {#if (ui.links || []).length}
      <div class="side-links">
        {#each ui.links as link}
          <a href={link.url} target="_blank" rel="noreferrer">
            <span>{link.label}</span>
            <em>{hostOf(link.url)}</em>
          </a>
        {/each}
      </div>
    {/if}
    <div class="scroll" oncontextmenu={(e) => { if (e.target === e.currentTarget) openChannelMenu(e); }}>
      {#each sections as section}
        {@const cat = section.fixed ? { id: '' } : section}
        {@const texts = section.fixed === 'voice' ? [] : channelsIn(cat, 'text')}
        {@const voices = section.fixed === 'text' ? [] : channelsIn(cat, 'voice')}
        {#if texts.length || voices.length || (!ui.previewAs && canChannels)}
        <div class="cat-block" class:drop-before={dropId === 'before:' + section.id} class:drop-after={dropId === 'after:' + section.id} class:drop-into={dropId === 'into:' + section.id} class:dragging={dragCat === section.id} ondragover={(e) => dragCatOver(e, section)} ondrop={(e) => dragCatDrop(e, section)}>
          <div class="cat" draggable={canChannels} ondragstart={(e) => dragCatStart(e, section)} ondragend={() => { dragCat = ''; dropId = ''; }} oncontextmenu={(e) => openChannelMenu(e, { categoryId: section.id, fixed: section.fixed })}>
            <span>{section.fixed === 'text' ? t('text channels') : section.fixed === 'voice' ? t('voice channels') : section.name}</span>
            {#if canChannels}
              <button class="cat-add" title="Create channel" onclick={() => (ui.dialog = section.fixed === 'voice' ? { kind: 'channel', voice: true } : section.fixed === 'text' ? { kind: 'channel', voice: false } : { kind: 'channel', categoryId: section.id })}><Plus size={16} /></button>
            {/if}
          </div>
        {#if texts.length}
            {#each texts as ch}
              {@const note = ui.activity.channels[ch.id]}
              <div class="channel" class:on={ui.channelId === ch.id} class:unread={!!note && ui.channelId !== ch.id} class:drop-target={dropId === ch.id} class:dragging={dragId === ch.id} draggable={canChannels} ondragstart={(e) => dragStart(e, ch)} ondragover={(e) => dragOver(e, ch)} ondrop={(e) => dragDrop(e, ch)} ondragend={dragEnd} oncontextmenu={(e) => openChannelMenu(e, { channel: ch })}>
                <button class="channel-hit" onpointerenter={() => warmChannel(ch.id)} onclick={() => pickChannel(ch)}>
                  <Hash size={16} />
                  <span class="ch-name">{ch.name}</span>
                  {#if note?.mentions}
                    <em class="pill-count">{note.mentions > 99 ? '99+' : note.mentions}</em>
                  {:else if note?.unread && ui.channelId !== ch.id}
                    <i class="pill-dot"></i>
                  {/if}
                </button>
                {#if hasPerm(PERM.MANAGE_CHANNELS)}
                  <span class="row-actions">
                    <button class="row-act" title="Edit channel" onclick={() => (ui.dialog = { kind: 'edit-channel', channel: ch })}><Pencil size={15} /></button>
                    <button class="row-act" title="Delete channel" onclick={() => removeChannel(ch)}><Trash2 size={15} /></button>
                  </span>
                {/if}
              </div>
            {/each}
          {/if}
            {#each voices as ch}
              {@const roomPeople = ui.voiceRooms[ch.id] || []}
              {@const stageLive = !!(ch.stage && ui.stages?.[ch.id]?.live)}
              <div class="channel" class:on={ui.voiceStage ? ui.voiceStage.id === ch.id : ui.voice?.channelId === ch.id} class:drop-target={dropId === ch.id} class:dragging={dragId === ch.id} draggable={canChannels} ondragstart={(e) => dragStart(e, ch)} ondragover={(e) => dragOver(e, ch)} ondrop={(e) => dragDrop(e, ch)} ondragend={dragEnd} oncontextmenu={(e) => openChannelMenu(e, { channel: ch })}>
                <button class="channel-hit" onclick={() => onVoice(ch)}>
                  {#if ch.stage}<Megaphone size={16} />{:else}<Volume2 size={16} />{/if}
                  <span class="ch-name">{ch.name}</span>
                  {#if stageLive}<em class="live-pill">LIVE</em>{/if}
                </button>
                <span class="row-actions">
                  <button class="row-act" title="Open chat" onclick={(e) => { e.stopPropagation(); openVoiceChat(ch); }}><MessageSquare size={15} /></button>
                  {#if hasPerm(PERM.MANAGE_CHANNELS)}
                    <button class="row-act" title="Edit channel" onclick={() => (ui.dialog = { kind: 'edit-channel', channel: ch })}><Pencil size={15} /></button>
                    <button class="row-act" title="Delete channel" onclick={() => removeChannel(ch)}><Trash2 size={15} /></button>
                  {/if}
                </span>
              </div>
              {#if ch.stage}
                {#each roomPeople.filter((person) => person.role === 'speaker') as person (person.id)}
                  <div class="voice-person" class:speaking={person.speaking} oncontextmenu={(e) => openMemberMenu(e, person, { channelId: ch.id, serverId: ui.serverId })}>
                    <Avatar user={person} size={22} dot={false} />
                    <Name user={voiceLook(person)} color={voiceInk(person)} />
                    {#if person.serverDeafened}<HeadphoneOff size={12} />{:else if person.muted || person.serverMuted}<MicOff size={12} />{/if}
                  </div>
                {/each}
                {#if roomPeople.some((person) => person.role !== 'speaker')}
                  <div class="voice-person stage-listen">{roomPeople.filter((person) => person.role !== 'speaker').length} listening</div>
                {/if}
              {:else}
              {#each roomPeople as person (person.id)}
                <div class="voice-person" class:speaking={person.speaking} oncontextmenu={(e) => openMemberMenu(e, person, { channelId: ch.id, serverId: ui.serverId })}>
                  <Avatar user={person} size={22} dot={false} />
                  <Name user={voiceLook(person)} color={voiceInk(person)} />
                  {#if String(person.id) === String(ui.me?.id) ? !!ui.voice?.sharing : !!person.sharing}<em class="live-pill">LIVE</em>{/if}
                  {#if person.serverDeafened || person.deafened}<HeadphoneOff size={12} />{:else if person.muted || person.serverMuted}<MicOff size={12} />{/if}
                </div>
              {/each}
              {/if}
            {/each}
        </div>
        {/if}
      {/each}
    </div>
  {:else}
    <div class="inbox-head">
      <span>{t('Messages')}</span>
      <button type="button" title="New group" onclick={() => (ui.dialog = { kind: 'group' })}><UserPlus size={16} /></button>
    </div>
    {#if recentServers.length}
      <div class="recent-servers" aria-label="Recent servers">
        {#each [recentServers[0]] as server (server.id)}
          {@const face = serverFace(server)}
          <button type="button" class="recent-srv" title={server.name} style="--srv:{face.color}" onclick={() => openServer(server.id)}>
            {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
            {#if serverHasUnread(server.id)}<i></i>{/if}
          </button>
        {/each}
        {#if recentServers.length > 1}
          <div class="recent-row">
            {#each recentServers.slice(1) as server (server.id)}
              {@const face = serverFace(server)}
              <button type="button" class="recent-srv" title={server.name} style="--srv:{face.color}" onclick={() => openServer(server.id)}>
                {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
                {#if serverHasUnread(server.id)}<i></i>{/if}
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
    <label class="msg-search">
      <Search size={15} />
      <input placeholder={t('Search DMs...')} bind:value={dmQuery} />
    </label>
    <div class="scroll">
      {#each ui.groups || [] as group (group.id)}
        {#if !chatClosed('group:' + group.id, group.lastId) && (!dmQuery.trim() || (group.name || '').toLowerCase().includes(dmQuery.trim().toLowerCase()))}
          <div class="dm-item msg-row" role="button" tabindex="0" class:on={ui.group?.id === group.id} onclick={() => openGroup(group)} onkeydown={(e) => { if (e.key === 'Enter') openGroup(group); }}>
            <span class="group-mark">{(group.name || 'G').slice(0, 1)}</span>
            <span class="dm-copy">
              <span class="msg-top"><span class="ch-name">{group.name}</span></span>
              <span class="msg-preview">{t('Group')}</span>
            </span>
            <button class="dm-x" title="Close" onclick={(e) => { e.stopPropagation(); closeConversation('group:' + group.id, group.lastId); }}><X size={14} /></button>
          </div>
        {/if}
      {/each}
      {#each [...ui.dms].sort((a, b) => {
        const pin = (pinnedChats().includes('dm:' + a.other?.id) ? 0 : 1) - (pinnedChats().includes('dm:' + b.other?.id) ? 0 : 1);
        if (pin) return pin;
        return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
      }) as dm (dm.id)}
        {#if dm.other && (!dmQuery.trim() || ((dm.other.displayName || '') + ' ' + (dm.other.username || '')).toLowerCase().includes(dmQuery.trim().toLowerCase())) && (!chatClosed('dm:' + dm.other.id, dm.lastId) || ui.activity.dms[dm.other.id])}
          {@const note = ui.activity.dms[dm.other?.id]}
          <div class="dm-item msg-row" role="button" tabindex="0" class:on={ui.dmUser?.id === dm.other?.id} class:unread={!!note && ui.dmUser?.id !== dm.other?.id} class:pinned={pinnedChats().includes('dm:' + dm.other.id)} onpointerenter={() => warmDm(dm.other?.id)} onclick={() => openDm(dm.other)} oncontextmenu={(e) => { e.preventDefault(); e.stopPropagation(); ui.dmMenu = { x: e.clientX, y: e.clientY, user: dm.other, notify: false }; }} onkeydown={(e) => { if (e.key === 'Enter') openDm(dm.other); }}>
            <Avatar user={dm.other} size={34} />
            <span class="dm-copy" class:sharing={dmSharing(dm.other) || partnerInCall(dm.other) || !!(ui.dmTyping && ui.dmTyping[dm.other.id])}>
              <span class="msg-top">
                <span class="ch-name">{dm.other?.displayName || dm.other?.username}</span>
                <time>{dmWhen(dm.updatedAt)}</time>
              </span>
              {#if ui.dmTyping && ui.dmTyping[dm.other.id]}<span class="msg-preview">is typing...</span>
              {:else if dmSharing(dm.other)}<span class="msg-preview">Sharing their screen</span>
              {:else if partnerInCall(dm.other)}<span class="msg-preview">In a call</span>
              {:else}<span class="msg-preview">{dmLine(dm.preview)}</span>{/if}
            </span>
            <button class="dm-x" title="Close conversation" onclick={(e) => { e.stopPropagation(); closeConversation('dm:' + dm.other.id, dm.lastId); }}><X size={14} /></button>
            {#if note && ui.dmUser?.id !== dm.other?.id}
              <i class="pill-dot" aria-label="New message"></i>
            {/if}
          </div>
        {/if}
      {/each}
      {#if noChats}
        <div class="empty-note dm-empty">
          <span class="empty-mark"><MessageSquare size={22} /></span>
          <strong>No DMs yet</strong>
          <p>{ui.friends.length ? 'Start a chat from Friends.' : 'Add a friend, then say hi.'}</p>
          <button class="btn brand empty-act" type="button" onclick={() => { showFriends(ui.friends.length ? 'online' : 'find'); phoneChat(); }}>{ui.friends.length ? 'Friends' : 'Find friends'}</button>
        </div>
      {/if}
    </div>
  {/if}

</aside>
