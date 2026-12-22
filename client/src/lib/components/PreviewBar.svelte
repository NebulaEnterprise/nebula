<script>
  import { Eye, Search, X } from '@lucide/svelte';
  import { ui, stopPreview, togglePreviewRole, previewNames, openServerSettings } from '../state.svelte.js';

  const roles = $derived((ui.roles || [])
    .filter((role) => role && role.id && role.id !== 'here')
    .sort((a, b) => {
      if (a.id === 'everyone') return 1;
      if (b.id === 'everyone') return -1;
      return (b.position || 0) - (a.position || 0);
    }));
  const selected = $derived(new Set(ui.previewAs?.roleIds || ['everyone']));
  const extras = $derived([...selected].filter((id) => id !== 'everyone'));
  const names = $derived(previewNames());
  let query = $state('');
  const shown = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter((role) => String(role.name || '').toLowerCase().includes(q) || role.id === 'everyone');
  });
</script>

<div class="preview-bar">
  <Eye size={16} />
  <strong>Preview Server As</strong>
  <span class="preview-who">{names.join(', ')}</span>
  <button type="button" class="btn sm" class:on={!!ui.previewAs?.picker} onclick={() => (ui.previewAs = { ...ui.previewAs, picker: !ui.previewAs.picker })}>
    Select roles{extras.length ? ' · ' + extras.length : ''}
  </button>
  <button type="button" class="btn sm" onclick={() => openServerSettings('roles')}>Roles</button>
  <button type="button" class="btn sm brand" onclick={stopPreview}>Disable</button>
  {#if ui.previewAs?.picker}
    <div class="preview-pick" role="dialog" aria-label="Select roles" onclick={(e) => e.stopPropagation()}>
      <div class="preview-pick-h">
        <strong>Select roles</strong>
        <button type="button" class="btn icon" title="Close" onclick={() => (ui.previewAs = { ...ui.previewAs, picker: false })}><X size={16} /></button>
      </div>
      <p class="hint">Pick one or more roles to see their combined permissions. @everyone is always included.</p>
      <label class="preview-search"><Search size={14} /><input bind:value={query} placeholder="Search roles" /></label>
      <div class="preview-list">
        {#each shown as role (role.id)}
          <label class="preview-role" class:on={role.id === 'everyone' ? extras.length === 0 : selected.has(role.id)}>
            <input
              type="checkbox"
              checked={role.id === 'everyone' ? true : selected.has(role.id)}
              disabled={role.id === 'everyone'}
              onchange={() => togglePreviewRole(role.id)}
            />
            <i class="preview-dot" style:background={role.color || '#99aab5'}></i>
            <span>{role.id === 'everyone' ? '@everyone' : ((role.icon ? role.icon + ' ' : '') + role.name)}</span>
          </label>
        {:else}
          <p class="hint">No roles match.</p>
        {/each}
      </div>
      <p class="hint">{extras.length ? extras.length + ' selected · combined with @everyone' : 'Previewing as @everyone'}</p>
    </div>
  {/if}
</div>
