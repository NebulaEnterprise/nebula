<script>
  import { ChevronLeft, ChevronRight, Info, Lock, MessageSquare, MoreHorizontal, Star, Users } from '@lucide/svelte';
  import Photo from './Photo.svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import { hasBit, PERM } from '../format.js';
  import { ui, openServer, openServerSettings, openPopout, showDiscover, showVault, hasPerm, toast } from '../state.svelte.js';
  import {
    isFavoriteServer,
    memberCountOf,
    onlineCountOf,
    serverAbout,
    serverFace,
    toggleFavoriteServer,
  } from '../serverface.js';

  let moreOpen = $state(false);
  let aboutOpen = $state(false);
  let favTick = $state(0);

  $effect(() => {
    ui.serverId;
    aboutOpen = false;
    moreOpen = false;
  });

  $effect(() => {
    if (!moreOpen) return;
    const onKey = (event) => { if (event.key === 'Escape') moreOpen = false; };
    const away = (event) => {
      const node = event.target;
      if (node instanceof Element && node.closest('.home-more, .home-dots')) return;
      moreOpen = false;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', away);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', away);
    };
  });

  const server = $derived.by(() => {
    favTick;
    return ui.serverMeta || (ui.servers || []).find((row) => String(row.id) === String(ui.serverId)) || null;
  });
  const face = $derived(serverFace(server || {}));
  const fav = $derived.by(() => {
    favTick;
    return isFavoriteServer(ui.serverId);
  });
  const about = $derived(serverAbout(server) || ui.about || '');
  const aboutShort = $derived(about.length > 160 && !aboutOpen ? about.slice(0, 150).replace(/\s+\S*$/, '') + '…' : about);
  const canInvite = $derived(hasPerm(PERM.INVITE) || hasPerm(PERM.ADMIN) || !!server?.owner);
  const canManage = $derived(!!(server?.owner || hasBit(server?.permissions, PERM.ADMIN) || hasBit(server?.permissions, PERM.MANAGE_SERVER) || hasPerm(PERM.MANAGE_SERVER)));
  const onlineN = $derived(onlineCountOf(server) < 0 ? (ui.members || []).filter((m) => m && m.status && m.status !== 'offline').length : onlineCountOf(server));
  const memberN = $derived(memberCountOf(server) < 0 ? (ui.members || []).length : memberCountOf(server));

  const activity = $derived.by(() => {
    const rows = [];
    const seen = new Set();
    for (const row of ui.mentions || []) {
      if (row.serverId && String(row.serverId) !== String(ui.serverId)) continue;
      const key = String(row.id || row.messageId || rows.length);
      if (seen.has(key)) continue;
      seen.add(key);
      const who = row.author || row.user || null;
      const text = String(row.content || row.preview || '').trim();
      rows.push({
        id: key,
        who,
        name: who?.displayName || who?.username || row.serverName || 'Someone',
        line: !text || text.startsWith('NEB2.') ? 'New activity' : text,
        at: row.createdAt || row.at || '',
      });
      if (rows.length >= 4) break;
    }
    if (!rows.length) {
      for (const [id, note] of Object.entries(ui.activity.channels || {})) {
        if (String(note.serverId || '') !== String(ui.serverId || '')) continue;
        if (!(note.unread || note.mentions)) continue;
        rows.push({
          id: 'u-' + id,
          who: null,
          name: (ui.channels || []).find((ch) => String(ch.id) === String(id))?.name || 'Channel',
          line: note.mentions ? 'Mentioned you' : 'New messages',
          at: '',
        });
        if (rows.length >= 4) break;
      }
    }
    return rows;
  });

  function when(iso) {
    const n = typeof iso === 'number' ? iso : Date.parse(iso || '');
    if (!n) return '';
    const d = new Date(n);
    const now = new Date();
    const same = d.toDateString() === now.toDateString();
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (same) return 'Today at ' + time;
    if (d.toDateString() === yest.toDateString()) return 'Yesterday at ' + time;
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' at ' + time;
  }

  function startChat() {
    openServer(ui.serverId).catch((err) => toast(err.message || 'Could not open chat'));
  }

  function exploreMembers() {
    ui.phone = 'people';
    ui.showMembers = true;
    const node = document.querySelector('.members.home-members .mem-search input');
    if (node) node.focus();
  }

  function features() {
    if (canManage) {
      openServerSettings('overview');
      return;
    }
    showDiscover();
  }

  function invite() {
    if (!canInvite) {
      toast('You cannot invite people here');
      return;
    }
    ui.dialog = { kind: 'invite' };
  }

  function star() {
    toggleFavoriteServer(ui.serverId);
    favTick += 1;
  }

  function runMore(act) {
    moreOpen = false;
    if (act === 'chat') return startChat();
    if (act === 'favorite') return star();
    if (act === 'settings') return openServerSettings('overview');
    if (act === 'leave') ui.dialog = { kind: 'leave-server' };
  }

  function seeAll() {
    ui.inboxOpen = true;
  }
</script>

<div class="home-dash">
  {#if server}
    {#key ui.serverId}
      <div class="home-dash-in">
        {#if about}
          <aside class="home-chip">
            <Star size={14} />
            <span>{about.slice(0, 72)}</span>
          </aside>
        {/if}
        <button type="button" class="phone-back home-phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
        <section class="home-id">
          <span class="home-icon" style="--srv:{face.color}">
            {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
          </span>
          <div class="home-id-copy">
            <h1>
              {server.name}
              <button type="button" class="home-star" class:on={fav} title={fav ? 'Unfavorite' : 'Favorite'} onclick={star}><Star size={18} /></button>
            </h1>
            {#if about}<p>{about.slice(0, 120)}</p>{/if}
            <div class="home-counts">
              <span><i class="srv-dot"></i> {onlineN < 0 ? 0 : onlineN} Online</span>
              <span>{memberN < 0 ? 0 : memberN} {memberN === 1 ? 'Member' : 'Members'}</span>
            </div>
            <div class="home-id-acts">
              {#if canInvite}
                <button type="button" class="home-invite" onclick={invite}>Invite</button>
              {/if}
              <button type="button" class="home-dots" title="Server options" onclick={() => (moreOpen = !moreOpen)}><MoreHorizontal size={18} /></button>
            </div>
            {#if moreOpen}
              <div class="home-more" role="menu">
                <button type="button" onclick={() => runMore('chat')}>Start a conversation</button>
                <button type="button" onclick={() => runMore('favorite')}>{fav ? 'Remove favorite' : 'Mark as favorite'}</button>
                {#if canManage}<button type="button" onclick={() => runMore('settings')}>Server settings</button>{/if}
                {#if !server.official && String(server.id) !== 'nebula-official'}
                  <button type="button" class="danger" onclick={() => runMore('leave')}>Leave server</button>
                {/if}
              </div>
            {/if}
          </div>
        </section>

        <div class="home-actions">
          <button type="button" class="home-action" onclick={startChat}>
            <MessageSquare size={22} />
            <strong>Start a conversation</strong>
            <em><ChevronRight size={16} /></em>
          </button>
          <button type="button" class="home-action" onclick={exploreMembers}>
            <Users size={22} />
            <strong>Explore members</strong>
            <em><ChevronRight size={16} /></em>
          </button>
          <button type="button" class="home-action" onclick={features}>
            <Star size={22} />
            <strong>Check out our features</strong>
            <em><ChevronRight size={16} /></em>
          </button>
          <button type="button" class="home-action" onclick={showVault}>
            <Lock size={22} />
            <strong>Open Nebula Vault</strong>
            <em><ChevronRight size={16} /></em>
          </button>
        </div>

        <div class="home-lower">
          <article class="home-about">
            <span class="home-about-art" style="--srv:{face.color}">
              {#if ui.bannerUrl}<Photo url={ui.bannerUrl} fill />
              {:else if face.image}<Photo url={face.image} fill />
              {:else}{face.mark}{/if}
            </span>
            <div class="home-about-copy">
              <h2><Info size={16} /> About This Server</h2>
              <p>{aboutShort || 'A community on Nebula. Meet people, share what you love, and hang out.'}</p>
              {#if about.length > 160}
                <button type="button" class="home-more-link" onclick={() => (aboutOpen = !aboutOpen)}>{aboutOpen ? 'Show less' : 'Read more'} →</button>
              {/if}
              {#if (ui.links || []).length}
                <div class="home-links">
                  {#each ui.links as link}
                    <a href={link.url} target="_blank" rel="noreferrer">{link.label || link.url}</a>
                  {/each}
                </div>
              {/if}
            </div>
          </article>

          <section class="home-activity">
            <header>
              <h2><Star size={15} /> Recent Activity</h2>
              <button type="button" onclick={seeAll}>See all</button>
            </header>
            {#if activity.length}
              {#each activity as row (row.id)}
                <button type="button" class="home-act" onclick={() => row.who ? openPopout(row.who, 0, 0) : startChat()}>
                  {#if row.who}
                    <Avatar user={row.who} size={36} />
                  {:else}
                    <span class="home-act-face" style="--srv:{face.color}">{(row.name || '?').slice(0, 1)}</span>
                  {/if}
                  <span>
                    <strong>{#if row.who}<Name user={row.who} />{:else}{row.name}{/if}{#if fav && !row.who}<em class="exp-star">★</em>{/if}</strong>
                    {#if row.at}<em>{when(row.at)}</em>{/if}
                    <small>{row.line}</small>
                  </span>
                </button>
              {/each}
            {:else}
              <p class="home-act-empty">Mentions and new messages in this server show up here.</p>
            {/if}
          </section>
        </div>
      </div>
    {/key}
  {:else}
    <div class="home-empty">
      <strong>Pick a server</strong>
      <p>Choose one from Your Servers, or join a new community.</p>
    </div>
  {/if}
</div>
