<script>
  import MoonBadge from './MoonBadge.svelte';
  import StaffBadge from './StaffBadge.svelte';
  import DevBadge from './DevBadge.svelte';
  import { GUIDE_NAV, guideHref, guidePage, guideSection } from '../guide.js';
  import { plainClick } from '../site.js';

  let { id = 'home', onopen } = $props();
  const page = $derived(guidePage(id));
  let openGroups = $state({});

  $effect(() => {
    const current = id;
    const group = GUIDE_NAV.find((row) => row.id === current || (row.items || []).some((item) => item.id === current));
    if (group) openGroups[group.id] = true;
  });

  function open(event, next) {
    if (!plainClick(event)) return;
    onopen?.(event, next);
  }

  function toggle(groupId) {
    openGroups[groupId] = !openGroups[groupId];
  }
</script>

<div class="guide">
  <aside class="guide-nav" aria-label="Docs">
    <a href="/docs" class:on={page.id === 'home'} onclick={(event) => open(event, 'home')}>Using Nebula</a>
    {#each GUIDE_NAV as group}
      <div class="group">
        <div class="group-head">
          <a href={guideHref(group.id)} class:on={page.id === group.id} onclick={(event) => open(event, group.id)}>{group.label}</a>
          {#if group.items.length}
            <button type="button" aria-expanded={!!openGroups[group.id]} aria-label={openGroups[group.id] ? 'Collapse ' + group.label : 'Expand ' + group.label} onclick={() => toggle(group.id)}></button>
          {/if}
        </div>
        {#if group.items.length && openGroups[group.id]}
          {#each group.items as item}
            <a class="child" href={guideHref(item.id)} class:on={page.id === item.id} onclick={(event) => open(event, item.id)}>{item.label}</a>
          {/each}
        {/if}
      </div>
    {/each}
  </aside>
  <article>
    <p class="crumb">{guideSection(page.id)}</p>
    <h1>{page.title}</h1>
    <p class="lede">{page.lede}</p>
    {#each page.blocks as block}
      {#if block.type === 'h2'}
        <h2>{block.text}</h2>
      {:else if block.type === 'p'}
        <p>{block.text}</p>
      {:else if block.type === 'links'}
        <p class="jumps">
          {#each block.items as item}
            <a href={item.id === 'home' ? '/docs' : '/docs/' + item.id} onclick={(event) => open(event, item.id)}>{item.label}</a>
          {/each}
        </p>
      {:else if block.type === 'list'}
        <ul>
          {#each block.items as item}
            <li>
              <strong>{item.lead}</strong>
              {item.text}
              {#if item.id}
                <a href={'/docs/' + item.id} onclick={(event) => open(event, item.id)}>{item.lead.replace(/\.$/, '')}</a>
              {/if}
            </li>
          {/each}
        </ul>
      {:else if block.type === 'badges'}
        <div class="badge-row">
          <figure>
            <StaffBadge rank="staff" />
            <figcaption>Nebula Staff</figcaption>
          </figure>
          <figure>
            <MoonBadge />
            <figcaption>Early Supporter</figcaption>
          </figure>
          <figure>
            <DevBadge on={true} />
            <figcaption>Developer</figcaption>
          </figure>
        </div>
      {/if}
    {/each}
  </article>
</div>

<style>
  .guide {
    display: grid;
    grid-template-columns: 250px minmax(0, 1fr);
    gap: 28px;
    color: rgba(236, 230, 255, 0.88);
  }
  .guide-nav {
    display: flex;
    flex-direction: column;
    gap: 2px;
    position: sticky;
    top: 12px;
    align-self: start;
    max-height: calc(100vh - 140px);
    overflow: auto;
    padding-right: 4px;
  }
  .guide-nav p {
    margin: 16px 0 6px;
    color: rgba(236, 230, 255, 0.48);
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .guide-nav p:first-child { margin-top: 0; }
  .guide-nav a, .jumps a {
    padding: 7px 10px;
    border-radius: 10px;
    color: rgba(236, 230, 255, 0.78);
    text-decoration: none;
    font-size: 14px;
    font-weight: 650;
  }
  .group { display: flex; flex-direction: column; }
  .group-head { display: flex; align-items: center; gap: 4px; }
  .group-head a { flex: 1; }
  .group-head button {
    width: 28px;
    height: 28px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: rgba(236, 230, 255, 0.7);
    cursor: pointer;
  }
  .group-head button::before {
    content: '';
    display: block;
    width: 7px;
    height: 7px;
    margin: 0 auto;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: rotate(-45deg);
  }
  .group-head button[aria-expanded='true']::before { transform: rotate(45deg) translate(-1px, -1px); }
  .guide-nav a.child { padding-left: 22px; font-weight: 550; color: rgba(236, 230, 255, 0.66); }
  .guide-nav a.on, .guide-nav a:hover { background: rgba(124, 58, 237, 0.28); color: white; }
  .crumb {
    margin: 0 0 8px;
    color: #c4b5fd;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  h1 { margin: 0; font-size: clamp(32px, 4vw, 44px); letter-spacing: -0.04em; }
  .lede { margin: 10px 0 0; max-width: 62ch; color: rgba(236, 230, 255, 0.72); font-size: 16px; line-height: 1.55; }
  h2 { margin: 28px 0 8px; font-size: 18px; letter-spacing: -0.02em; }
  article p, li { font-size: 14.5px; line-height: 1.6; }
  article p { margin: 0 0 10px; }
  ul { margin: 0 0 12px; padding-left: 1.15em; }
  li { margin: 0 0 8px; }
  li a, .jumps a { color: #d8b4fe; }
  .jumps { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; }
  .jumps a {
    background: rgba(124, 58, 237, 0.2);
    border: 1px solid rgba(196, 160, 255, 0.22);
  }
  .badge-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin: 18px 0 6px;
  }
  figure {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 180px;
    margin: 0;
    padding: 12px 14px;
    border-radius: 16px;
    background: rgba(124, 58, 237, 0.14);
    border: 1px solid rgba(196, 160, 255, 0.18);
  }
  figcaption { font-size: 14px; font-weight: 700; }
  figure :global(.staff-badge),
  figure :global(.moon-badge),
  figure :global(.dev-badge),
  figure :global(.staff-badge img),
  figure :global(.moon-badge img),
  figure :global(.dev-badge img) {
    width: 36px;
    height: 36px;
  }
  :global(.home.light) .guide { color: #2a2140; }
  :global(.home.light) .lede { color: #7c6a96; }
  :global(.home.light) .guide-nav a, :global(.home.light) .guide-nav a.child { color: #4c3d66; }
  :global(.home.light) .group-head button { color: #6d5b86; }
  :global(.home.light) .guide-nav a.on, :global(.home.light) .guide-nav a:hover { background: #1b1230; color: white; }
  :global(.home.light) .crumb, :global(.home.light) li a, :global(.home.light) .jumps a { color: #6d28d9; }
  :global(.home.light) figure { background: rgba(124, 58, 237, 0.08); }
  @media (max-width: 800px) {
    .guide { grid-template-columns: 1fr; gap: 16px; }
    .guide-nav { position: static; max-height: none; }
  }
</style>
