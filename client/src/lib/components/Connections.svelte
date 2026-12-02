<script>
  import { api } from '../api.js';
  import { ui, toast } from '../state.svelte.js';

  let busy = $state(false);
  const epic = $derived((ui.me?.connections || []).find((row) => row.provider === 'epicgames') || null);

  async function connect() {
    busy = true;
    try {
      const data = await api('/api/connections/epicgames/start?return=' + encodeURIComponent(location.origin));
      if (!data.url) throw new Error('Epic Games did not open');
      location.href = data.url;
    } catch (err) {
      toast(err.message);
      busy = false;
    }
  }

  async function disconnect() {
    busy = true;
    try {
      const data = await api('/api/connections/epicgames', { method: 'DELETE' });
      if (data.user && ui.me) ui.me = { ...ui.me, ...data.user };
      toast('Epic Games disconnected');
    } catch (err) {
      toast(err.message);
    } finally {
      busy = false;
    }
  }

  async function shown(show) {
    try {
      const data = await api('/api/connections/epicgames', { method: 'PATCH', body: { show } });
      if (data.user && ui.me) ui.me = { ...ui.me, ...data.user };
    } catch (err) {
      toast(err.message);
    }
  }
</script>

<section class="look-sec connections">
  <h3>Connections</h3>
  <p class="look-note">A connected account is checked with that service. Nebula never sees the password.</p>
  <div class="connection-row">
    <span class="epic-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" width="22" height="22"><circle cx="16" cy="16" r="15" fill="#2a2a2a"/><path fill="#fff" d="M9 22.5 16 7l7 15.5h-3.2L16 13.4 12.2 22.5H9z"/></svg>
    </span>
    <span class="copy">
      <strong>Epic Games</strong>
      <em>{epic ? epic.name : 'Not connected'}</em>
    </span>
    {#if epic}
      <button type="button" class="switch" class:on={epic.show !== false} aria-pressed={epic.show !== false} title="Show on profile" onclick={() => shown(!(epic.show !== false))}><i></i></button>
      <button type="button" class="btn sm" disabled={busy} onclick={disconnect}>Disconnect</button>
    {:else}
      <button type="button" class="btn brand sm" disabled={busy} onclick={connect}>Connect</button>
    {/if}
  </div>
</section>
