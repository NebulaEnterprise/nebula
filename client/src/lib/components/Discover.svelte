<script>
  import { ArrowRight, ArrowUp, BadgeCheck, ChevronLeft, ChevronRight, Compass, Cpu, Flame, Gamepad2, GraduationCap, Music, Pin, Search, Sparkles, Star, Users } from '@lucide/svelte';
  import { ui, openServer, toast } from '../state.svelte.js';
  import {
    isPinnedServer,
    memberCountOf,
    pinnedServerIds,
    serverAbout,
    serverFace,
    togglePinnedServer,
    clipBlurb,
  } from '../serverface.js';
  import { DISCOVER_PRESET_IDS, cleanDiscoverTags, discoverTagLabel } from '../format.js';
  import { api, primeMedia } from '../api.js';
  import Photo from './Photo.svelte';

  const CATS = [
    { id: 'gaming', label: 'Gaming', icon: Gamepad2 },
    { id: 'anime', label: 'Anime & Manga', icon: Sparkles },
    { id: 'music', label: 'Music', icon: Music },
    { id: 'social', label: 'Social', icon: Users },
    { id: 'education', label: 'Study & Learning', icon: GraduationCap },
    { id: 'tech', label: 'Technology', icon: Cpu },
  ];

  let listed = $state([]);
  let ready = $state(false);
  let q = $state('');
  let tag = $state('');
  let pinTick = $state(0);
  let scroller = $state(null);
  let showTop = $state(false);
  let popularAll = $state(false);
  let recAll = $state(false);
  let listEl = $state(null);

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

  let filterKey = $state('');
  $effect(() => {
    const next = tag + '\0' + q;
    if (next === filterKey) return;
    filterKey = next;
    popularAll = false;
    recAll = false;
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
  const tagLabel = $derived(CATS.find((row) => row.id === tag)?.label || discoverTagLabel(tag) || '');

  const pins = $derived.by(() => {
    pinTick;
    return pinnedServerIds() || [];
  });

  const official = $derived(
    listed.find((server) => server.official || String(server.id) === 'nebula-official')
    || (ui.servers || []).find((server) => server.official || String(server.id) === 'nebula-official')
    || null
  );

  const trending = $derived.by(() => {
    const counts = new Map();
    for (const server of listed) {
      for (const item of cleanDiscoverTags(server.tags)) {
        counts.set(item, (counts.get(item) || 0) + 1);
      }
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 8).map(([id]) => id);
  });

  const popular = $derived(popularAll ? shown : shown.slice(0, 4));
  const recPool = $derived.by(() => {
    const taken = new Set(popular.map((server) => String(server.id)));
    const rest = shown.filter((server) => !taken.has(String(server.id)));
    const fresh = rest.filter((server) => !(ui.servers || []).some((row) => String(row.id) === String(server.id)));
    return (fresh.length ? fresh : rest);
  });
  const recommended = $derived(recAll ? recPool : recPool.slice(0, 4));

  function compactCount(server) {
    const n = memberCountOf(server);
    if (!Number.isFinite(n) || n < 0) return '';
    if (n < 1000) return String(n);
    const k = n / 1000;
    return (k >= 10 ? k.toFixed(0) : k.toFixed(1).replace(/\.0$/, '')) + 'K';
  }

  function blurb(server) {
    return clipBlurb(serverAbout(server), 72) || 'A community on Nebula.';
  }

  async function joinListed(server) {
    try {
      const mine = (ui.servers || []).some((row) => row.id === server.id);
      if (!mine && server.slug) {
        await api('/api/invites/' + encodeURIComponent(server.slug) + '/join', { method: 'POST', body: {} });
      }
      await openServer(server.id);
    } catch (err) {
      toast(err.message || 'Could not open that server');
    }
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

  function pickTag(id) {
    tag = tag === id ? '' : id;
  }

  function browseServers() {
    listEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function joinOfficial() {
    if (official) {
      await joinListed(official);
      return;
    }
    try {
      await openServer('nebula-official');
    } catch (err) {
      toast(err.message || 'Could not open Nebula');
    }
  }
</script>

<div class="hub discover disc-dash">
  <aside class="disc-nav">
    <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
    <div class="disc-nav-head">
      <h1>Discover</h1>
      <p>Find new communities, explore servers and meet like-minded people.</p>
    </div>
    <label class="pal-search disc-nav-search">
      <Search size={15} />
      <input placeholder="Search servers..." bind:value={q} />
    </label>
    <p class="disc-nav-label"><Star size={12} /> Browse by Category</p>
    <nav class="disc-cats" aria-label="Categories">
      {#each CATS as row (row.id)}
        {@const Icon = row.icon}
        <button type="button" class:on={tag === row.id} onclick={() => pickTag(row.id)}>
          <Icon size={16} />
          <span>{row.label}</span>
          <ChevronRight size={14} />
        </button>
      {/each}
    </nav>
    {#if trending.length}
      <div class="disc-trend">
        <p class="disc-nav-label"><Flame size={12} /> Trending Tags <button type="button" class="disc-see" onclick={() => (tag = '')}>See all</button></p>
        <div class="disc-trend-tags">
          {#each trending as id (id)}
            <button type="button" class:on={tag === id} onclick={() => pickTag(id)}>{discoverTagLabel(id)}</button>
          {/each}
        </div>
      </div>
    {/if}
    <div class="disc-stay">
      <strong>Join the Nebula Community</strong>
      <p>Connect, share and explore together.</p>
      <button type="button" onclick={joinOfficial}>Join Now</button>
    </div>
  </aside>

  <section class="disc-center" bind:this={scroller} onscroll={onScroll}>
    <header class="disc-center-head">
      <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
      <div>
        <h1>Discover</h1>
        <p>Find new communities, explore servers and meet like-minded people.</p>
      </div>
    </header>
    <label class="pal-search disc-center-search">
      <Search size={15} />
      <input placeholder="Search servers..." bind:value={q} />
    </label>
    <nav class="disc-cats disc-cats-mobile" aria-label="Categories">
      {#each CATS as row (row.id)}
        {@const Icon = row.icon}
        <button type="button" class:on={tag === row.id} onclick={() => pickTag(row.id)}>
          <Icon size={14} /> {row.label}
        </button>
      {/each}
    </nav>

    <section class="disc-hero">
      <img src="./night.png" alt="" />
      <div class="disc-hero-copy">
        <h2>Explore Nebula</h2>
        <p>Discover amazing servers, join communities, and find your place in Nebula.</p>
        <button type="button" onclick={browseServers}>Browse Servers <ArrowRight size={16} /></button>
      </div>
    </section>

    <div bind:this={listEl}></div>

    {#if !ready}
      <div class="hub-empty">
        <strong>Loading servers…</strong>
        <p>Public servers will show up here.</p>
      </div>
    {:else if shown.length}
      <section class="disc-block">
        <div class="disc-block-head">
          <h2><Star size={16} /> {tag ? tagLabel : 'Popular Servers'}</h2>
          {#if shown.length > 4}
            <button type="button" class="disc-see" onclick={() => (popularAll = !popularAll)}>{popularAll ? 'Show less' : 'See all'}</button>
          {/if}
        </div>
        <div class="disc-cards">
          {#each popular as server (server.id)}
            {@render card(server)}
          {/each}
        </div>
      </section>
      {#if recommended.length && !tag && !q.trim()}
        <section class="disc-block">
          <div class="disc-block-head">
            <h2><Compass size={16} /> Recommended for You</h2>
            {#if recPool.length > 4}
              <button type="button" class="disc-see" onclick={() => (recAll = !recAll)}>{recAll ? 'Show less' : 'See all'}</button>
            {/if}
          </div>
          <div class="disc-cards">
            {#each recommended as server (server.id)}
              {@render card(server)}
            {/each}
          </div>
        </section>
      {/if}
    {:else}
      <div class="hub-empty">
        <strong>{q ? 'Nothing matches that search' : tag ? 'No ' + tagLabel + ' servers' : 'No servers to show yet'}</strong>
        <p>{q || tag ? 'Try a different name or tag.' : 'Servers with discovery turned on show up here.'}</p>
      </div>
    {/if}
  </section>

  {#if showTop}
    <button type="button" class="hub-top-btn" title="Back to top" onclick={toTop}><ArrowUp size={18} /></button>
  {/if}
</div>

{#snippet card(server)}
  {@const face = serverFace(server)}
  {@const pinnedOn = isPinnedServer(server.id, pins)}
  {@const count = compactCount(server)}
  <article class="disc-card">
    <button type="button" class="disc-card-hit" onclick={() => joinListed(server)}>
      <span class="disc-card-art" style="background:{face.color}">
        {#if server.bannerUrl}<Photo url={server.bannerUrl} fill />
        {:else if face.image}<Photo url={face.image} fill />{/if}
      </span>
      {#if count}
        <span class="disc-card-count"><Users size={12} /> {count}</span>
      {/if}
      <span class="disc-card-body">
        <strong>{server.name}{#if server.official} <BadgeCheck size={14} class="official-check" color="#4da3ff" />{/if}</strong>
        <small>{blurb(server)}</small>
      </span>
    </button>
    <button type="button" class="disc-card-star" class:on={pinnedOn} title={pinnedOn ? 'Unpin' : 'Pin'} onclick={(event) => pin(server, event)}>
      <Pin size={13} />
    </button>
    <button type="button" class="disc-card-join" onclick={() => joinListed(server)}>{mine(server) ? 'Open' : 'Join'} <ArrowRight size={14} /></button>
  </article>
{/snippet}
