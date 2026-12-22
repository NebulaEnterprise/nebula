<script>
  import { ChevronLeft, Compass, Flame, Gamepad2, GraduationCap, LayoutGrid, Music, Plus, Search, Star, Users } from '@lucide/svelte';
  import { ui, openServer } from '../state.svelte.js';
  import { memberLine, serverFace } from '../serverface.js';
  import { DISCOVER_PRESET_IDS, cleanDiscoverTags, discoverTagLabel } from '../format.js';
  import { api, primeMedia } from '../api.js';
  import Photo from './Photo.svelte';

  let listed = $state([]);
  let ready = $state(false);

  $effect(() => {
    let stop = false;
    ready = false;
    api('/api/discover').then((data) => {
      if (stop) return;
      listed = (data.servers || []).filter((server) => server && server.discover !== false);
      primeMedia(listed.map((server) => server.iconUrl).filter(Boolean));
      ready = true;
    }).catch(() => { if (!stop) ready = true; });
    return () => { stop = true; };
  });

  async function joinListed(server) {
    const mine = (ui.servers || []).some((row) => row.id === server.id);
    if (!mine && server.slug) {
      await api('/api/invites/' + encodeURIComponent(server.slug) + '/join', { method: 'POST', body: {} });
    }
    await openServer(server.id);
  }

  let q = $state('');
  let cat = $state('all');
  const cats = [
    ['all', 'All', LayoutGrid],
    ['gaming', 'Gaming', Gamepad2],
    ['anime', 'Anime', Star],
    ['music', 'Music', Music],
    ['tech', 'Tech', Compass],
    ['social', 'Social', Users],
    ['education', 'Education', GraduationCap],
    ['other', 'Other', Plus],
  ];
  function blob(server) {
    return ((server.name || '') + ' ' + (server.tagline || '') + ' ' + (server.about || '') + ' ' + (server.topic || '')).toLowerCase();
  }

  function tagsOf(server) {
    return cleanDiscoverTags(server?.tags);
  }

  function blurb(server) {
    return String(server?.about || server?.tagline || '').replace(/\s+/g, ' ').trim();
  }

  const list = $derived.by(() => {
    const query = q.trim().toLowerCase();
    return listed.filter((server) => {
      const tags = tagsOf(server);
      const text = blob(server) + ' ' + tags.join(' ');
      if (query && !text.includes(query) && !(server.name || '').toLowerCase().includes(query)) return false;
      if (cat === 'all') return true;
      if (cat === 'other') return !tags.some((tag) => DISCOVER_PRESET_IDS.has(tag));
      return tags.includes(cat);
    });
  });

  function add() {
    ui.dialog = { kind: 'add-server' };
  }

  function openFirst() {
    if (list[0]) openServer(list[0].id);
    else add();
  }
</script>

<div class="hub discover">
  <div class="hub-main">
    <header class="hub-top">
      <button type="button" class="phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
      <div>
        <h1><Compass size={22} /> Discover</h1>
        <p>Find communities you already belong to, and start a new one.</p>
      </div>
      <label class="hub-search slim">
        <Search size={16} />
        <input placeholder="Search servers..." bind:value={q} />
      </label>
    </header>
    <button type="button" class="feature" onclick={openFirst}>
      <img src="./cat.jpg" alt="" decoding="async" fetchpriority="high" />
      <span>
        <em><Star size={14} /> Featured</em>
        <strong>Join the Nebula community</strong>
        <small>Open a server you are in, or create one of your own.</small>
        <b>Explore now</b>
      </span>
    </button>
    <div class="cat-row">
      {#each cats as [id, label, Icon]}
        <button type="button" class:on={cat === id} onclick={() => (cat = id)}><Icon size={14} /> {label}</button>
      {/each}
    </div>
    <section>
      <div class="hub-label"><Flame size={15} /> Popular servers <button type="button" class="hub-see" onclick={() => (q = '', cat = 'all')}>See all</button></div>
      {#if !ready}
        <div class="hub-empty">
          <strong>Loading servers…</strong>
          <p>Public servers will show up here.</p>
        </div>
      {:else if list.length}
        <div class="pop-grid">
          {#each list as server (server.id)}
            {@const face = serverFace(server)}
            <article>
              <span class="hub-mini lg" style="--srv:{face.color}">
                {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
              </span>
              <strong>{server.name}</strong>
              {#if blurb(server)}<p class="pop-about">{blurb(server)}</p>{/if}
              {#if tagsOf(server).length}
                <div class="pop-tags">
                  {#each tagsOf(server).slice(0, 4) as tag}
                    <em>{discoverTagLabel(tag)}</em>
                  {/each}
                </div>
              {/if}
              <small>{memberLine(server) || 'A server you are in'}</small>
              <button type="button" onclick={() => joinListed(server)}>{(ui.servers || []).some((row) => row.id === server.id) ? 'Open' : 'Join'}</button>
            </article>
          {/each}
        </div>
      {:else}
        <div class="hub-empty">
          <strong>{q || cat !== 'all' ? 'Nothing in this category' : 'No servers to show yet'}</strong>
          <p>Servers with discovery turned on show up here. You can also create one.</p>
          <button type="button" class="hub-create" onclick={add}>Create a server</button>
        </div>
      {/if}
    </section>
  </div>
  <aside class="hub-aside discover-side">
    <div class="trend">
      <div class="hub-label"><Flame size={15} /> Trending servers</div>
      {#if !ready}
        <p class="hint">Loading servers…</p>
      {:else}
      {#each list.slice(0, 5) as server, i (server.id)}
        {@const face = serverFace(server)}
        <button type="button" onclick={() => joinListed(server)}>
          <span class="hub-mini" style="--srv:{face.color}">
            {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
          </span>
          <span>
            <strong>{server.name}</strong>
            <small>{memberLine(server) || 'Your server'}</small>
          </span>
          <em>{i + 1}</em>
        </button>
      {:else}
        <p class="hint">Join a server and it will be listed here.</p>
      {/each}
      {/if}
    </div>
    <div class="make">
      <img src="./planet.jpg" alt="" decoding="async" />
      <strong><Star size={14} /> Create your own server</strong>
      <p>Build a community, chat, and grow together.</p>
      <button type="button" class="hub-create" onclick={add}><Plus size={16} /> Create server</button>
    </div>
  </aside>
</div>
