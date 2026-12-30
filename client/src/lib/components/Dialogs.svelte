<script>
  import { BookOpen, ChevronLeft, ChevronRight, Clapperboard, Gamepad2, Hash, Image, Laptop, LayoutGrid, Link2, Lock, Megaphone, MessageSquare, Pencil, Search, Sparkles, Star, UserPlus, Users, Volume2, VolumeX, X, Zap } from '@lucide/svelte';
  import ChannelEditor from './ChannelEditor.svelte';
  import Avatar from './Avatar.svelte';
  import { ui, guildAction, openServer, reloadSettings, toast, notifyMode, serverMuted, loadMembers, openGroup, relation, friendAct, keepServerKey, serverInvite, openThread, channelNotify, setChannelNotify, applyGroup, shareGroupKey, loadMessages } from '../state.svelte.js';
  import { api, uploadFile } from '../api.js';
  import { PERM, inviteSlug } from '../format.js';
  import { keyInLink, newRoomKey } from '../vault.js';
  import { hasPerm } from '../state.svelte.js';

  let name = $state('');
  let extra = $state('');
  let when = $state('');
  let code = $state('');
  let invites = $state([]);
  let vanity = $state('');
  let pingRoles = $state([]);
  let mine = $state(new Set());
  let busy = $state(false);
  let picked = $state([]);
  let groupStep = $state(1);
  let groupQuery = $state('');
  let iconUrl = $state('');
  let reportToken = '';
  let channelKind = $state('text');
  let channelToken = '';
  let channelPrivate = $state(false);
  let channelReadOnly = $state(false);
  let channelSlow = $state(0);
  let addStep = $state('create');
  let addTemplate = $state('own');
  let addCategory = $state('');
  let createTab = $state('own');
  let addToken = '';
  const SERVER_LAYOUTS = new Set(['gaming', 'anime', 'music', 'tech', 'social', 'education']);
  const SERVER_CATEGORIES = [
    { id: 'gaming', label: 'Gaming', Icon: Gamepad2, template: 'gaming' },
    { id: 'anime', label: 'Anime', Icon: Star, template: 'anime' },
    { id: 'entertainment', label: 'Entertainment', Icon: Clapperboard, template: 'own' },
    { id: 'tech', label: 'Technology', Icon: Laptop, template: 'tech' },
    { id: 'education', label: 'Education', Icon: BookOpen, template: 'education' },
    { id: 'social', label: 'Friends', Icon: Users, template: 'social' },
  ];
  const SLOW = [
    [0, 'Off'],
    [5, '5 seconds'],
    [10, '10 seconds'],
    [15, '15 seconds'],
    [30, '30 seconds'],
    [60, '1 minute'],
    [120, '2 minutes'],
    [300, '5 minutes'],
    [600, '10 minutes'],
    [900, '15 minutes'],
    [1800, '30 minutes'],
    [3600, '1 hour'],
    [7200, '2 hours'],
    [21600, '6 hours'],
  ];
  const channelPlace = $derived.by(() => {
    const cat = (ui.categories || []).find((row) => row && row.id === ui.dialog?.categoryId);
    if (cat && cat.name) return cat.name;
    return channelKind === 'voice' ? 'Voice Channels' : 'Text Channels';
  });

  const kind = $derived(ui.dialog?.kind);
  const addingTo = $derived(kind === 'add-group' ? (ui.dialog?.group || ui.group) : null);
  const groupCap = $derived(addingTo ? Math.max(0, 10 - ((addingTo.members || []).length || addingTo.memberCount || 1)) : 9);
  const friendChoices = $derived((ui.friends || []).filter((person) => {
    if (addingTo && (addingTo.members || []).some((member) => String(member.id) === String(person.id))) return false;
    const q = groupQuery.trim().toLowerCase();
    if (!q) return true;
    return ((person.username || '') + ' ' + (person.displayName || '')).toLowerCase().includes(q);
  }));
  let groupToken = '';

  function togglePick(id) {
    const key = String(id);
    if (picked.includes(key)) picked = picked.filter((row) => row !== key);
    else if (picked.length < groupCap) picked = [...picked, key];
  }

  function defaultGroupName(ids) {
    const names = ids.map((id) => {
      const person = (ui.friends || []).find((row) => String(row.id) === String(id));
      return person?.displayName || person?.username || 'Friend';
    }).filter(Boolean).slice(0, 3);
    return names.join(', ').slice(0, 80) || 'Group';
  }

  async function submitGroup() {
    if (!picked.length) return;
    if (kind === 'add-group') {
      const group = addingTo;
      if (!group?.id) return;
      const data = await api('/api/groups/' + encodeURIComponent(group.id) + '/members', {
        method: 'POST',
        body: { userIds: picked },
      });
      close();
      if (data.group) {
        applyGroup(data.group);
        shareGroupKey(data.group);
        if (ui.mode === 'group' && String(ui.group?.id) === String(data.group.id)) {
          loadMessages(true).catch(() => {});
        }
      }
      toast(picked.length === 1 ? 'Added to the group' : 'Added to the group');
      return;
    }
    const data = await api('/api/groups', {
      method: 'POST',
      body: { name: defaultGroupName(picked), memberIds: picked, iconUrl },
    });
    close();
    if (data.group) await openGroup(data.group);
  }

  async function setGroupIcon(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    const uploaded = await uploadFile(file);
    iconUrl = uploaded.url || '';
  }

  $effect(() => {
    if (kind === 'invite') loadInvites();
    if (kind === 'pings') loadPings();
    if ((kind === 'channel' || kind === 'discussion')) {
      const token = kind + ':' + (ui.dialog?.voice ? 'voice' : 'text') + ':' + (ui.dialog?.channelId || '');
      if (token !== channelToken) {
        channelToken = token;
        channelKind = kind === 'discussion' ? 'discussion' : (ui.dialog?.voice ? 'voice' : 'text');
        name = '';
        extra = '';
        channelPrivate = false;
        channelReadOnly = false;
        channelSlow = 0;
      }
    }
    if (kind === 'user-report') {
      const token = (ui.dialog?.user?.id || '') + ':' + (ui.dialog?.message?.id || '');
      if (token && token !== reportToken) {
        reportToken = token;
        name = '';
        extra = '';
      }
    }
    if (kind === 'add-server') {
      const token = 'open:' + (ui.dialog?.step || 'create');
      if (addToken !== token) {
        addToken = token;
        addStep = ui.dialog?.step === 'join' ? 'join' : 'create';
        addTemplate = 'own';
        addCategory = '';
        createTab = 'own';
        name = '';
        extra = '';
        iconUrl = '';
        code = '';
      }
    } else {
      addToken = '';
    }
    if (kind === 'group' || kind === 'add-group') {
      const token = kind + ':' + (ui.dialog?.group?.id || ui.group?.id || 'new');
      if (token !== groupToken) {
        groupToken = token;
        picked = [];
        groupQuery = '';
        groupStep = 1;
        iconUrl = '';
        name = '';
      }
    } else {
      groupToken = '';
    }
  });

  async function loadInvites() {
    try {
      const data = await api('/api/servers/' + ui.serverId + '/invites');
      invites = data.invites || [];
      vanity = data.vanity || '';
    } catch (err) { toast(err.message); ui.dialog = null; }
  }
  async function loadPings() {
    try {
      const data = await api('/api/servers/' + ui.serverId + '/settings');
      const ids = new Set(data.settings?.pingRoleIds || []);
      pingRoles = (data.settings?.roles || []).filter((r) => ids.has(r.id));
      const mem = await api('/api/members?serverId=' + encodeURIComponent(ui.serverId));
      const me = (mem.members || []).find((m) => m.id === ui.me?.id);
      mine = new Set((me?.roles || []).map((r) => r.id));
    } catch (err) { toast(err.message); }
  }

  function close() {
    ui.dialog = null;
    name = '';
    extra = '';
    when = '';
    code = '';
    addStep = 'create';
    addTemplate = 'own';
    addCategory = '';
    createTab = 'own';
    addToken = '';
    picked = [];
    groupQuery = '';
    groupStep = 1;
    iconUrl = '';
    groupToken = '';
  }

  function pickTemplate(id) {
    const row = SERVER_CATEGORIES.find((item) => item.id === id);
    addCategory = row?.id || '';
    addTemplate = row?.template || 'own';
    addStep = 'create';
    createTab = 'own';
  }

  function pickCategory(id) {
    if (addCategory === id) {
      addCategory = '';
      addTemplate = 'own';
      return;
    }
    pickTemplate(id);
  }

  async function createNewServer() {
    const trimmed = name.trim();
    if (trimmed.length < 2) throw new Error('Server name must be at least 2 characters');
    const roomKey = newRoomKey();
    const template = SERVER_LAYOUTS.has(addTemplate) ? addTemplate : 'own';
    const tags = addCategory ? [addCategory] : [];
    const data = await api('/api/servers', {
      method: 'POST',
      body: {
        name: trimmed,
        discover: false,
        template,
        iconUrl: iconUrl || undefined,
        about: extra.trim().slice(0, 200) || undefined,
        tags,
      },
    });
    if (data.server) keepServerKey(data.server.id, roomKey);
    const link = serverInvite(data.slug || data.invite, data.server?.id);
    try { await navigator.clipboard.writeText(link); } catch (_) {}
    close();
    toast('Server created. Invite link copied.');
    await openServer(data.server.id, { stayHome: true });
  }

  async function joinServer() {
    const slug = inviteSlug(code);
    if (!slug) throw new Error('Paste an invite link');
    const data = await api('/api/invites/' + encodeURIComponent(slug) + '/join', { method: 'POST', body: {} });
    const secret = keyInLink(code);
    if (secret && data.server) keepServerKey(data.server.id, secret);
    if (data.pending) { toast('Request sent. An owner has to accept you.'); return; }
    close();
    await openServer(data.server.id, { stayHome: true });
  }

  function pickChannelKind(next) {
    channelKind = next;
    channelReadOnly = false;
    channelSlow = 0;
    if (next !== 'discussion') name = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  }

  function onChannelName(event) {
    const value = event.currentTarget.value;
    if (channelKind === 'discussion') {
      name = value.slice(0, 100);
      event.currentTarget.value = name;
      return;
    }
    const next = value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '').slice(0, 32);
    name = next;
    event.currentTarget.value = next;
  }

  async function sendCallFriend() {
    const user = ui.dialog?.user;
    if (!user) return;
    const rel = relation(user.id);
    if (rel === 'blocked') {
      await friendAct('unblock', { userId: user.id });
      close();
      return;
    }
    if (rel === 'incoming') {
      await friendAct('accept', { userId: user.id });
      close();
      return;
    }
    await friendAct('request', { username: user.username });
    close();
    toast('Friend request sent');
  }

  async function go(fn) {
    busy = true;
    try { await fn(); }
    catch (err) { toast(err.message); }
    finally { busy = false; }
  }
</script>

{#if kind === 'start-call'}
  {@const person = ui.dialog.user}
  {@const rel = relation(person?.id)}
  <div class="overlay modal" role="presentation" onclick={close}>
    <div class="call-gate" role="dialog" aria-labelledby="start-call-title" onclick={(e) => e.stopPropagation()}>
      <div class="call-gate-h">
        <h3 id="start-call-title">Start Call</h3>
        <button type="button" class="btn icon" title="Close" onclick={close}><X size={18} /></button>
      </div>
      {#if ui.dialog.tone === 'closed'}
        <p>They are not accepting calls.</p>
        <button type="button" class="btn call-ok" onclick={close}>Okay</button>
      {:else}
        <p>You need to be friends with <strong>{person?.displayName || person?.username || 'them'}</strong> to start a call</p>
        <button type="button" class="btn call-ok" onclick={close}>Okay</button>
        <button type="button" class="btn brand" disabled={busy || rel === 'outgoing'} onclick={() => go(sendCallFriend)}>
          {rel === 'outgoing' ? 'Friend Request Sent' : rel === 'incoming' ? 'Accept Friend Request' : rel === 'blocked' ? 'Unblock' : 'Send Friend Request'}
        </button>
      {/if}
    </div>
  </div>
{:else if kind === 'group' || kind === 'add-group'}
  {@const adding = kind === 'add-group'}
  <div class="overlay modal" role="presentation" onclick={close}>
    <div class="add-mem" role="dialog" aria-labelledby="add-mem-title" onclick={(e) => e.stopPropagation()}>
      <header class="add-mem-h">
        <span class="add-mem-ico"><Users size={22} /></span>
        <div>
          <h3 id="add-mem-title">{adding ? 'Add Members' : 'New Group'}</h3>
          <p>{adding ? 'Add friends to this group.' : 'Pick friends to start a group chat.'}</p>
        </div>
        <button type="button" class="btn icon add-mem-x" title="Close" onclick={close}><X size={18} /></button>
      </header>
      <label class="add-mem-search">
        <Search size={16} />
        <input placeholder="Search friends..." bind:value={groupQuery} />
      </label>
      <div class="add-mem-list">
        {#each friendChoices as friend (friend.id)}
          {@const on = picked.includes(String(friend.id))}
          <button type="button" class="add-mem-row" class:on onclick={() => togglePick(friend.id)}>
            <Avatar user={friend} size={36} />
            <span class="add-mem-meta">
              <strong>{friend.displayName || friend.username}</strong>
              <em>@{friend.username}</em>
            </span>
            <span class="add-mem-check" class:on aria-hidden="true"></span>
          </button>
        {:else}
          <p class="add-mem-empty">{adding ? 'Everyone you can add is already here.' : 'No friends match.'}</p>
        {/each}
      </div>
      <footer class="add-mem-foot">
        <span>{picked.length} selected</span>
        <button
          type="button"
          class="btn brand"
          disabled={busy || !picked.length || (adding && !groupCap)}
          onclick={() => go(submitGroup)}
        >
          <UserPlus size={16} />
          {adding ? 'Add' : 'Create'}
        </button>
      </footer>
    </div>
  </div>
{:else if kind === 'add-server'}
<div class="overlay modal" role="presentation" onclick={close}>
  <div class="sheet create-server" role="dialog" aria-labelledby="create-server-title" onclick={(e) => e.stopPropagation()}>
    <div class="create-dash">
      <aside class="create-art" aria-hidden="true" style="background-image: url('night.png?v=4')">
        <div class="create-art-copy">
          <h2 id="create-server-title">Create Your Server</h2>
          <p>Bring people together, start a community, and make your own space on Nebula.</p>
          <ul>
            <li>
              <span><UserPlus size={16} /></span>
              <div>
                <strong>Invite friends</strong>
                <em>and grow your community</em>
              </div>
            </li>
            <li>
              <span><Zap size={16} /></span>
              <div>
                <strong>Customize your server</strong>
                <em>with themes and settings</em>
              </div>
            </li>
            <li>
              <span><Star size={16} /></span>
              <div>
                <strong>Share your interests</strong>
                <em>and connect with others</em>
              </div>
            </li>
          </ul>
          <p class="create-art-hand">Your community. Your rules. ♡</p>
        </div>
      </aside>
      <div class="create-main">
        {#if addStep === 'join'}
          <header class="create-head">
            <h3>Join a Server</h3>
            <button type="button" class="create-x" title="Close" onclick={close}><X size={16} /></button>
          </header>
          <div class="create-form">
            <p class="create-form-lead">Enter an invite below to join an existing server.</p>
            <label class="create-label">Invite link</label>
            <div class="create-input">
              <input bind:value={code} maxlength="120" placeholder="https://nebulaapp.space/nebula" />
            </div>
          </div>
          <footer class="create-actions">
            <button type="button" class="create-join" onclick={() => (addStep = 'create')}>
              <ChevronLeft size={16} /> Back
            </button>
            <button type="button" class="create-submit" disabled={busy || !code.trim()} onclick={() => go(joinServer)}>
              Join Server
            </button>
          </footer>
        {:else}
          <header class="create-head">
            <div class="create-tabs" role="tablist">
              <button type="button" role="tab" class:on={createTab === 'own'} aria-selected={createTab === 'own'} onclick={() => (createTab = 'own')}>
                <Sparkles size={15} /> Create Your Own
              </button>
              <button type="button" role="tab" class:on={createTab === 'template'} aria-selected={createTab === 'template'} onclick={() => (createTab = 'template')}>
                <LayoutGrid size={15} /> Use a Template
              </button>
            </div>
            <button type="button" class="create-x" title="Close" onclick={close}><X size={16} /></button>
          </header>
          {#if createTab === 'template'}
            <div class="create-form create-templates">
              <p class="create-form-lead">Start with channels and a category. You can still name it and add an icon.</p>
              <div class="create-template-grid">
                {#each SERVER_CATEGORIES as row (row.id)}
                  {@const Icon = row.Icon}
                  <button type="button" class="create-template-row" class:on={addCategory === row.id} onclick={() => pickTemplate(row.id)}>
                    <span class="create-cat-ico">
                      {#if row.id === 'anime'}
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M3 7h18" /><path d="M4 11h16" /><path d="M6 7v13" /><path d="M18 7v13" /><path d="M2 4.5 22 6" />
                        </svg>
                      {:else}
                        <Icon size={18} />
                      {/if}
                    </span>
                    <strong>{row.label}</strong>
                    <ChevronRight size={16} />
                  </button>
                {/each}
              </div>
            </div>
            <footer class="create-actions">
              <button type="button" class="create-join" onclick={() => (addStep = 'join')}>
                Have an invite already?
              </button>
            </footer>
          {:else}
            <div class="create-form">
              <label class="create-icon-drop">
                {#if iconUrl}
                  <img src={iconUrl} alt="" />
                {:else}
                  <span class="create-icon-well"><Image size={22} /></span>
                {/if}
                <strong>Upload Server Icon</strong>
                <em>Recommended: 512×512 • PNG, JPG</em>
                <span class="create-icon-btn">Choose Image</span>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onchange={(e) => go(() => setGroupIcon(e))} />
              </label>
              <label class="create-label">Server Name <span>*</span></label>
              <div class="create-input">
                <Sparkles size={16} />
                <input bind:value={name} maxlength="40" placeholder="Enter server name..." />
              </div>
              <label class="create-label">Description (Optional)</label>
              <div class="create-input create-textarea">
                <Pencil size={16} />
                <textarea bind:value={extra} maxlength="200" rows="2" placeholder="Tell people what your server is about..."></textarea>
                <small>{extra.length}/200</small>
              </div>
              <label class="create-label">Server Category</label>
              <div class="create-cats">
                {#each SERVER_CATEGORIES as row (row.id)}
                  {@const Icon = row.Icon}
                  <button type="button" class="create-cat" class:on={addCategory === row.id} onclick={() => pickCategory(row.id)}>
                    <span>
                      {#if row.id === 'anime'}
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                          <path d="M3 7h18" /><path d="M4 11h16" /><path d="M6 7v13" /><path d="M18 7v13" /><path d="M2 4.5 22 6" />
                        </svg>
                      {:else}
                        <Icon size={20} />
                      {/if}
                    </span>
                    {row.label}
                  </button>
                {/each}
              </div>
            </div>
            <footer class="create-actions">
              <button type="button" class="create-join" onclick={() => (addStep = 'join')}>
                <Link2 size={16} /> Join a Server
              </button>
              <button type="button" class="create-submit" disabled={busy || name.trim().length < 2} onclick={() => go(createNewServer)}>
                <Sparkles size={16} /> Create Server <ChevronRight size={16} />
              </button>
            </footer>
          {/if}
        {/if}
      </div>
    </div>
  </div>
</div>
{:else}
<div class="overlay modal" role="presentation" onclick={close}>
  <div class="sheet" class:channel-sheet={kind === 'edit-channel'} class:create-channel={kind === 'channel' || kind === 'discussion'} class:report-sheet={kind === 'user-report'} class:confirm-sheet={kind === 'delete-channel'} role="dialog" onclick={(e) => e.stopPropagation()}>
    <div class="sheet-h">
      <h3>
        {#if kind === 'invite'}Invite people
        {:else if kind === 'channel' || kind === 'discussion'}Create channel
        {:else if kind === 'category'}Create category
        {:else if kind === 'lock'}Lock server
        {:else if kind === 'notify'}Notification settings
        {:else if kind === 'channel-notify'}Notifications
        {:else if kind === 'voice-log'}Voice log
        {:else if kind === 'report-server'}Report server
        {:else if kind === 'nick'}Nickname
        {:else if kind === 'mute'}Mute server
        {:else if kind === 'report'}Report a member
        {:else if kind === 'pings'}Ping roles
        {:else if kind === 'edit-channel'}Edit channel
        {:else if kind === 'onboarding'}Before you chat
        {:else if kind === 'user-report'}Report {ui.dialog.user?.displayName || ui.dialog.user?.username || 'user'}
        {:else if kind === 'leave'}Leave Nebula
        {:else if kind === 'leave-server'}Leave server
        {:else if kind === 'delete-channel'}Delete channel
        {:else}Server{/if}
      </h3>
      {#if kind !== 'user-report'}<button class="btn icon" onclick={close}><X size={16} /></button>{/if}
    </div>
    <div class="body">
      {#if kind === 'invite'}
        {#if vanity}
          <p class="hint">Share this link. Anyone with it can join.</p>
          <div class="row"><code>{serverInvite(vanity)}</code></div>
          <button class="btn brand" style="width:auto;margin-top:12px" onclick={() => go(async () => {
            try { await navigator.clipboard.writeText(serverInvite(vanity)); } catch (_) {}
            toast('Invite link copied');
          })}>Copy link</button>
        {:else}
          <p class="hint">This server has fewer than 5 members, so each invite is a random link.</p>
          {#each invites as inv}
            <div class="row"><code>{serverInvite(inv.slug || inv.code)}</code><span class="hint">{inv.uses || 0} uses</span></div>
          {:else}<p class="hint">No links yet.</p>{/each}
          <button class="btn brand" style="width:auto;margin-top:12px" onclick={() => go(async () => {
            const data = await api('/api/servers/' + ui.serverId + '/invites', { method: 'POST', body: {} });
            const link = serverInvite(data.slug);
            try { await navigator.clipboard.writeText(link); } catch (_) {}
            toast('Invite link copied');
            await loadInvites();
          })}>Create invite link</button>
        {/if}

      {:else if kind === 'promote'}
        <p class="hint">Copies an invite link you can send anywhere.</p>
        <button class="btn brand" style="width:auto" onclick={() => go(async () => {
          const data = await api('/api/servers/' + ui.serverId + '/invites', { method: 'POST', body: {} });
          const link = serverInvite(data.slug);
          const text = 'Join ' + (ui.serverMeta?.name || 'my server') + ' on Nebula: ' + link;
          try { await navigator.clipboard.writeText(text); } catch (_) {}
          toast('Copied');
          close();
        })}>Copy invite link</button>

      {:else if kind === 'channel' || kind === 'discussion'}
        <p class="create-where">in {channelPlace}</p>
        <p class="create-label">Type</p>
        <div class="create-types">
          <button type="button" class:on={channelKind === 'text'} onclick={() => pickChannelKind('text')}><Hash size={16} /> Text</button>
          <button type="button" class:on={channelKind === 'voice'} onclick={() => pickChannelKind('voice')}><Volume2 size={16} /> Voice</button>
          <button type="button" class:on={channelKind === 'stage'} onclick={() => pickChannelKind('stage')}><Megaphone size={16} /> Stage</button>
          <button type="button" class:on={channelKind === 'discussion'} onclick={() => pickChannelKind('discussion')}><MessageSquare size={16} /> Discussion</button>
        </div>
        <p class="create-label">Channel name</p>
        <label class="create-name">
          <span aria-hidden="true">{#if channelKind === 'stage'}<Megaphone size={18} />{:else if channelKind === 'voice'}<Volume2 size={18} />{:else}<Hash size={18} />{/if}</span>
          <input value={name} maxlength={channelKind === 'discussion' ? 100 : 32} placeholder={channelKind === 'stage' ? 'Town Hall' : channelKind === 'voice' ? 'Gaming Lounge' : channelKind === 'discussion' ? 'A short title' : 'new-channel'} oninput={onChannelName} />
        </label>
        {#if channelKind === 'discussion'}
          <p class="create-label">First message</p>
          <label class="create-name">
            <input bind:value={extra} maxlength="2000" placeholder="Start the conversation" />
          </label>
        {/if}
        <div class="create-rule"></div>
        <div class="create-row">
          <div>
            <strong>Private Channel <Lock size={15} /></strong>
            <p>Only the roles you pick (plus the owner and server managers) can see and use it.</p>
          </div>
          <button type="button" class="switch" class:on={channelPrivate} role="switch" aria-checked={channelPrivate} onclick={() => (channelPrivate = !channelPrivate)}><i></i></button>
        </div>
        {#if channelKind === 'text'}
          <div class="create-rule"></div>
          <div class="create-row">
            <div>
              <strong>Read-only <VolumeX size={15} /></strong>
              <p>Everyone can read and react, but only the roles you pick (plus managers) can post. Great for #announcements.</p>
            </div>
            <button type="button" class="switch" class:on={channelReadOnly} role="switch" aria-checked={channelReadOnly} onclick={() => (channelReadOnly = !channelReadOnly)}><i></i></button>
          </div>
          <div class="create-rule"></div>
          <div class="create-row">
            <div>
              <strong>Slowmode</strong>
              <p>How long people wait between messages. Moderators aren’t affected.</p>
            </div>
            <select class="create-slow" value={String(channelSlow)} onchange={(e) => (channelSlow = Number(e.currentTarget.value) || 0)}>
              {#each SLOW as [value, label]}<option value={String(value)}>{label}</option>{/each}
            </select>
          </div>
        {:else if channelKind === 'stage'}
          <p class="hint">People join as listeners with their microphone off. A moderator starts the stage, then brings people up to speak.</p>
        {/if}
        <div class="create-foot">
          <button type="button" class="create-cancel" onclick={close}>Cancel</button>
          <button class="btn brand" type="button" disabled={busy} onclick={() => go(async () => {
            if (channelKind === 'discussion') {
              const channelId = ui.dialog.channelId || ui.channelId || (ui.channels || []).find((row) => row.type === 'text')?.id;
              if (!channelId) throw new Error('Add a text channel first');
              const title = name.trim();
              const content = extra.trim();
              if (!title) throw new Error('Give the discussion a name');
              if (!content) throw new Error('Write the first message');
              const data = await api('/api/channels/' + encodeURIComponent(channelId) + '/threads', {
                method: 'POST',
                body: { serverId: ui.serverId, name: title, content, private: channelPrivate },
              });
              const channelName = (ui.channels || []).find((row) => row.id === channelId)?.name || 'channel';
              close();
              if (data.thread) await openThread({ ...data.thread, channelName });
              return;
            }
            const data = await api('/api/servers/' + ui.serverId + '/channels', {
              method: 'POST',
              body: {
                name,
                type: channelKind === 'voice' || channelKind === 'stage' ? 'voice' : 'text',
                private: channelPrivate,
                readOnly: channelKind === 'text' && channelReadOnly,
                slowmode: channelKind === 'text' ? channelSlow : 0,
                stage: channelKind === 'stage',
              },
            });
            if (ui.dialog.categoryId && data.channel?.id && hasPerm(PERM.MANAGE_CHANNELS)) {
              await guildAction({ type: 'set-category', channelId: data.channel.id, categoryId: ui.dialog.categoryId });
            }
            close();
            await openServer(ui.serverId, { keepDialog: true });
          })}>Create channel</button>
        </div>

      {:else if kind === 'category'}
        <div class="field"><label>Name</label><input bind:value={name} maxlength="40" placeholder="Community" /></div>
        <button class="btn brand" style="width:auto" onclick={() => go(async () => {
          const title = name.trim();
          if (!title) throw new Error('Category name required');
          if ((ui.categories || []).some((cat) => String(cat.name || '').trim().toLowerCase() === title.toLowerCase())) throw new Error('A category with that name already exists');
          await guildAction({ type: 'category', name: title });
          close();
          await reloadSettings();
        })}>Create</button>

      {:else if kind === 'lock'}
        <p class="hint">Nobody new can join, and only people who manage the server can post.</p>
        <div class="actions">
          {#each [[15, '15 minutes'], [60, '1 hour'], [1440, '1 day'], [0, 'Unlock']] as [min, label]}
            <button class="btn sm" onclick={() => go(async () => { await guildAction({ type: 'lock', minutes: min }); toast(min ? 'Server locked' : 'Server unlocked'); close(); })}>{label}</button>
          {/each}
        </div>

      {:else if kind === 'channel-notify'}
        <div class="stack">
          {#each [['all', 'All messages'], ['mentions', 'Only @mentions'], ['nothing', 'Nothing']] as [id, title]}
            <button class="btn sheet-choice" class:brand={channelNotify(ui.dialog.channel?.id) === id || (id === 'all' && channelNotify(ui.dialog.channel?.id) === 'default')} onclick={() => { setChannelNotify(ui.dialog.channel?.id, id); close(); }}>{title}</button>
          {/each}
        </div>

      {:else if kind === 'voice-log'}
        {@const people = ui.voiceRooms[ui.dialog.channel?.id] || []}
        {#if people.length}
          {#each people as person (person.id)}
            <div class="row"><strong>{person.displayName || person.username}</strong></div>
          {/each}
        {:else}
          <p class="hint">No one is in this voice channel.</p>
        {/if}

      {:else if kind === 'report-server'}
        <p class="hint">This report goes to Nebula's admins.</p>
        <div class="field"><label>What happened</label><input bind:value={extra} maxlength="400" placeholder="What should they look at?" /></div>
        <button class="btn brand" style="width:auto" onclick={() => go(async () => {
          const mem = await api('/api/members?serverId=' + encodeURIComponent(ui.serverId));
          const owner = (mem.members || []).find((person) => person.serverOwner && String(person.id) !== String(ui.me?.id));
          if (!owner) throw new Error('Could not send that report');
          await api('/api/reports', { method: 'POST', body: { userId: owner.id, reason: 'other', text: 'Server ' + (ui.serverMeta?.name || '') + (extra ? ': ' + extra : '') } });
          close();
          toast('Report sent');
        })}>Send report</button>

      {:else if kind === 'notify'}
        <div class="stack">
          {#each [['all', 'All messages', 'Ping me for every message'], ['mentions', 'Only @mentions', 'Pings for @you and @everyone'], ['nothing', 'Nothing', 'Stay quiet']] as [id, title, sub]}
            <button class="btn sheet-choice" class:brand={notifyMode() === id} onclick={() => { localStorage.setItem('nebula-notify-' + ui.serverId, id); close(); }}>
              <strong>{title}</strong>
              <span class="hint">{sub}</span>
            </button>
          {/each}
        </div>

      {:else if kind === 'nick'}
        <div class="field"><label>Nickname on this server</label><input bind:value={name} maxlength="32" /></div>
        <button class="btn brand" style="width:auto" onclick={() => go(async () => { await guildAction({ type: 'nick', nick: name }); close(); await loadMembers(); })}>Save</button>

      {:else if kind === 'mute'}
        <div class="stack">
          {#each [[900000, '15 minutes'], [3600000, '1 hour'], [28800000, '8 hours'], [86400000, '24 hours'], [31536000000, 'Until I turn it back on'], [0, 'Unmute']] as [ms, label]}
            <button class="btn sheet-choice" onclick={() => { localStorage.setItem('nebula-mute-' + ui.serverId, ms ? String(Date.now() + ms) : '0'); close(); }}>{label}{serverMuted() && ms === 0 ? '' : ''}</button>
          {/each}
        </div>

      {:else if kind === 'user-report'}
        <p class="hint report-lead">Only Nebula's admins see reports. They won't know who sent it.</p>
        <div class="report-reasons">
          {#each [['harassment', 'Harassment or bullying'], ['hate', 'Hate speech or slurs'], ['sexual', 'Sexual content'], ['child', 'Child safety (someone may be a minor at risk)'], ['threats', 'Threats or violence'], ['self-harm', 'Self-harm or suicide'], ['spam', 'Spam or scams'], ['illegal', 'Something illegal'], ['other', 'Something else']] as [id, label]}
            <label class="report-choice"><input type="radio" name="report-reason" value={id} bind:group={name} /> {label}</label>
          {/each}
        </div>
        <div class="field"><label>Anything else? (optional)</label><textarea bind:value={extra} maxlength="500" rows="3" placeholder="Links, context, what happened..."></textarea></div>
        <div class="group-actions">
          <button class="btn report-cancel" type="button" onclick={close}>Cancel</button>
          <button class="btn report-send" type="button" disabled={busy || !name} onclick={() => go(async () => {
            await api('/api/reports', { method: 'POST', body: { userId: ui.dialog.user?.id, reason: name, text: extra, messageId: ui.dialog.message?.id || '' } });
            close();
            toast('Report sent');
          })}>Send report</button>
        </div>
      {:else if kind === 'report'}
        <div class="field"><label>Their user id</label><input bind:value={name} placeholder="4" /></div>
        <div class="field"><label>What happened</label><input bind:value={extra} maxlength="400" /></div>
        <button class="btn brand" style="width:auto" onclick={() => go(async () => {
          const mem = await api('/api/members?serverId=' + encodeURIComponent(ui.serverId));
          const user = (mem.members || []).find((m) => String(m.uid) === name.trim());
          if (!user) throw new Error('No member with that id');
          await guildAction({ type: 'report', userId: user.id, text: extra });
          close();
          toast('Report sent');
        })}>Send report</button>

      {:else if kind === 'pings'}
        {#if !pingRoles.length}<p class="hint">This server has no roles you can pick yet.</p>{/if}
        {#each pingRoles as r}
          <label class="check">
            <input type="checkbox" checked={mine.has(r.id)} onchange={async (e) => {
              try { await guildAction({ type: 'ping-toggle', roleId: r.id }); if (e.target.checked) mine.add(r.id); else mine.delete(r.id); mine = new Set(mine); }
              catch (err) { e.target.checked = !e.target.checked; toast(err.message); }
            }} />
            {r.name}
          </label>
        {/each}
        <p class="hint">Picking a role never gives you extra permissions.</p>

      {:else if kind === 'edit-channel'}
        <ChannelEditor />

      {:else if kind === 'onboarding'}
        <p class="hint">Answer so you land in the right place.</p>
        {#each (ui.onboarding?.questions || []).filter((q) => q.q) as q}
          <label class="check"><input type="checkbox" data-role={q.roleId} /> {q.q}</label>
        {:else}<p class="hint">Nothing to pick. You can finish now.</p>{/each}
        <button class="btn brand" style="width:auto;margin-top:12px" onclick={() => go(async () => {
          const roleIds = [...document.querySelectorAll('[data-role]')].filter((el) => el.checked && el.dataset.role).map((el) => el.dataset.role);
          await guildAction({ type: 'onboard', roleIds });
          ui.onboarding = null;
          close();
          await loadMembers();
        })}>Finish</button>

      {:else if kind === 'leave'}
        <p class="hint">This link will make you leave Nebula. Do you wish to proceed?</p>
        <p class="leave-url">{ui.dialog.url}</p>
        <div class="leave-actions">
          <button class="btn" type="button" onclick={close}>No</button>
          <button class="btn brand" type="button" onclick={() => {
            const url = ui.dialog?.url;
            close();
            if (url) window.open(url, '_blank', 'noopener,noreferrer');
          }}>Yes</button>
        </div>

      {:else if kind === 'leave-server'}
        <p class="hint">Leave {ui.serverMeta?.name || 'this server'}? You will need a new invite to come back.</p>
        <button class="btn danger" onclick={() => go(async () => {
          await guildAction({ type: 'leave' });
          close();
          await openServer('nebula-official');
        })}>Leave server</button>

      {:else if kind === 'delete'}
        <p class="hint">Delete {ui.serverMeta?.name}? This cannot be undone.</p>
        <button class="btn danger" onclick={() => go(async () => {
          await guildAction({ type: 'delete' });
          close();
          await openServer('nebula-official');
        })}>Delete server</button>

      {:else if kind === 'delete-channel'}
        {@const ch = ui.dialog.channel}
        {@const label = ch?.type === 'voice' ? (ch?.name || 'this channel') : '#' + (ch?.name || 'channel')}
        <p class="hint">Delete <strong>{label}</strong>? Messages in it are removed too.</p>
        <div class="leave-actions">
          <button class="btn" type="button" onclick={close}>Cancel</button>
          <button class="btn danger-fill" type="button" disabled={busy} onclick={() => go(async () => {
            if (!ch?.id) return;
            await api('/api/servers/' + ui.serverId + '/channels/' + ch.id, { method: 'DELETE' });
            if (ui.channelId === ch.id) ui.channelId = '';
            ui.channelMenu = null;
            close();
            await openServer(ui.serverId, { keepDialog: true });
          })}>Delete</button>
        </div>
      {/if}
    </div>
  </div>
</div>
{/if}
