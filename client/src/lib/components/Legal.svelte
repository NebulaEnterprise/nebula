<script>
  import { legalPages } from '../legal.js';
  import { openLegalLink } from '../site.js';

  let { id = 'terms' } = $props();
  const page = $derived(legalPages[id] || legalPages.terms);
</script>

<article class="legal-doc">
  <nav class="jumps" aria-label="Legal">
    <a href="/terms" class:on={id === 'terms'} onclick={(event) => openLegalLink(event, 'terms')}>Terms</a>
    <a href="/guidelines" class:on={id === 'guidelines'} onclick={(event) => openLegalLink(event, 'guidelines')}>Guidelines</a>
    <a href="/privacy" class:on={id === 'privacy'} onclick={(event) => openLegalLink(event, 'privacy')}>Privacy</a>
  </nav>
  <h1>{page.title}</h1>
  <p class="updated">Last updated {page.updated}</p>
  {#each page.sections as section}
    {#if section.heading}<h2>{section.heading}</h2>{/if}
    {#each section.paragraphs || [] as paragraph}
      <p>{paragraph}</p>
    {/each}
    {#if section.list}
      <ul>
        {#each section.list as item}
          <li>{item}</li>
        {/each}
      </ul>
    {/if}
  {/each}
</article>

<style>
  .legal-doc { color: rgba(236, 230, 255, 0.86); }
  .jumps { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 18px; }
  .jumps a {
    padding: 6px 12px;
    border-radius: 999px;
    color: #e9d5ff;
    text-decoration: none;
    background: rgba(124, 58, 237, 0.18);
    border: 1px solid rgba(196, 160, 255, 0.2);
    font-size: 13px;
    font-weight: 700;
  }
  .jumps a.on { background: #7c3aed; color: white; }
  h1 { margin: 0; font-size: clamp(28px, 4vw, 40px); letter-spacing: -0.04em; }
  .updated { margin: 8px 0 0; color: rgba(236, 230, 255, 0.55); font-size: 13px; }
  h2 { margin: 28px 0 8px; font-size: 18px; letter-spacing: -0.02em; }
  p, li { margin: 0 0 10px; font-size: 14.5px; line-height: 1.6; }
  ul { margin: 0 0 12px; padding-left: 1.2em; }
  :global(.home.light) .legal-doc { color: #2a2140; }
  :global(.home.light) .jumps a { color: #5b21b6; background: rgba(124, 58, 237, 0.1); }
  :global(.home.light) .jumps a.on { color: white; background: #6d28d9; }
  :global(.home.light) .updated { color: #7c6a96; }
</style>
