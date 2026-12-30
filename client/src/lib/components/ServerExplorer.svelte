<script>
  import { MoreVertical, Plus, Search, Settings, X } from '@lucide/svelte';
  import Photo from './Photo.svelte';
  import { hasBit, PERM } from '../format.js';
  import { ui, openServer, openServerSettings, markServerRead, toast } from '../state.svelte.js';
  import {
    favoriteServerIds,
    isFavoriteServer,
    memberLine,
    onlineLine,
    orderedServers,
    reorderServers,
    serverFace,
    serverOrderIds,
    toggleFavoriteServer,
  } from '../serverface.js';

  let q = $state('');
  let moreId = $state('');
  let favTick = $state(0);
  let orderTick = $state(0);
  let dragId = $state('');
  let dropId = $state('');
  let menuAt = $state({ x: 0, y: 0 });

  $effect(() => {
    if (!moreId) return;
    const onKey = (event) => { if (event.key === 'Escape') moreId = ''; };
    const away = (event) => {
      const node = event.target;
      if (node instanceof Element && node.closest('.exp-pop, .exp-dots, .exp-card')) return;
      moreId = '';
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', away);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', away);
    };
  });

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
    const rows = (ui.servers || []).filter(matches);
    if (serverOrderIds().length) return orderedServers(rows);
    const favs = favIds;
    return [...rows].sort((a, b) => {
      const pin = (favs.has(String(a.id)) ? 0 : 1) - (favs.has(String(b.id)) ? 0 : 1);
      if (pin) return pin;
      return String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' });
    });
  });

  function canDrag() {
    return !query;
  }

  function dragStart(event, server) {
    if (!canDrag() || event.target?.closest?.('.exp-dots')) {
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

  const moreServer = $derived((ui.servers || []).find((server) => String(server.id) === String(moreId)) || null);

  function createServer() {
    ui.dialog = { kind: 'add-server' };
  }

  function joinServer() {
    ui.dialog = { kind: 'add-server', step: 'join' };
  }

  function canManage(server) {
    return !!(server?.owner || hasBit(server?.permissions, PERM.ADMIN) || hasBit(server?.permissions, PERM.MANAGE_SERVER));
  }

  function openMenu(server, event) {
    event.preventDefault();
    event.stopPropagation();
    menuAt = { x: event.clientX, y: event.clientY };
    moreId = moreId === server.id ? '' : server.id;
  }

  async function runMenu(act) {
    const server = moreServer;
    moreId = '';
    if (!server) return;
    if (act === 'open') return openServer(server.id);
    if (act === 'chat') return openServer(server.id);
    if (act === 'favorite') {
      toggleFavoriteServer(server.id);
      favTick += 1;
      return;
    }
    if (act === 'read') {
      await openServer(server.id, { stayHome: true });
      markServerRead();
      return;
    }
    if (act === 'notify') {
      await openServer(server.id, { stayHome: true });
      ui.dialog = { kind: 'notify' };
      return;
    }
    if (act === 'settings') {
      await openServer(server.id, { stayHome: true });
      openServerSettings('overview');
      return;
    }
    if (act === 'leave') {
      await openServer(server.id, { stayHome: true });
      ui.dialog = { kind: 'leave-server' };
    }
  }

  function pick(server) {
    moreId = '';
    const same = String(ui.serverId) === String(server.id);
    openServer(server.id, same ? {} : { stayHome: true }).catch((err) => toast(err.message || 'Could not open that server'));
  }
</script>

<aside class="side explorer">
  <div class="exp-top">
    <span class="exp-title">Your Servers</span>
    <button type="button" class="exp-plus" title="Create a server" onclick={createServer}><Plus size={16} /></button>
  </div>
  <label class="exp-search">
    <Search size={15} />
    <input placeholder="Search servers..." bind:value={q} />
    {#if q}
      <button type="button" class="exp-clear" title="Clear search" onclick={() => (q = '')}><X size={14} /></button>
    {/if}
  </label>
  <div class="exp-list">
    {#each yours as server (server.id)}
      {@const face = serverFace(server)}
      {@const note = ui.activity.servers[server.id]}
      {@const fav = favIds.has(String(server.id))}
      {@const on = String(ui.serverId) === String(server.id)}
      <div
        class="exp-card"
        class:on
        class:dragging={dragId === String(server.id)}
        class:drop-target={dropId === String(server.id)}
        role="button"
        tabindex="0"
        draggable={canDrag()}
        onclick={() => pick(server)}
        onkeydown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(server); } }}
        oncontextmenu={(event) => openMenu(server, event)}
        ondragstart={(event) => dragStart(event, server)}
        ondragover={(event) => dragOver(event, server)}
        ondrop={(event) => dragDrop(event, server)}
        ondragend={dragEnd}
      >
        <i class="exp-mark" class:on></i>
        <span class="exp-face" style="--srv:{face.color}">
          {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
        </span>
        <span class="exp-copy">
          <strong>{server.name}{#if fav}<em class="exp-star" title="Favorite">★</em>{/if}</strong>
          <small>{onlineLine(server) || '0 Online'} · {memberLine(server) || 'Members'}</small>
        </span>
        {#if note?.mentions}<b class="exp-ping">{note.mentions > 99 ? '99+' : note.mentions}</b>
        {:else if note?.unread}<i class="exp-unread"></i>{/if}
        <button type="button" class="exp-dots" title="Server options" draggable="false" onclick={(event) => openMenu(server, event)}>
          <MoreVertical size={16} />
        </button>
      </div>
    {:else}
      <div class="exp-empty">
        <strong>{query ? 'No servers match that' : 'No servers yet'}</strong>
        <p>{query ? 'Try a different name.' : 'Create one, or join with an invite.'}</p>
      </div>
    {/each}
  </div>
  <button type="button" class="exp-join" onclick={joinServer}><Plus size={16} /> Join a Server</button>
</aside>

{#if moreServer}
  {@const face = serverFace(moreServer)}
  <div class="exp-pop" role="menu" style="left:{Math.min(menuAt.x, window.innerWidth - 240)}px;top:{Math.min(menuAt.y, window.innerHeight - 280)}px">
    <div class="exp-pop-head">
      <span class="exp-face sm" style="--srv:{face.color}">
        {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
      </span>
      <strong>{moreServer.name}</strong>
    </div>
    <button type="button" role="menuitem" onclick={() => runMenu('open')}>Open server</button>
    <button type="button" role="menuitem" onclick={() => runMenu('favorite')}>{isFavoriteServer(moreServer.id) ? 'Remove favorite' : 'Mark as favorite'}</button>
    <button type="button" role="menuitem" onclick={() => runMenu('read')}>Mark as read</button>
    <button type="button" role="menuitem" onclick={() => runMenu('notify')}>Notification settings</button>
    {#if canManage(moreServer)}
      <button type="button" role="menuitem" onclick={() => runMenu('settings')}><Settings size={14} /> Server settings</button>
    {/if}
    {#if !moreServer.official && String(moreServer.id) !== 'nebula-official'}
      <button type="button" class="danger" role="menuitem" onclick={() => runMenu('leave')}>Leave server</button>
    {/if}
  </div>
{/if}
