<script>
  import { Check, ChevronLeft, Gamepad2, MessageSquare, MoreHorizontal, Search, UserPlus, Users, X } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import { ui, showAddFriend, openDm, openPopout, friendAct, toast, relation } from '../state.svelte.js';
  import { seenPhrase, countsAsOnline, presenceDot } from '../seen.js';
  import { playingName } from '../format.js';
  import { api } from '../api.js';
  import { t } from '../i18n.svelte.js';

  let q = $state('');
  let name = $state('');
  let people = $state([]);
  let finding = $state(false);
  let moreId = $state('');
  let addNote = $state('');
  let addOk = $state(false);

  $effect(() => {
    if (!moreId) return;
    const close = () => { moreId = ''; };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  });

  const adding = $derived(ui.hub === 'add' || ui.mode === 'add');
  const tab = $derived(ui.friendsTab === 'suggested' ? 'all' : (ui.friendsTab || 'all'));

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

  $effect(() => {
    tab;
    adding;
    moreId = '';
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

  function lineFor(u) {
    if (playingName(u)) return '';
    if (u.customStatus) return u.customStatus;
    return seenPhrase(u);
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
</script>

<div class="pal add-only">
  <header class="pal-top pal-bar">
    <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
    <h1><Users size={18} /> {t('Friends')}</h1>
    <nav class="pal-tabs" aria-label="Friends tabs">
      <button type="button" class:on={!adding && tab === 'all'} onclick={() => { ui.hub = 'friends'; if (ui.mode === 'add') ui.mode = 'friends'; ui.friendsTab = 'all'; }}>All</button>
      <button type="button" class:on={!adding && tab === 'online'} onclick={() => { ui.hub = 'friends'; if (ui.mode === 'add') ui.mode = 'friends'; ui.friendsTab = 'online'; }}>{t('Online')}</button>
      <button type="button" class:on={!adding && tab === 'pending'} onclick={() => { ui.hub = 'friends'; if (ui.mode === 'add') ui.mode = 'friends'; ui.friendsTab = 'pending'; }}>
        {t('Pending')}
        {#if ui.incoming.length}<em>{ui.incoming.length > 99 ? '99+' : ui.incoming.length}</em>{/if}
      </button>
      <button type="button" class:on={!adding && tab === 'blocked'} onclick={() => { ui.hub = 'friends'; if (ui.mode === 'add') ui.mode = 'friends'; ui.friendsTab = 'blocked'; }}>{t('Blocked')}</button>
    </nav>
    <button type="button" class="hub-create pal-add-btn" class:on={adding} onclick={showAddFriend}><UserPlus size={16} /> {t('Add friend')}</button>
  </header>

  <div class="pal-main">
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
      <label class="pal-search">
        <Search size={15} />
        <input placeholder="Search friends..." bind:value={q} />
      </label>
      <div class="friends-body pal-list">
        {#if tab === 'blocked'}
          {#if blocked.length}
            <h2 class="pal-sec">Blocked — {blocked.length}</h2>
            {#each blocked as u (u.id)}
              <div class="pal-row pal-row-static">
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
              <div class="pal-row pal-row-static">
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
              <div class="pal-row pal-row-static">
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
        {:else if tab === 'online'}
          {#if onlineSorted.length}
            <h2 class="pal-sec">Online — {onlineSorted.length}</h2>
            {#each onlineSorted as u (u.id)}
              {@render friendRow(u)}
            {/each}
          {:else}
            <div class="empty-note">
              {#if query}
                <strong>No matches</strong>
                <p>No online friends match “{q.trim()}”.</p>
              {:else if ui.friends.length}
                <strong>Nobody's online right now</strong>
                <p>Your friends are taking a break. Say hi and they'll see it later.</p>
              {:else}
                <strong>No friends yet</strong>
                <p>Add a friend, then say hi.</p>
                <button class="btn brand empty-act" type="button" onclick={showAddFriend}>Add friend</button>
              {/if}
            </div>
          {/if}
        {:else}
          {#if onlineSorted.length}
            <h2 class="pal-sec">Online — {onlineSorted.length}</h2>
            {#each onlineSorted as u (u.id)}
              {@render friendRow(u)}
            {/each}
          {/if}
          {#if offlineSorted.length}
            <h2 class="pal-sec">Offline — {offlineSorted.length}</h2>
            {#each offlineSorted as u (u.id)}
              {@render friendRow(u)}
            {/each}
          {/if}
          {#if !onlineSorted.length && !offlineSorted.length}
            <div class="empty-note">
              {#if query}
                <strong>No matches</strong>
                <p>No friends match “{q.trim()}”.</p>
              {:else}
                <strong>No friends yet</strong>
                <p>Add a friend, then say hi.</p>
                <button class="btn brand empty-act" type="button" onclick={showAddFriend}>Add friend</button>
              {/if}
            </div>
          {/if}
        {/if}
      </div>
    {/if}
  </div>
</div>

{#snippet friendRow(u)}
  <div class="pal-row">
    <button type="button" class="pal-open" onclick={(e) => openPerson(u, e)}>
      <Avatar user={u} size={40} />
      <span class="pal-copy">
        <strong><Name user={u} /></strong>
        {#if playingName(u)}
          <small class="playing"><Gamepad2 size={12} /> Playing {playingName(u)}</small>
        {:else}
          <small>{lineFor(u)}</small>
        {/if}
      </span>
    </button>
    <span class="pal-tools">
      <button class="btn icon" title="Message" onclick={(e) => { e.stopPropagation(); openDm(u); }}><MessageSquare size={16} /></button>
      <button class="btn icon" title="More" onclick={(event) => { event.stopPropagation(); moreId = moreId === u.id ? '' : u.id; }}><MoreHorizontal size={16} /></button>
    </span>
    {#if moreId === u.id}
      <div class="friend-menu" onclick={(event) => event.stopPropagation()}>
        <button type="button" onclick={(e) => { moreId = ''; openPerson(u, e); }}>View Profile</button>
        <button type="button" class="danger" onclick={() => run('remove', u)}>Remove Friend</button>
        <button type="button" class="danger" onclick={() => run('block', u)}>Block User</button>
      </div>
    {/if}
  </div>
{/snippet}
