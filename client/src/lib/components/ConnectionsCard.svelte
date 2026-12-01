<script>
  import { Link } from '@lucide/svelte';
  import ConnectionIcon from './ConnectionIcon.svelte';
  import { socialName } from '../connections.js';

  let { connections = [], mine = false, stacked = false, onmanage = null } = $props();
  let open = $state(false);
  const rows = $derived(Array.isArray(connections) ? connections : []);
  const shown = $derived(open || rows.length <= 3 ? rows : rows.slice(0, 3));
</script>

{#if rows.length || mine}
  <aside class="pop-links" class:stack={stacked} onclick={(event) => event.stopPropagation()}>
    <header>
      <strong><Link size={16} /> Connections</strong>
      {#if rows.length > 3}
        <button type="button" onclick={() => (open = !open)}>{open ? 'Show less' : 'View all'}</button>
      {/if}
    </header>
    {#if rows.length}
      <ul>
        {#each shown as row (row.service)}
          <li>
            <ConnectionIcon id={row.service} />
            <div>
              <strong>{socialName(row.service)}</strong>
              <span>{row.name}</span>
            </div>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="pop-links-empty">Connect a social and its display name shows here.</p>
    {/if}
    {#if mine && onmanage}
      <button type="button" class="btn brand" onclick={onmanage}>Manage</button>
    {/if}
  </aside>
{/if}
