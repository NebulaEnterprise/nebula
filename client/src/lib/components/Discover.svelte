<script>
  import { ArrowRight, ArrowUp, BadgeCheck, ChevronLeft, Compass, Flame, LayoutGrid, Pin, Search } from '@lucide/svelte';
  import { ui, openServer } from '../state.svelte.js';
  import {
    isPinnedServer,
    memberCountOf,
    memberLine,
    pinnedServerIds,
    serverFace,
    togglePinnedServer,
  } from '../serverface.js';
  import { DISCOVER_PRESETS, DISCOVER_PRESET_IDS, cleanDiscoverTags } from '../format.js';
  import { api, primeMedia } from '../api.js';
  import Photo from './Photo.svelte';

  const SORT_TAGS = [{ id: '', label: 'All' }, ...DISCOVER_PRESETS, { id: 'other', label: 'Other' }];

  let listed = $state([]);
  let ready = $state(false);
  let q = $state('');
  let tag = $state('');
  let grid = $state(false);
  let pinTick = $state(0);
  let scroller = $state(null);
  let showTop = $state(false);

  $effect(() => {
    let stop = false;
    ready = false;
    api('/api/discover').then((data) => {
      if (stop) return;
      listed = (data.servers || []).filter((server) => server && server.discover !== false);
      primeMedia(listed.flatMap((server) => [server.iconUrl, server.bannerUrl]).filter(Boolean));
      ready = true;
    }).catch(() => { if (!stop) ready = true; });
    return () => { stop = true; };
  });

  function blob(server) {
    return ((server.name || '') + ' ' + (server.tagline || '') + ' ' + (server.about || '') + ' ' + (server.topic || '') + ' ' + (Array.isArray(server.tags) ? server.tags.join(' ') : '')).toLowerCase();
  }

  const filtered = $derived.by(() => {
    const query = q.trim().toLowerCase();
    const rows = listed.slice().sort((a, b) => memberCountOf(b) - memberCountOf(a) || String(a.name || '').localeCompare(String(b.name || '')));
    if (!query) return rows;
    return rows.filter((server) => blob(server).includes(query) || (server.name || '').toLowerCase().includes(query));
  });

  function hasSortTag(server, id) {
    const tags = cleanDiscoverTags(server?.tags);
    if (id === 'other') return tags.some((item) => !DISCOVER_PRESET_IDS.has(item));
    return tags.includes(id);
  }

  const shown = $derived(tag ? filtered.filter((server) => hasSortTag(server, tag)) : filtered);
  const tagLabel = $derived(SORT_TAGS.find((row) => row.id === tag)?.label || '');

  const pins = $derived.by(() => {
    pinTick;
    return pinnedServerIds() || [];
  });

  const pinned = $derived.by(() => {
    const byId = new Map(filtered.map((server) => [String(server.id), server]));
    return pins.map((id) => byId.get(id)).filter(Boolean);
  });

  async function joinListed(server) {
    const mine = (ui.servers || []).some((row) => row.id === server.id);
    if (!mine && server.slug) {
      await api('/api/invites/' + encodeURIComponent(server.slug) + '/join', { method: 'POST', body: {} });
    }
    await openServer(server.id);
  }

  function pin(server, event) {
    event.stopPropagation();
    event.preventDefault();
    togglePinnedServer(server.id);
    pinTick += 1;
  }

  function onScroll(event) {
    showTop = event.currentTarget.scrollTop > 180;
  }

  function toTop() {
    scroller?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function mine(server) {
    return (ui.servers || []).some((row) => row.id === server.id);
  }
</script>

<div class="hub discover">
  <div class="hub-main" bind:this={scroller} onscroll={onScroll}>
    <header class="hub-top">
      <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
      <div>
        <h1><Compass size={22} /> Discover</h1>
        <p>Your communities, all in one place.</p>
      </div>
    </header>
    <div class="disc-search">
      <label class="hub-search">
        <Search size={16} />
        <input placeholder="Search servers..." bind:value={q} />
      </label>
      <button type="button" class="disc-grid" class:on={grid} title={grid ? 'List view' : 'Grid view'} onclick={() => (grid = !grid)}>
        <LayoutGrid size={18} />
      </button>
    </div>

    {#if pinned.length}
      <section>
        <div class="hub-label"><Pin size={15} /> Pinned Servers</div>
        <div class="disc-pins">
          {#each pinned as server (server.id)}
            {@const face = serverFace(server)}
            <button type="button" class="disc-pin" onclick={() => joinListed(server)}>
              <span class="disc-pin-art" style="background:{face.color}">
                {#if server.bannerUrl}<Photo url={server.bannerUrl} fill />{/if}
              </span>
              <span class="disc-pin-shade"></span>
              <span class="disc-hover-pin on" onclick={(event) => pin(server, event)}><Pin size={13} /> Unpin</span>
              <span class="disc-pin-meta">
                <span class="hub-mini" style="--srv:{face.color}">
                  {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
                </span>
                <span>
                  <strong>{server.name}{#if server.official} <BadgeCheck size={14} class="official-check" color="#4da3ff" />{/if}</strong>
                  <small><i class="srv-dot"></i> {memberLine(server) || 'A community on Nebula'}</small>
                </span>
              </span>
            </button>
          {/each}
        </div>
      </section>
    {/if}

    <section>
      <div class="hub-label disc-head">
        <Flame size={15} /> All Servers
        <div class="disc-sort">
          {#each SORT_TAGS as row (row.id || 'all')}
            <button type="button" class:on={tag === row.id} onclick={() => (tag = row.id)}>{row.label}</button>
          {/each}
        </div>
      </div>
      {#if !ready}
        <div class="hub-empty">
          <strong>Loading servers…</strong>
          <p>Public servers will show up here.</p>
        </div>
      {:else if shown.length}
        <div class={grid ? 'disc-pins' : 'disc-all'}>
          {#each shown as server (server.id)}
            {@const face = serverFace(server)}
            {@const pinnedOn = isPinnedServer(server.id, pins)}
            {#if grid}
              <button type="button" class="disc-pin" onclick={() => joinListed(server)}>
                <span class="disc-pin-art" style="background:{face.color}">
                  {#if server.bannerUrl}<Photo url={server.bannerUrl} fill />{/if}
                </span>
                <span class="disc-pin-shade"></span>
                <span class="disc-hover-pin" class:on={pinnedOn} onclick={(event) => pin(server, event)}>
                  <Pin size={13} /> {pinnedOn ? 'Unpin' : 'Pin'}
                </span>
                <span class="disc-pin-meta">
                  <span class="hub-mini" style="--srv:{face.color}">
                    {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
                  </span>
                  <span>
                    <strong>{server.name}{#if server.official} <BadgeCheck size={14} class="official-check" color="#4da3ff" />{/if}</strong>
                    <small><i class="srv-dot"></i> {memberLine(server) || 'A community on Nebula'}</small>
                  </span>
                </span>
              </button>
            {:else}
              <button type="button" class="disc-row" onclick={() => joinListed(server)}>
                <span class="disc-thumb" style="background:{face.color}">
                  {#if face.image}<Photo url={face.image} fill />{:else}<b>{face.mark}</b>{/if}
                </span>
                <span class="disc-copy">
                  <strong>{server.name}{#if server.official} <BadgeCheck size={14} class="official-check" color="#4da3ff" />{/if}</strong>
                  <small><i class="srv-dot"></i> {memberLine(server) || (mine(server) ? 'Your server' : 'A community on Nebula')}</small>
                </span>
                <span class="disc-hover-pin" class:on={pinnedOn} onclick={(event) => pin(server, event)}>
                  <Pin size={13} /> {pinnedOn ? 'Unpin' : 'Pin'}
                </span>
                <em class="disc-go" title={mine(server) ? 'Open' : 'Join'}><ArrowRight size={16} /></em>
              </button>
            {/if}
          {/each}
        </div>
      {:else}
        <div class="hub-empty">
          <strong>{q ? 'Nothing matches that search' : tag ? 'No ' + tagLabel + ' servers' : 'No servers to show yet'}</strong>
          <p>{q || tag ? 'Try a different name or tag.' : 'Servers with discovery turned on show up here.'}</p>
        </div>
      {/if}
    </section>
  </div>
  {#if showTop}
    <button type="button" class="hub-top-btn" title="Back to top" onclick={toTop}><ArrowUp size={18} /></button>
  {/if}
</div>
