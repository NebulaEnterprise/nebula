<script>
  import { Lock, Eye, EyeOff } from '@lucide/svelte';
  import { t } from '../i18n.svelte.js';
  import { desktopStorage } from '../desk-storage.js';

  let { onready, compact = false } = $props();

  const desk = desktopStorage();
  let hasPassword = $state(false);
  let ready = $state(false);
  let password = $state('');
  let again = $state('');
  let show = $state(false);
  let busy = $state(false);
  let error = $state('');
  let announced = false;

  $effect(() => {
    if (!desk) {
      ready = true;
      return;
    }
    let stop = false;
    desk.storageStatus().then((row) => {
      if (stop) return;
      hasPassword = !!row?.hasPassword;
      if (row?.ready && !announced) {
        announced = true;
        onready?.(row);
      }
      ready = true;
    }).catch(() => { if (!stop) ready = true; });
    return () => { stop = true; };
  });

  async function submit() {
    if (!desk || busy) return;
    error = '';
    const pass = password;
    if (!hasPassword) {
      if ([...pass].length < 8) {
        error = t('Use at least 8 characters.');
        return;
      }
      if (pass !== again) {
        error = t('Passwords do not match.');
        return;
      }
    } else if (!pass) {
      error = t('Enter your Storage password.');
      return;
    }
    busy = true;
    try {
      const row = hasPassword ? await desk.storageUnlock(pass) : await desk.storageCreate(pass);
      if (!row || !row.ok) {
        error = t(row?.error || 'That password is wrong.');
        password = '';
        return;
      }
      password = '';
      again = '';
      announced = true;
      onready?.(row);
    } catch (err) {
      error = t(err.message || 'Storage could not be opened.');
    } finally {
      busy = false;
    }
  }
</script>

<div class="storage-lock" class:compact>
  <i class="mark"><Lock size={compact ? 22 : 28} /></i>
  {#if !desk}
    <h3>{t('Storage')}</h3>
    <p>{t('Update the Nebula desktop app to use Storage.')}</p>
  {:else if !ready}
    <p>{t('Opening Storage…')}</p>
  {:else if !hasPassword}
    <h3>{t('Create a Storage password')}</h3>
    <p>{t('This password is only for Storage on this computer. Do not reuse your account password or recovery passphrase. Nebula cannot recover it if you forget it.')}</p>
    <form class="lock-form" onsubmit={(event) => { event.preventDefault(); submit(); }}>
      <label class="field">
        <span>{t('Password')}</span>
        <span class="secret">
          <input type={show ? 'text' : 'password'} bind:value={password} autocomplete="new-password" maxlength="128" />
          <button type="button" class="eye" onclick={() => (show = !show)} aria-label={show ? t('Hide') : t('Show')}>
            {#if show}<EyeOff size={16} />{:else}<Eye size={16} />{/if}
          </button>
        </span>
      </label>
      <label class="field">
        <span>{t('Type it again')}</span>
        <input type={show ? 'text' : 'password'} bind:value={again} autocomplete="new-password" maxlength="128" />
      </label>
      {#if error}<p class="lock-err">{error}</p>{/if}
      <button type="submit" class="btn brand" disabled={busy}>{busy ? t('Saving...') : t('Save & Open')}</button>
    </form>
  {:else}
    <h3>{t('Unlock Storage')}</h3>
    <p>{t('Enter the Storage password for this computer. It is not your account password or recovery passphrase.')}</p>
    <form class="lock-form" onsubmit={(event) => { event.preventDefault(); submit(); }}>
      <label class="field">
        <span>{t('Password')}</span>
        <span class="secret">
          <input type={show ? 'text' : 'password'} bind:value={password} autocomplete="current-password" maxlength="128" />
          <button type="button" class="eye" onclick={() => (show = !show)} aria-label={show ? t('Hide') : t('Show')}>
            {#if show}<EyeOff size={16} />{:else}<Eye size={16} />{/if}
          </button>
        </span>
      </label>
      {#if error}<p class="lock-err">{error}</p>{/if}
      <button type="submit" class="btn brand" disabled={busy}>{busy ? t('Opening…') : t('Open')}</button>
    </form>
  {/if}
</div>
