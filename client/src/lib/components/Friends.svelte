<script>
  import { Ban, Check, ChevronDown, ChevronLeft, Clock, Mail, MessageSquare, MoreHorizontal, Phone, Search, Sparkles, UserPlus, Users, X, Zap } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import NameExtras from './NameExtras.svelte';
  import Photo from './Photo.svelte';
  import { ui, showAddFriend, openDm, openPopout, friendAct, toast, relation, saveStatus, copyText } from '../state.svelte.js';
  import { seenPhrase, countsAsOnline, presenceDot } from '../seen.js';
  import { playingName, SITE_ORIGIN } from '../format.js';
  import { startCall } from '../voice.js';
  import { api } from '../api.js';
  import { t } from '../i18n.svelte.js';

  const STATUSES = [
    { id: 'online', label: 'Online' },
    { id: 'idle', label: 'Idle' },
    { id: 'dnd', label: 'Do Not Disturb' },
    { id: 'offline', label: 'Invisible' },
  ];

  let q = $state('');
  let name = $state('');
  let people = $state([]);
  let finding = $state(false);
  let moreId = $state('');
  let moreAt = $state({ x: 0, y: 0 });
  let addNote = $state('');
  let addOk = $state(false);
  let sortBy = $state('online');
  let statusOpen = $state(false);
  let statusBusy = $state(false);

  $effect(() => {
    if (!moreId && !statusOpen) return;
    const onKey = (event) => { if (event.key === 'Escape') { moreId = ''; statusOpen = false; } };
    const away = (event) => {
      const node = event.target;
      if (node instanceof Element && node.closest('.friend-menu, .pal-more, .pal-status-menu, .pal-hero-status')) return;
      moreId = '';
      statusOpen = false;
    };
    window.addEventListener('keydown', onKey);
    const timer = setTimeout(() => window.addEventListener('pointerdown', away), 0);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', away);
    };
  });

  const adding = $derived(ui.hub === 'add' || ui.mode === 'add');
  const tab = $derived(ui.friendsTab === 'suggested' ? 'all' : (ui.friendsTab || 'all'));
  const myStatus = $derived.by(() => {
    const choice = ui.me?.statusChoice || ui.me?.status;
    return STATUSES.find((row) => row.id === choice)?.id || 'online';
  });

  function matches(u, query) {
    if (!query) return true;
    return ((u.username || '') + ' ' + (u.displayName || '')).toLowerCase().includes(query);
  }

  const query = $derived(q.trim().toLowerCase());

  const friendPool = $derived((ui.friends || []).filter((u) => matches(u, query)));
  const onlineFriends = $derived(friendPool.filter((u) => countsAsOnline(u)));
  const offlineFriends = $derived(friendPool.filter((u) => !countsAsOnline(u)));
  const incoming = $derived((ui.incoming || []).filter((u) => matches(u, query)));
  const outgoing = $derived((ui.outgoing || []).filter((u) => matches(u, query)));
  const blocked = $derived((ui.blocked || []).filter((u) => matches(u, query)));

  const allCount = $derived((ui.friends || []).length);
  const onlineCount = $derived((ui.friends || []).filter((u) => countsAsOnline(u)).length);
  const offlineCount = $derived(allCount - onlineCount);
  const pendingCount = $derived((ui.incoming || []).length + (ui.outgoing || []).length);
  const requestCount = $derived((ui.incoming || []).length);
  const blockedCount = $derived((ui.blocked || []).length);

  let viewKey = $state('');
  $effect(() => {
    const next = adding ? 'add' : tab;
    if (next === viewKey) return;
    viewKey = next;
    moreId = '';
    statusOpen = false;
  });

  function sortName(a, b) {
    return String(a.displayName || a.username || '').localeCompare(String(b.displayName || b.username || ''), undefined, { sensitivity: 'base' });
  }

  const onlineSorted = $derived.by(() => {
    const rank = { online: 0, idle: 1, dnd: 2 };
    return [...onlineFriends].sort((a, b) => {
      const da = rank[presenceDot(a)] ?? 3;
      const db = rank[presenceDot(b)] ?? 3;
      return da - db || sortName(a, b);
    });
  });
  const offlineSorted = $derived([...offlineFriends].sort(sortName));

  const listed = $derived.by(() => {
    const rows = tab === 'online' ? onlineSorted : tab === 'offline' ? offlineSorted : [...onlineSorted, ...offlineSorted];
    if (sortBy === 'name') return [...rows].sort(sortName);
    return rows;
  });

  const listTitle = $derived.by(() => {
    if (tab === 'online') return 'Online';
    if (tab === 'offline') return 'Offline';
    return 'All Friends';
  });

  const activeNow = $derived(onlineSorted.filter((u) => playingName(u) || u.customStatus).slice(0, 8));

  function liveLabel(u) {
    const dot = presenceDot(u);
    if (dot === 'idle') return 'Idle';
    if (dot === 'dnd') return 'Do not disturb';
    if (dot === 'online') return 'Online';
    return 'Offline';
  }

  function lineFor(u) {
    const play = playingName(u);
    const live = countsAsOnline(u);
    const head = liveLabel(u);
    if (play) return head + ' · Playing ' + play;
    if (u.customStatus) return head + ' · ' + u.customStatus;
    if (!live) {
      const seen = seenPhrase(u);
      if (seen && seen !== 'offline') return 'Offline · ' + seen;
      return 'Offline';
    }
    return head;
  }

  function meLine() {
    return lineFor(ui.me || {});
  }

  function goTab(id) {
    ui.hub = 'friends';
    if (ui.mode === 'add') ui.mode = 'friends';
    ui.friendsTab = id;
  }

  function addMessage(err) {
    const m = String(err?.message || err || '');
    if (/not found/i.test(m)) return 'User not found';
    if (/Already friends/i.test(m)) return 'Already friends';
    if (/already sent/i.test(m)) return 'Request already pending';
    return m || 'Request failed';
  }

  async function add() {
    const raw = name.trim();
    if (!raw) return;
    addNote = '';
    addOk = false;
    try {
      const body = raw.startsWith('#') ? { uid: raw.slice(1) } : { username: raw };
      const data = await friendAct('request', body);
      name = '';
      people = [];
      if (data?.status === 'accepted') {
        addOk = true;
        addNote = 'You are now friends';
      } else {
        addOk = true;
        addNote = 'Friend request sent';
      }
    } catch (err) {
      addOk = false;
      addNote = addMessage(err);
    }
  }

  async function findPeople() {
    addNote = '';
    const queryText = name.trim();
    if (queryText.length < 1) {
      people = [];
      return;
    }
    finding = true;
    try {
      const data = await api('/api/users/search?q=' + encodeURIComponent(queryText));
      people = data.users || [];
    } catch (err) {
      toast(err.message);
    } finally {
      finding = false;
    }
  }

  async function requestUser(user) {
    addNote = '';
    addOk = false;
    const rel = relation(user.id);
    if (rel === 'friends') {
      addOk = false;
      addNote = 'Already friends';
      return;
    }
    if (rel === 'outgoing') {
      addOk = false;
      addNote = 'Request already pending';
      return;
    }
    if (rel === 'incoming') {
      try {
        await friendAct('accept', { userId: user.id });
        addOk = true;
        addNote = 'You are now friends';
      } catch (err) {
        addNote = addMessage(err);
      }
      return;
    }
    try {
      await friendAct('request', { username: user.username });
      addOk = true;
      addNote = 'Friend request sent';
    } catch (err) {
      addNote = addMessage(err);
    }
  }

  async function run(kind, user) {
    moreId = '';
    try {
      await friendAct(kind, { userId: user.id });
    } catch (err) {
      toast(err.message);
    }
  }

  function openPerson(user, event) {
    event.stopPropagation();
    moreId = '';
    statusOpen = false;
    openPopout(user, event.clientX, event.clientY);
  }

  function searchLabel(user) {
    const rel = relation(user.id);
    if (rel === 'friends') return 'Friends';
    if (rel === 'outgoing') return 'Pending';
    if (rel === 'incoming') return 'Accept';
    if (rel === 'blocked') return 'Blocked';
    return 'Add friend';
  }

  async function pickStatus(id) {
    if (!ui.me || statusBusy || myStatus === id) {
      statusOpen = false;
      return;
    }
    const previous = ui.me.statusChoice || ui.me.status || 'online';
    statusBusy = true;
    ui.me = { ...ui.me, statusChoice: id };
    try {
      await saveStatus(id);
    } catch (err) {
      if (ui.me) ui.me = { ...ui.me, statusChoice: previous };
      toast(err.message || 'Could not update status');
    } finally {
      statusBusy = false;
      statusOpen = false;
    }
  }

  function inviteFriends() {
    const handle = String(ui.me?.username || '').trim();
    if (!handle) {
      toast('Set a username first');
      return;
    }
    copyText(SITE_ORIGIN + '/' + handle, 'profile link');
  }

  function count(n) {
    return n > 99 ? '99+' : String(n);
  }
</script>

<div class="pal friends-dash">
  <aside class="pal-nav">
    <div class="pal-nav-head">
      <h1>{t('Friends')}</h1>
      <p>Your friends, all in one place.</p>
    </div>
    <label class="pal-search pal-nav-search">
      <Search size={15} />
      <input placeholder="Search friends..." bind:value={q} />
    </label>
    <nav class="pal-filters" aria-label="Friend filters">
      <button type="button" class:on={!adding && tab === 'all'} onclick={() => goTab('all')}>
        <Users size={16} /> All Friends <em>{count(allCount)}</em>
      </button>
      <button type="button" class:on={!adding && tab === 'online'} onclick={() => goTab('online')}>
        <i class="pal-dot online"></i> {t('Online')} <em>{count(onlineCount)}</em>
      </button>
      <button type="button" class:on={!adding && tab === 'offline'} onclick={() => goTab('offline')}>
        <i class="pal-dot"></i> Offline <em>{count(offlineCount)}</em>
      </button>
      <button type="button" class:on={!adding && tab === 'pending'} onclick={() => goTab('pending')}>
        <Clock size={16} /> {t('Pending')} <em>{count(pendingCount)}</em>
      </button>
      <button type="button" class:on={!adding && tab === 'blocked'} onclick={() => goTab('blocked')}>
        <Ban size={16} /> {t('Blocked')} <em>{count(blockedCount)}</em>
      </button>
    </nav>
    <p class="pal-quick-label"><Zap size={12} /> Quick Actions</p>
    <div class="pal-quick">
      <button type="button" class:on={adding} onclick={showAddFriend}><UserPlus size={16} /> {t('Add friend')}</button>
      <button type="button" class:on={!adding && tab === 'pending'} onclick={() => goTab('pending')}>
        <Mail size={16} /> Friend Requests
        {#if requestCount}<em>{count(requestCount)}</em>{/if}
      </button>
      <button type="button" class:on={!adding && tab === 'blocked'} onclick={() => goTab('blocked')}><Ban size={16} /> Blocked Users</button>
    </div>
    <div class="pal-stay">
      <strong>Stay connected!</strong>
      <p>Add friends and grow your community.</p>
      <button type="button" onclick={inviteFriends}>Invite Friends →</button>
    </div>
  </aside>

  <section class="pal-center">
    <header class="pal-top pal-bar">
      <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
      <div class="pal-title">
        <h1>{t('Friends')} <Sparkles size={16} /></h1>
        <p>Connect with your friends and see what they're up to.</p>
      </div>
      <nav class="pal-tabs" aria-label="Friends tabs">
        <button type="button" class:on={!adding && tab === 'all'} onclick={() => goTab('all')}>All</button>
        <button type="button" class:on={!adding && tab === 'online'} onclick={() => goTab('online')}>{t('Online')}</button>
        <button type="button" class:on={!adding && tab === 'offline'} onclick={() => goTab('offline')}>Offline</button>
        <button type="button" class:on={!adding && tab === 'pending'} onclick={() => goTab('pending')}>
          {t('Pending')}
          {#if ui.incoming.length}<em>{count(ui.incoming.length)}</em>{/if}
        </button>
        <button type="button" class:on={!adding && tab === 'blocked'} onclick={() => goTab('blocked')}>{t('Blocked')}</button>
      </nav>
      <button type="button" class="hub-create pal-add-btn" class:on={adding} onclick={showAddFriend}><UserPlus size={16} /> {t('Add friend')}</button>
    </header>

    <div class="pal-main">
      <label class="pal-search pal-center-search">
        <Search size={15} />
        <input placeholder="Search friends..." bind:value={q} />
      </label>
      {#if adding}
        <div class="add-box pal-add">
          <h2>{t('Add friend')}</h2>
          <p>You can add friends with their username or a user id like #1.</p>
          <form class="add-row" onsubmit={(e) => { e.preventDefault(); add(); }}>
            <Search size={16} />
            <input bind:value={name} maxlength="32" placeholder="Enter a username" oninput={findPeople} />
            <button class="btn brand" style="width:auto" type="submit" disabled={!name.trim()}>Send Request</button>
          </form>
          {#if addNote}<p class="pal-add-note" class:ok={addOk}>{addNote}</p>{/if}
          {#if finding}<p class="hint">Searching…</p>{/if}
          {#each people as u (u.id)}
            <div class="pal-row pal-row-static">
              <button type="button" class="pal-open" onclick={(e) => openPerson(u, e)}>
                <Avatar user={u} size={40} />
                <span class="pal-copy">
                  <strong><Name user={u} /></strong>
                  <small>@{u.username}</small>
                </span>
              </button>
              <span class="pal-tools pal-tools-on">
                {#if relation(u.id) === 'none'}
                  <button type="button" class="btn sm" onclick={() => requestUser(u)}>Add friend</button>
                {:else if relation(u.id) === 'incoming'}
                  <button type="button" class="btn sm" onclick={() => requestUser(u)}>Accept</button>
                {:else}
                  <em>{searchLabel(u)}</em>
                {/if}
              </span>
            </div>
          {/each}
          {#if !finding && name.trim() && !people.length && !addNote}<p class="hint">No one with that name.</p>{/if}
        </div>
      {:else}
        {#if ui.me}
          <section class="pal-hero" class:status-open={statusOpen}>
            <div class="pal-hero-banner">
              {#if ui.me.bannerUrl}<Photo url={ui.me.bannerUrl} fill />{/if}
            </div>
            <div class="pal-hero-body">
              <button type="button" class="pal-hero-face" onclick={(e) => openPerson(ui.me, e)}>
                <Avatar user={ui.me} size={64} />
              </button>
              <div class="pal-hero-id">
                <strong><Name user={ui.me} /> <NameExtras user={ui.me} /></strong>
                <small><i class="pal-dot {presenceDot(ui.me)}"></i> {meLine()}</small>
              </div>
              <div class="pal-hero-status">
                <button type="button" onclick={(event) => { event.stopPropagation(); statusOpen = !statusOpen; }}>
                  Set Status <ChevronDown size={14} />
                </button>
                {#if statusOpen}
                  <div class="pal-status-menu" onclick={(event) => event.stopPropagation()}>
                    {#each STATUSES as row (row.id)}
                      <button type="button" class:on={myStatus === row.id} onclick={() => pickStatus(row.id)}>
                        <i class="pal-dot {row.id}"></i> {t(row.label)}
                      </button>
                    {/each}
                  </div>
                {/if}
              </div>
            </div>
          </section>
        {/if}

        <div class="friends-body pal-list">
          {#if tab === 'blocked'}
            {#if blocked.length}
              <h2 class="pal-sec"><Users size={14} /> Blocked — {blocked.length}</h2>
              {#each blocked as u (u.id)}
                <div class="pal-row pal-row-static pal-friend">
                  <button type="button" class="pal-open" onclick={(e) => openPerson(u, e)}>
                    <Avatar user={u} size={40} />
                    <span class="pal-copy">
                      <strong><Name user={u} /></strong>
                      <small>@{u.username}</small>
                    </span>
                  </button>
                  <span class="pal-tools pal-tools-on">
                    <button type="button" class="btn sm" onclick={() => run('unblock', u)}>Unblock</button>
                  </span>
                </div>
              {/each}
            {:else if query}
              <div class="empty-note">
                <strong>No matches</strong>
                <p>No blocked users match “{q.trim()}”.</p>
              </div>
            {:else}
              <div class="empty-note">
                <strong>You have not blocked anyone</strong>
                <p>Blocked people cannot message you or send friend requests.</p>
              </div>
            {/if}
          {:else if tab === 'pending'}
            {#if incoming.length}
              <h2 class="pal-sec">Incoming Requests — {incoming.length}</h2>
              {#each incoming as u (u.id)}
                <div class="pal-row pal-row-static pal-friend">
                  <button type="button" class="pal-open" onclick={(e) => openPerson(u, e)}>
                    <Avatar user={u} size={40} />
                    <span class="pal-copy">
                      <strong><Name user={u} /></strong>
                      <small>@{u.username}</small>
                    </span>
                  </button>
                  <span class="pal-tools pal-tools-on">
                    <button class="btn icon" title="Accept" onclick={() => run('accept', u)}><Check size={16} /></button>
                    <button class="btn icon" title="Ignore" onclick={() => run('decline', u)}><X size={16} /></button>
                  </span>
                </div>
              {/each}
            {/if}
            {#if outgoing.length}
              <h2 class="pal-sec">Outgoing Requests — {outgoing.length}</h2>
              {#each outgoing as u (u.id)}
                <div class="pal-row pal-row-static pal-friend">
                  <button type="button" class="pal-open" onclick={(e) => openPerson(u, e)}>
                    <Avatar user={u} size={40} />
                    <span class="pal-copy">
                      <strong><Name user={u} /></strong>
                      <small>@{u.username} · Pending</small>
                    </span>
                  </button>
                  <span class="pal-tools pal-tools-on">
                    <button class="btn sm" onclick={() => run('cancel', u)}>Cancel Request</button>
                  </span>
                </div>
              {/each}
            {/if}
            {#if !incoming.length && !outgoing.length}
              <div class="empty-note">
                {#if query}
                  <strong>No matches</strong>
                  <p>No pending requests match “{q.trim()}”.</p>
                {:else}
                  <strong>No pending requests</strong>
                  <p>Friend requests you send or get show up here.</p>
                  <button class="btn brand empty-act" type="button" onclick={showAddFriend}>Add friend</button>
                {/if}
              </div>
            {/if}
          {:else if listed.length}
            <div class="pal-list-head">
              <h2 class="pal-sec"><Users size={14} /> {listTitle} ({listed.length})</h2>
              <label class="pal-sort">
                Sort by:
                <select bind:value={sortBy} aria-label="Sort friends">
                  <option value="online">Online</option>
                  <option value="name">Name</option>
                </select>
              </label>
            </div>
            {#each listed as u (u.id)}
              {@render friendRow(u)}
            {/each}
          {:else}
            <div class="empty-note">
              {#if query}
                <strong>No matches</strong>
                <p>No friends match “{q.trim()}”.</p>
              {:else if tab === 'online' && ui.friends.length}
                <strong>Nobody's online right now</strong>
                <p>Your friends are taking a break. Say hi and they'll see it later.</p>
              {:else if tab === 'offline' && ui.friends.length}
                <strong>Everyone's online</strong>
                <p>No offline friends to show right now.</p>
              {:else}
                <strong>No friends yet</strong>
                <p>Add a friend, then say hi.</p>
                <button class="btn brand empty-act" type="button" onclick={showAddFriend}>Add friend</button>
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    </div>
  </section>

  <aside class="pal-rail">
    <div class="pal-now">
      <h2>Active Now <Sparkles size={14} /></h2>
      {#if activeNow.length}
        {#each activeNow as u (u.id)}
          <button type="button" class="pal-now-row" onclick={(e) => openPerson(u, e)}>
            <Avatar user={u} size={36} />
            <span>
              <strong><Name user={u} /> <NameExtras user={u} /></strong>
              <small>{playingName(u) ? 'Playing ' + playingName(u) : (u.customStatus || 'Online')}</small>
            </span>
          </button>
          {#if playingName(u)}
            <div class="pal-now-game">
              <strong>{playingName(u)}</strong>
              <small>in a game</small>
            </div>
          {/if}
        {/each}
      {:else}
        <p class="pal-now-empty">When friends are online, they show up here.</p>
      {/if}
    </div>
  </aside>
</div>

{#snippet friendRow(u)}
  <div class="pal-row pal-friend">
    <button type="button" class="pal-open" onclick={(e) => openPerson(u, e)}>
      <Avatar user={u} size={40} />
      <span class="pal-copy">
        <strong><Name user={u} /> <NameExtras user={u} /></strong>
        <small class:live={countsAsOnline(u)}>{lineFor(u)}</small>
      </span>
    </button>
    <span class="pal-tools pal-tools-on">
      <button class="btn icon" title="Message" onclick={(e) => { e.stopPropagation(); openDm(u); }}><MessageSquare size={16} /></button>
      <button class="btn icon" title="Call" onclick={(e) => { e.stopPropagation(); startCall(u); }}><Phone size={16} /></button>
      <button type="button" class="btn icon pal-more" title="More" onclick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const id = String(u.id);
        if (moreId === id) {
          moreId = '';
          return;
        }
        const box = event.currentTarget.getBoundingClientRect();
        moreAt = { x: Math.min(box.right - 180, window.innerWidth - 196), y: box.bottom + 6 };
        moreId = id;
      }}><MoreHorizontal size={16} /></button>
    </span>
  </div>
  {#if moreId === String(u.id)}
    <div class="friend-menu pal-friend-menu" style="left:{moreAt.x}px;top:{moreAt.y}px" onclick={(event) => event.stopPropagation()} onpointerdown={(event) => event.stopPropagation()}>
      <button type="button" onclick={(e) => { moreId = ''; openPerson(u, e); }}>View Profile</button>
      <button type="button" class="danger" onclick={() => run('remove', u)}>Remove Friend</button>
      <button type="button" class="danger" onclick={() => run('block', u)}>Block User</button>
    </div>
  {/if}
{/snippet}
