<script>
  import { Activity, ChevronLeft, Clock, Crown, LayoutList, LogOut, MoreVertical, Plus, Search, Settings, Star } from '@lucide/svelte';
  import { hasBit, PERM } from '../format.js';
  import { ui, openServer, openServerSettings, showDiscover } from '../state.svelte.js';
  import {
    favoriteServerIds,
    isFavoriteServer,
    memberLine,
    onlineCountOf,
    onlineLine,
    orderedServers,
    recentServerIds,
    reorderServers,
    serverBlurb,
    serverFace,
    serverOrderIds,
    toggleFavoriteServer,
  } from '../serverface.js';
  import Photo from './Photo.svelte';

  let q = $state('');
  let filter = $state('all');
  let moreId = $state('');
  let favTick = $state(0);
  let orderTick = $state(0);
  let dragId = $state('');
  let dropId = $state('');

  $effect(() => {
    if (!moreId) return;
    const onKey = (event) => { if (event.key === 'Escape') moreId = ''; };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const moreServer = $derived((ui.servers || []).find((server) => String(server.id) === String(moreId)) || null);
  const favIds = $derived.by(() => {
    favTick;
    return new Set(favoriteServerIds().map(String));
  });

  const query = $derived(q.trim().toLowerCase());

  function matches(server) {
    if (!query) return true;
    const text = ((server.name || '') + ' ' + (server.about || '') + ' ' + (server.tagline || '')).toLowerCase();
    return text.includes(query);
  }

  const yours = $derived.by(() => {
    favTick;
    orderTick;
    let rows = (ui.servers || []).filter(matches);
    if (filter === 'favorites') {
      const favs = new Set(favoriteServerIds());
      rows = rows.filter((server) => favs.has(String(server.id)));
    } else if (filter === 'online') {
      rows = rows.filter((server) => onlineCountOf(server) > 0);
    } else if (filter === 'active') {
      rows = rows.slice().sort((a, b) => {
        const noteA = ui.activity.servers[a.id];
        const noteB = ui.activity.servers[b.id];
        const score = (note) => (Number(note?.mentions) || 0) * 10 + (Number(note?.unread) || 0);
        return score(noteB) - score(noteA) || onlineCountOf(b) - onlineCountOf(a);
      });
      return rows;
    }
    if (serverOrderIds().length) return orderedServers(rows);
    return rows;
  });

  function canDrag() {
    return !query && filter !== 'active';
  }

  function dragStart(event, server) {
    if (!canDrag() || event.target?.closest?.('.srv-dots')) {
      event.preventDefault();
      return;
    }
    dragId = String(server.id);
    dropId = '';
    try { event.dataTransfer.setData('text/plain', String(server.id)); event.dataTransfer.effectAllowed = 'move'; } catch (_) {}
  }

  function dragOver(event, server) {
    if (!dragId || dragId === String(server.id)) return;
    event.preventDefault();
    dropId = String(server.id);
  }

  function dragDrop(event, server) {
    event.preventDefault();
    event.stopPropagation();
    if (!dragId || dragId === String(server.id)) return;
    reorderServers(dragId, server.id, yours, ui.servers || []);
    orderTick += 1;
    dragId = '';
    dropId = '';
  }

  function dragEnd() {
    dragId = '';
    dropId = '';
  }

  const recent = $derived.by(() => {
    const byId = new Map((ui.servers || []).map((server) => [String(server.id), server]));
    return recentServerIds().map((id) => byId.get(id)).filter(Boolean).slice(0, 6);
  });

  const activity = $derived.by(() => {
    const rows = [];
    const seen = new Set();
    for (const row of ui.mentions || []) {
      const id = String(row.serverId || row.serverName || row.id);
      if (seen.has(id)) continue;
      seen.add(id);
      rows.push({
        id: 'm-' + (row.id || id),
        serverId: row.serverId,
        name: row.serverName || 'Server',
        iconUrl: (ui.servers || []).find((server) => String(server.id) === String(row.serverId))?.iconUrl || '',
        color: (ui.servers || []).find((server) => String(server.id) === String(row.serverId))?.color || '#7c6af7',
        line: mentionLine(row),
      });
      if (rows.length >= 3) break;
    }
    if (rows.length < 3) {
      for (const [id, note] of Object.entries(ui.activity.channels || {})) {
        const key = String(note.serverId || id);
        if (seen.has(key) || !(note.unread || note.mentions)) continue;
        seen.add(key);
        const server = (ui.servers || []).find((item) => item.id === note.serverId);
        rows.push({
          id: 'u-' + id,
          serverId: note.serverId,
          name: server?.name || 'Server',
          iconUrl: server?.iconUrl || '',
          color: server?.color || '#7c6af7',
          line: note.mentions ? 'Mentioned you' : 'New messages',
        });
        if (rows.length >= 3) break;
      }
    }
    if (rows.length < 3) {
      for (const server of recent) {
        if (seen.has(String(server.id))) continue;
        seen.add(String(server.id));
        rows.push({
          id: 'r-' + server.id,
          serverId: server.id,
          name: server.name,
          iconUrl: server.iconUrl || '',
          color: server.color || '#7c6af7',
          line: 'Recently visited',
        });
        if (rows.length >= 3) break;
      }
    }
    return rows;
  });

  function mentionLine(row) {
    const value = String(row?.content || '').trim();
    const who = row?.author?.displayName || row?.author?.username || 'someone';
    if (!value || value.startsWith('NEB2.')) return who + ': mentioned you';
    return who + ': ' + value.slice(0, 48);
  }

  function add() {
    ui.dialog = { kind: 'add-server' };
  }

  function canManage(server) {
    return !!(server?.owner || hasBit(server?.permissions, PERM.ADMIN) || hasBit(server?.permissions, PERM.MANAGE_SERVER));
  }

  async function openMenu(server, act) {
    moreId = '';
    if (act === 'open') return openServer(server.id);
    if (act === 'favorite') {
      toggleFavoriteServer(server.id);
      favTick += 1;
      return;
    }
    if (act === 'settings') {
      await openServer(server.id);
      openServerSettings('overview');
      return;
    }
    if (act === 'leave') {
      await openServer(server.id);
      ui.dialog = { kind: 'leave-server' };
    }
  }

  function premium() {
    ui.userPage = 'theme';
    ui.userSettings = true;
  }
</script>

<div class="hub servers">
  <div class="hub-main">
    <header class="hub-top">
      <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
      <div>
        <h1><LayoutList size={22} /> Servers</h1>
        <p>Manage your servers, check unread messages and more.</p>
      </div>
      <button type="button" class="hub-create" onclick={add}><Plus size={16} /> Create a Server</button>
    </header>
    <div class="srv-toolbar">
      <label class="hub-search">
        <Search size={16} />
        <input placeholder="Search servers..." bind:value={q} />
      </label>
      <div class="srv-filters">
        <button type="button" class:on={filter === 'all'} onclick={() => (filter = 'all')}><Plus size={14} /> All</button>
        <button type="button" class:on={filter === 'favorites'} onclick={() => (filter = 'favorites')}><Star size={14} class="gold-star" color="#f5c542" fill="#f5c542" /> Favorites</button>
        <button type="button" class:on={filter === 'online'} onclick={() => (filter = 'online')}><i class="srv-dot"></i> Online</button>
        <button type="button" class:on={filter === 'active'} onclick={() => (filter = 'active')}><Activity size={14} /> Most Active</button>
      </div>
    </div>
    <div class="hub-label"><Star size={15} /> Your Servers</div>
    <div class="srv-body">
    <section>
      {#if yours.length}
        <div class="srv-list">
          {#each yours as server (server.id)}
            {@const face = serverFace(server)}
            {@const note = ui.activity.servers[server.id]}
            {@const fav = favIds.has(String(server.id))}
            <div
              class="srv-row"
              class:on={ui.serverId === server.id}
              class:dragging={dragId === String(server.id)}
              class:drop-target={dropId === String(server.id)}
              draggable={canDrag()}
              ondragstart={(event) => dragStart(event, server)}
              ondragover={(event) => dragOver(event, server)}
              ondrop={(event) => dragDrop(event, server)}
              ondragend={dragEnd}
            >
              <button type="button" class="srv-open" onclick={() => openServer(server.id)}>
                <span class="hub-mini lg" style="--srv:{face.color}">
                  {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
                </span>
                <span class="srv-copy">
                  <span class="srv-name">
                    <strong>{server.name}</strong>
                    {#if fav}<span class="fav-mark" title="Favorite">★</span>{/if}
                  </span>
                  <small>{serverBlurb(server) || (server.official ? 'Official Nebula Server' : 'A community on Nebula.')}</small>
                </span>
              </button>
              <span class="srv-stats">
                <em><i class="srv-dot"></i> {onlineLine(server)}</em>
                <em>{memberLine(server) || 'Your server'}</em>
                {#if note?.mentions}<b>{note.mentions > 99 ? '99+' : note.mentions}</b>{/if}
              </span>
              <button type="button" class="srv-dots" title="Server options" onclick={() => (moreId = server.id)}>
                <MoreVertical size={16} />
              </button>
            </div>
          {/each}
        </div>
      {:else}
        <div class="hub-empty">
          <strong>{query || filter !== 'all' ? 'No servers match that' : 'You have not joined a server yet'}</strong>
          <p>{query || filter !== 'all' ? 'Try a different name or filter.' : 'Create one, or join with an invite.'}</p>
          {#if !query && filter === 'all'}
            <button type="button" class="hub-create" onclick={add}>Create a server</button>
          {/if}
        </div>
      {/if}
    </section>
    <aside class="hub-aside srv-side">
    <div class="srv-activity">
      <div class="hub-label"><Clock size={15} /> Recent Activity</div>
      {#if activity.length}
        {#each activity as row (row.id)}
          {@const face = serverFace({ iconUrl: row.iconUrl, color: row.color, name: row.name })}
          <button type="button" class="srv-act" onclick={() => row.serverId ? openServer(row.serverId) : showDiscover()}>
            <span class="hub-mini" style="--srv:{face.color}">
              {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
            </span>
            <span>
              <span class="srv-name">
                <strong>{row.name}</strong>
                {#if row.serverId && favIds.has(String(row.serverId))}<span class="fav-mark" title="Favorite">★</span>{/if}
              </span>
              <small>{row.line}</small>
            </span>
          </button>
        {/each}
      {:else}
        <p class="hint">Mentions, unreads, and servers you just opened show up here.</p>
      {/if}
    </div>
    <button type="button" class="srv-premium" onclick={premium}>
      <span class="srv-premium-copy">
        <em><Crown size={14} /> </em>
        <strong>Get Nebula Premium</strong>
        <small>Unlock more features, custom profile items and more!</small>
        <b>Upgrade →</b>
      </span>
      <img src="./premium.jpg" alt="" decoding="async" />
    </button>
    </aside>
    </div>
  </div>
  {#if moreServer}
    {@const face = serverFace(moreServer)}
    <div class="srv-pop-back" role="presentation" onclick={() => (moreId = '')}>
      <div class="srv-pop" role="dialog" aria-label="Server options" onclick={(event) => event.stopPropagation()}>
        <div class="srv-pop-head">
          <span class="hub-mini" style="--srv:{face.color}">
            {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
          </span>
          <strong class="srv-name">
            <span>{moreServer.name}</span>
            {#if favIds.has(String(moreServer.id))}<span class="fav-mark" title="Favorite">★</span>{/if}
          </strong>
        </div>
        <button type="button" onclick={() => openMenu(moreServer, 'open')}>Open</button>
        <button type="button" onclick={() => openMenu(moreServer, 'favorite')}>{isFavoriteServer(moreServer.id) ? 'Remove favorite' : 'Favorite'}</button>
        {#if canManage(moreServer)}
          <button type="button" onclick={() => openMenu(moreServer, 'settings')}><Settings size={14} /> Server settings</button>
        {/if}
        {#if !moreServer.official && String(moreServer.id) !== 'nebula-official'}
          <button type="button" class="danger" onclick={() => openMenu(moreServer, 'leave')}><LogOut size={14} /> Leave server</button>
        {/if}
        <button type="button" class="srv-pop-close" onclick={() => (moreId = '')}>Close</button>
      </div>
    </div>
  {/if}
</div>
