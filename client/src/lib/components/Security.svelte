<script>
  import { ChevronLeft, ChevronRight, MonitorSmartphone, Users } from '@lucide/svelte';
  import { ui, logout, toast } from '../state.svelte.js';
  import { api } from '../api.js';
  import { locale, t } from '../i18n.svelte.js';

  let { open = $bindable(false) } = $props();

  let view = $state('home');
  let info = $state(null);
  let busy = $state(false);

  const count = $derived(info?.sessionCount ?? ui.me?.sessionCount ?? 0);
  const people = $derived(count === 1 ? t('1 person') : `${count} ${t('people')}`);

  function show(next) {
    view = next;
    open = next !== 'home';
    if (next !== 'home') load();
  }

  async function load() {
    try {
      const data = await api('/api/me/security');
      info = data;
      if (ui.me) {
        ui.me = {
          ...ui.me,
          mfa: !!data.mfa,
          passkeyCount: data.passkeyCount || 0,
          sessionCount: data.sessionCount || 0,
        };
      }
    } catch (err) {
      toast(err.message);
    }
  }

  function ago(value) {
    const stamp = Number(value);
    if (!stamp) return t('Active now');
    const mins = Math.max(0, Math.round((Date.now() - stamp) / 60000));
    if (mins < 1) return t('Active now');
    if (mins < 60) return `${mins} ${t('minutes ago')}`;
    const hours = Math.round(mins / 60);
    if (hours < 36) return `${hours} ${t('hours ago')}`;
    return new Date(stamp).toLocaleDateString(locale.code, { month: 'short', day: 'numeric' });
  }

  async function removeSession(row) {
    busy = true;
    try {
      const data = await api('/api/me/sessions/' + row.id, { method: 'DELETE' });
      if (data.current) {
        logout();
        return;
      }
      ui.me = { ...ui.me, ...data.user };
      info = data;
      toast(t('Logged that session out'));
    } catch (err) {
      toast(err.message);
    } finally {
      busy = false;
    }
  }

  $effect(() => {
    if (ui.userSettings && ui.userPage === 'account') load();
  });
</script>

{#if view === 'home'}
  <div class="acct-card">
    <i class="acct-ico"><Users size={16} /></i>
    <div>
      <strong>{t('Logged in')}</strong>
      <p>{people}</p>
    </div>
    <button type="button" class="acct-edit" onclick={() => show('devices')}>{t('View')} <ChevronRight size={14} /></button>
  </div>
{:else}
  <button type="button" class="crumb" onclick={() => show('home')}><ChevronLeft size={16} /> {t('Account')}</button>
  <section class="look-card">
    <h3>{t('Logged in')}</h3>
    <p class="hint">{count === 1 ? t('1 person is currently logged in to this account.') : `${count} ${t('people are currently logged in to this account.')}`}</p>
    {#each info?.sessions || [] as row (row.id)}
      <div class="device-row">
        <MonitorSmartphone size={16} />
        <div>
          <strong>{row.current ? t('This session') : t('Signed-in session')}</strong>
          <span>{ago(row.lastSeen)}</span>
        </div>
        <button type="button" class="btn sm" disabled={busy} onclick={() => removeSession(row)}>{t('Log out')}</button>
      </div>
    {/each}
  </section>
{/if}
