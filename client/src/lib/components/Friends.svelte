<script>
  import { AtSign, Ban, ChevronLeft, Circle, Clock, Gamepad2, MessageSquare, MoreHorizontal, Phone, Search, Smile, Tags, User, UserPlus, Users, Check, X } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import Photo from './Photo.svelte';
  import MoonBadge from './MoonBadge.svelte';
  import StaffBadge from './StaffBadge.svelte';
  import DevBadge from './DevBadge.svelte';
  import SongButton from './SongButton.svelte';
  import ProfileEffect from './ProfileEffect.svelte';
  import ProfileFacts from './ProfileFacts.svelte';
  import { ui, nowClock, showFriends, showAddFriend, openDm, openPopout, peekProfile, friendAct, toast, relation } from '../state.svelte.js';
  import { startCall } from '../voice.js';
  import { seenPhrase, countsAsOnline, presenceDot, profileSeen } from '../seen.js';
  import { playingName, shortBio, visibleBadges, bannerFocus } from '../format.js';
  import { api } from '../api.js';
  import { t } from '../i18n.svelte.js';

  let q = $state('');
  let name = $state('');
  let people = $state([]);
  let finding = $state(false);
  let moreId = $state('');
  let pickId = $state('');
  let card = $state(null);

  $effect(() => {
    if (!moreId) return;
    const close = () => { moreId = ''; };
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  });

  const adding = $derived(ui.mode === 'add');
  const list = $derived.by(() => {
    let rows = [];
    if (ui.friendsTab === 'blocked') rows = ui.blocked || [];
    else if (ui.friendsTab === 'suggested') rows = ui.suggested || [];
    else if (ui.friendsTab === 'pending') rows = [...(ui.incoming || []), ...(ui.outgoing || [])];
    else {
      rows = ui.friends || [];
      if (ui.friendsTab === 'online') rows = rows.filter((u) => countsAsOnline(u, nowClock.t));
    }
    const query = q.trim().toLowerCase();
    if (query && !adding) rows = rows.filter((u) => ((u.username || '') + ' ' + (u.displayName || '')).toLowerCase().includes(query));
    return rows;
  });

  let seenTab = $state('');
  $effect(() => {
    const tab = ui.friendsTab || '';
    if (seenTab === tab) return;
    seenTab = tab;
    pickId = '';
    card = null;
    moreId = '';
  });

  const picked = $derived.by(() => {
    if (adding || !pickId) return null;
    return (list || []).find((u) => String(u.id) === String(pickId)) || null;
  });

  $effect(() => {
    const person = picked;
    if (!person) {
      card = null;
      return;
    }
    card = person;
    peekProfile(person).then((fresh) => {
      if (fresh && String(fresh.id) === String(person.id)) card = { ...person, ...fresh };
    });
  });

  const showSide = $derived(!!card && !adding);
  const shades = $derived(Array.isArray(card?.profileColors) && card.profileColors.length >= 2 ? card.profileColors : ['#7c3aed', '#c084fc']);
  const skin = $derived(['solid', 'glow', 'rainbow'].includes(card?.profileStyle) ? card.profileStyle : 'gradient');
  const rel = $derived(card ? relation(card.id) : 'none');
  const statusName = { online: 'Online', idle: 'Idle', dnd: 'Do not disturb', offline: 'Offline' };
  const statusColor = { online: '#3ecf8e', idle: '#f0b429', dnd: '#f06a6a', offline: '#8b8e98' };

  function joinedLabel(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
  }

  async function add() {
    const raw = name.trim();
    if (!raw) return;
    try {
      const body = raw.startsWith('#') ? { uid: raw.slice(1) } : { username: raw };
      await friendAct('request', body);
      name = '';
      people = [];
      toast('Friend request sent');
    } catch (err) { toast(err.message); }
  }

  async function findPeople() {
    const query = (adding ? name : q).trim();
    if (query.length < 1) {
      people = [];
      return;
    }
    finding = true;
    try {
      const data = await api('/api/users/search?q=' + encodeURIComponent(query));
      people = data.users || [];
    } catch (err) {
      toast(err.message);
    } finally {
      finding = false;
    }
  }

  async function requestUser(user) {
    try {
      await friendAct('request', { username: user.username });
      toast('Friend request sent');
    } catch (err) { toast(err.message); }
  }

  function pick(user) {
    pickId = user.id;
  }

  async function callFriend(person) {
    if (!person) return;
    try {
      await openDm(person);
      await startCall(person);
    } catch (err) {
      toast(err.message || 'Could not start the call');
    }
  }

  function lineFor(u) {
    if (playingName(u)) return '';
    if (ui.friendsTab === 'suggested') return 'You share a server';
    if (ui.friendsTab === 'blocked') return 'Blocked';
    return u.customStatus || seenPhrase(u, nowClock.t);
  }
</script>

<div class="pal" class:add-only={adding || !showSide}>
  <header class="pal-top">
    <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
    <div>
      <h1><Users size={22} /> {t('Friends')}</h1>
      <p>Stay connected with your friends on Nebula.</p>
    </div>
    <button type="button" class="hub-create" onclick={showAddFriend}><UserPlus size={16} /> {t('Add friend')}</button>
  </header>
<div class="pal-main">
  {#if adding}
    <div class="add-box pal-add">
      <h2>{t('Add friend')}</h2>
      <p>Add someone with their username or a user id like #1.</p>
      <form class="add-row" onsubmit={(e) => { e.preventDefault(); add(); }}>
        <Search size={16} />
        <input bind:value={name} maxlength="32" placeholder="Username or #id" oninput={findPeople} />
        <button class="btn brand" style="width:auto" type="submit" disabled={!name.trim()}>Send Request</button>
      </form>
      {#if finding}<p class="hint">Searching…</p>{/if}
      {#each people as u (u.id)}
        <button type="button" class="pal-row" onclick={() => requestUser(u)}>
          <i class="pal-dot {presenceDot(u, nowClock.t)}"></i>
          <Avatar user={u} size={44} dot={false} />
          <span class="pal-copy">
            <strong><Name user={u} /></strong>
            <small>@{u.username}</small>
          </span>
          <span class="pal-tools">
            <em>Add friend</em>
          </span>
        </button>
      {/each}
      {#if !finding && name.trim() && !people.length}<p class="hint">No one with that name.</p>{/if}
    </div>
  {:else}
    <label class="hub-search">
      <Search size={16} />
      <input placeholder="Search friends..." bind:value={q} />
    </label>
    <div class="pal-pills">
      <button type="button" class:on={ui.friendsTab === 'all'} onclick={() => showFriends('all')}><Users size={14} /> All</button>
      <button type="button" class:on={ui.friendsTab === 'online'} onclick={() => showFriends('online')}><i class="srv-dot"></i> {t('Online')}</button>
      <button type="button" class:on={ui.friendsTab === 'pending'} onclick={() => showFriends('pending')}>
        <Clock size={14} /> {t('Pending')}
        {#if ui.incoming.length}<em>{ui.incoming.length > 99 ? '99+' : ui.incoming.length}</em>{/if}
      </button>
      <button type="button" class:on={ui.friendsTab === 'blocked'} onclick={() => showFriends('blocked')}><Ban size={14} /> {t('Blocked')}</button>
      <button type="button" class:on={ui.friendsTab === 'suggested'} onclick={() => showFriends('suggested')}>{t('Suggested')}</button>
    </div>
    <div class="friends-body pal-list">
      {#if ui.friendsTab === 'blocked'}
        {#each list as u (u.id)}
          <div class="pal-row" class:on={picked?.id === u.id}>
            <button type="button" class="pal-open" onclick={() => pick(u)}>
              <i class="pal-dot offline"></i>
              <Avatar user={u} size={44} dot={false} />
              <span class="pal-copy">
                <strong><Name user={u} /></strong>
                <small>Blocked</small>
              </span>
            </button>
            <span class="pal-tools">
              <button type="button" class="btn sm" onclick={() => friendAct('unblock', { userId: u.id })}>Unblock</button>
            </span>
          </div>
        {/each}
        {#if !list.length}
          <div class="empty-note">
            <strong>You have not blocked anyone</strong>
            <p>Blocked people cannot message you or send friend requests.</p>
          </div>
        {/if}
      {:else if ui.friendsTab === 'suggested'}
        {#each list as u (u.id)}
          <div class="pal-row" class:on={picked?.id === u.id}>
            <button type="button" class="pal-open" onclick={() => pick(u)}>
              <i class="pal-dot {presenceDot(u, nowClock.t)}"></i>
              <Avatar user={u} size={44} dot={false} />
              <span class="pal-copy">
                <strong><Name user={u} /></strong>
                <small>You share a server</small>
              </span>
            </button>
            <span class="pal-tools">
              <button type="button" class="btn icon" title="Message" onclick={() => openDm(u)}><MessageSquare size={16} /></button>
              <button type="button" class="btn icon" title="Call" onclick={() => callFriend(u)}><Phone size={16} /></button>
              <button type="button" class="btn sm" onclick={() => requestUser(u)}>Add friend</button>
            </span>
          </div>
        {/each}
        {#if !list.length}
          <div class="empty-note">
            <strong>No suggestions yet</strong>
            <p>People you share a server with show up here.</p>
          </div>
        {/if}
      {:else if ui.friendsTab === 'pending'}
        {#each ui.incoming as u (u.id)}
          <div class="pal-row" class:on={picked?.id === u.id}>
            <button type="button" class="pal-open" onclick={() => pick(u)}>
              <i class="pal-dot {presenceDot(u, nowClock.t)}"></i>
              <Avatar user={u} size={44} dot={false} />
              <span class="pal-copy">
                <strong><Name user={u} /></strong>
                <small>Incoming request</small>
              </span>
            </button>
            <span class="pal-tools">
              <button class="btn icon" title="Accept" onclick={() => friendAct('accept', { userId: u.id })}><Check size={16} /></button>
              <button class="btn icon" title="Ignore" onclick={() => friendAct('decline', { userId: u.id })}><X size={16} /></button>
            </span>
          </div>
        {/each}
        {#each ui.outgoing as u (u.id)}
          <div class="pal-row" class:on={picked?.id === u.id}>
            <button type="button" class="pal-open" onclick={() => pick(u)}>
              <i class="pal-dot {presenceDot(u, nowClock.t)}"></i>
              <Avatar user={u} size={44} dot={false} />
              <span class="pal-copy">
                <strong><Name user={u} /></strong>
                <small>Request sent</small>
              </span>
            </button>
            <span class="pal-tools">
              <button class="btn sm" onclick={() => friendAct('cancel', { userId: u.id })}>Cancel</button>
            </span>
          </div>
        {/each}
        {#if !ui.incoming.length && !ui.outgoing.length}
          <div class="empty-note">
            <strong>No pending requests</strong>
            <p>Friend requests you send or get show up here.</p>
            <button class="btn brand empty-act" type="button" onclick={showAddFriend}>Add friend</button>
          </div>
        {/if}
      {:else}
        {#each list as u (u.id)}
          <div class="pal-row" class:on={picked?.id === u.id}>
            <button type="button" class="pal-open" onclick={() => pick(u)}>
              <i class="pal-dot {presenceDot(u, nowClock.t)}"></i>
              <Avatar user={u} size={44} dot={false} />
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
              <button class="btn icon" title="Message" onclick={() => openDm(u)}><MessageSquare size={16} /></button>
              <button class="btn icon" title="Call" onclick={() => callFriend(u)}><Phone size={16} /></button>
              <button class="btn icon" title="More" onclick={(event) => { event.stopPropagation(); moreId = moreId === u.id ? '' : u.id; }}><MoreHorizontal size={16} /></button>
            </span>
            {#if moreId === u.id}
              <div class="friend-menu" onclick={(event) => event.stopPropagation()}>
                <button type="button" onclick={() => { moreId = ''; openPopout(u); }}>Profile</button>
                <button type="button" class="danger" onclick={() => { moreId = ''; friendAct('remove', { userId: u.id }); }}>Remove friend</button>
                <button type="button" class="danger" onclick={() => { moreId = ''; friendAct('block', { userId: u.id }); }}>Block</button>
              </div>
            {/if}
          </div>
        {/each}
        {#if !list.length}
          <div class="empty-note">
            {#if ui.friendsTab === 'online' && ui.friends.length}
              <strong>Nobody's online right now</strong>
              <p>Your friends are taking a break. Say hi and they'll see it later.</p>
            {:else}
              <strong>No friends yet</strong>
              <p>Add a friend, then say hi.</p>
            {/if}
            <button class="btn brand empty-act" type="button" onclick={showAddFriend}>Add friend</button>
          </div>
        {/if}
      {/if}
    </div>
  {/if}
</div>
{#if showSide}
  {@const person = card}
  <aside class="pal-side">
    <div class="pal-card profile-card skin-{skin}" style="--shade-a:{shades[0]};--shade-b:{shades[1]}">
      {#if person.profileEffect}<ProfileEffect kind={person.profileEffect} />{/if}
      <div class="pop-banner" style="background:{person.bannerColor || person.accentColor || 'var(--brand)'}">
        {#if person.bannerUrl}
          <Photo url={person.bannerUrl} fill pan focus={bannerFocus(person)} />
        {/if}
        {#if rel !== 'self'}
          <div class="pop-actions">
            <button class="pop-msg" title="Message" onclick={() => openDm(person)}><MessageSquare size={16} /></button>
            <button class="pop-msg" title="Call" onclick={() => callFriend(person)}><Phone size={16} /></button>
          </div>
        {/if}
      </div>
      <div class="pop-body">
        <div class="profile-hero">
          <div class="profile-face">
            <div class="song-av">
              <div class="pop-av profile-av" style="background:{person.avatarColor || 'var(--brand)'}">
                {#if person.avatarUrl}<Photo url={person.avatarUrl} />{:else}{(person.displayName || person.username || '?').charAt(0).toUpperCase()}{/if}
              </div>
              <SongButton file={person.songFile} start={person.songStart} />
            </div>
            <i class="profile-dot" style="background:{statusColor[person.status] || statusColor.offline}"></i>
            {#if playingName(person)}
              <div class="bio-bubble"><span>Playing {playingName(person)}</span></div>
            {:else if shortBio(person.bio)}
              <div class="bio-bubble"><span>{shortBio(person.bio)}</span></div>
            {/if}
          </div>
          <h3><Name user={person} />{#if person.bot}<span class="bot-tag">BOT</span>{/if}</h3>
          <div class="profile-idline">
            <p class="handle"><span>@{person.username}</span></p>
            <span class="profile-badges">
              {#if visibleBadges(person).includes('early')}<MoonBadge />{/if}
              {#if visibleBadges(person).includes('staff')}<StaffBadge rank={person.staff} />{/if}
              {#if visibleBadges(person).includes('developer')}<DevBadge on={true} />{/if}
            </span>
          </div>
          {#if playingName(person)}
            <p class="profile-status playing"><Gamepad2 size={14} /> Playing {playingName(person)}</p>
          {:else if person.aboutMe}
            <p class="profile-status">{person.aboutMe}</p>
          {/if}
        </div>
        <section class="profile-panel">
          <div class="profile-row"><span><User size={14} /> Display name</span><strong>{person.displayName || person.username}</strong></div>
          <div class="profile-row"><span><AtSign size={14} /> Username</span><strong>@{person.username}</strong></div>
          {#if (person.aliases || []).length}
            <div class="profile-row alias-row"><span><Tags size={14} /> Aliases</span><strong class="alias-names">@{person.aliases.join(', @')}</strong></div>
          {/if}
          {#if String(person.pronouns || '').trim()}
            <div class="profile-row"><span><Smile size={14} /> Pronouns</span><strong>{person.pronouns}</strong></div>
          {/if}
        </section>
        <ProfileFacts birthday={person.birthday} showZodiac={person.showZodiac !== false} location={person.location} languages={person.languages} website={person.website} occupation={person.occupation} relationship={person.relationship} />
        <section class="profile-panel">
          <div class="profile-row"><span><Clock size={14} /> Last seen</span><strong>{profileSeen(person, nowClock.t)}</strong></div>
          <div class="profile-row"><span><Circle size={14} /> Online status</span><strong><i style="background:{statusColor[person.status] || statusColor.offline}"></i>{statusName[person.status] || 'Offline'}</strong></div>
        </section>
        <div class="pop-meta">
          <div><span>Member since</span><strong>{joinedLabel(person.createdAt)}</strong></div>
          <div><span>User id</span><strong>{person.uid != null ? '#' + person.uid : '—'}</strong></div>
        </div>
      </div>
    </div>
  </aside>
{/if}
</div>
