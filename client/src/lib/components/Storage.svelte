<script>
  import { Eye, HardDrive, Square, Trash2, Upload } from '@lucide/svelte';
  import { onMount } from 'svelte';
  import { t } from '../i18n.svelte.js';
  import { DESKTOP_VERSION } from '../desktopVersion.js';
  import { desktopStorage } from '../desk-storage.js';
  import StorageLock from './StorageLock.svelte';

  let { embedded = false } = $props();

  const desk = desktopStorage();
  let unlocked = $state(false);
  let items = $state([]);
  let selected = $state('');
  let status = $state('');
  let busy = $state(false);
  let playing = $state(null);
  let playUrl = $state('');
  let confirmId = $state('');

  function revokePlay() {
    if (playUrl) URL.revokeObjectURL(playUrl);
    playUrl = '';
    playing = null;
  }

  async function refresh() {
    if (!desk) return;
    const row = await desk.storageList();
    if (!row || !row.ok) {
      status = t(row?.error || 'Storage could not be opened.');
      items = [];
      return;
    }
    items = row.items || [];
    if (selected && !items.some((item) => item.id === selected)) selected = items[0]?.id || '';
    if (!selected && items[0]) selected = items[0].id;
    if (!items.length && !status) status = t('Nothing saved in the app yet. Open a photo or video, then press Storage, or upload from your computer.');
  }

  function opened() {
    unlocked = true;
    status = '';
    refresh();
  }

  async function upload() {
    if (!desk || busy) return;
    busy = true;
    status = t('Adding to Storage…');
    try {
      const row = await desk.storageUpload();
      if (row?.cancelled) {
        status = '';
        return;
      }
      if (!row || !row.ok) {
        status = t(row?.error || 'No media was added.');
        return;
      }
      if (row.failed) status = t('Added') + ' ' + row.added + '. ' + row.failed + ' ' + t('could not be added.');
      else status = t('Added') + ' ' + row.added + ' ' + t('file(s) to Storage.');
      await refresh();
    } catch (err) {
      status = t(err.message || 'No media was added.');
    } finally {
      busy = false;
    }
  }

  async function playSelected() {
    if (!desk || busy) return;
    const id = selected;
    if (!id) {
      status = t('Select a file first.');
      return;
    }
    busy = true;
    status = t('Opening…');
    try {
      revokePlay();
      await desk.storageStop();
      const row = await desk.storageRead(id);
      if (!row || !row.ok) {
        status = t(row?.error || 'Could not open that file.');
        return;
      }
      const bytes = row.bytes instanceof Uint8Array ? row.bytes : new Uint8Array(row.bytes || []);
      const blob = new Blob([bytes], { type: row.mime || 'application/octet-stream' });
      playUrl = URL.createObjectURL(blob);
      playing = { id, title: row.title, kind: row.kind, mime: row.mime };
      status = t('Viewing inside the app. Stop or leave Storage and the temporary copy is wiped.');
    } catch (err) {
      status = t(err.message || 'Could not open that file.');
    } finally {
      busy = false;
    }
  }

  async function stopPlay() {
    revokePlay();
    if (desk) await desk.storageStop();
    status = t('Stopped. The temporary copy is wiped.');
  }

  function askDelete() {
    if (!selected) {
      status = t('Select a file first.');
      return;
    }
    confirmId = selected;
  }

  async function wipeSelected() {
    if (!desk || busy) return;
    const id = confirmId || selected;
    confirmId = '';
    if (!id) return;
    busy = true;
    status = t('Wiping that file…');
    try {
      if (playing?.id === id) await stopPlay();
      const row = await desk.storageDelete(id);
      if (!row || !row.ok) {
        status = t(row?.error || 'Could not delete that file.');
        return;
      }
      status = t('Deleted. That copy was overwritten, and the key that could read it is gone.');
      selected = '';
      await refresh();
    } catch (err) {
      status = t(err.message || 'Could not delete that file.');
    } finally {
      busy = false;
    }
  }

  onMount(() => {
    return () => {
      revokePlay();
      if (desk && typeof desk.storageStop === 'function') desk.storageStop();
      if (desk && typeof desk.storageLock === 'function') desk.storageLock();
    };
  });
</script>

<div class="storage-page" class:embedded>
  {#if !desk}
    <div class="storage-need">
      <HardDrive size={28} />
      <h2>{t('Storage')}</h2>
      <p>{t('Download desktop')} {DESKTOP_VERSION} {t('to use Storage on this computer.')}</p>
    </div>
  {:else if !unlocked}
    <StorageLock onready={opened} />
  {:else}
    <p class="storage-help">{t('Upload adds videos, pictures, or audio from your computer. Delete wipes a saved file.')}</p>
    <div class="storage-actions">
      <button type="button" class="btn brand" disabled={busy} onclick={upload}><Upload size={16} /> {t('Upload')}</button>
      <button type="button" class="btn" disabled={busy} onclick={playSelected}><Eye size={16} /> {t('View')}</button>
      <button type="button" class="btn" disabled={busy} onclick={askDelete}><Trash2 size={16} /> {t('Delete')}</button>
      <button type="button" class="btn" disabled={busy} onclick={stopPlay}><Square size={16} /> {t('Stop')}</button>
    </div>
    {#if confirmId}
      <div class="storage-confirm">
        <p>{t('Delete')} {items.find((row) => row.id === confirmId)?.title || t('this file')} {t('from the app? It will be wiped.')}</p>
        <button type="button" class="btn" onclick={() => (confirmId = '')}>{t('Cancel')}</button>
        <button type="button" class="btn danger-fill" onclick={wipeSelected}>{t('Delete')}</button>
      </div>
    {/if}
    <div class="storage-split">
      <div class="storage-list" role="listbox" aria-label={t('Storage')}>
        {#if items.length}
          {#each items as item (item.id)}
            <button
              type="button"
              class="storage-row"
              class:on={selected === item.id}
              role="option"
              aria-selected={selected === item.id}
              onclick={() => (selected = item.id)}
              ondblclick={playSelected}
            >
              <strong>{item.title}</strong>
              <em>{item.line.replace(item.title, '').trim()}</em>
            </button>
          {/each}
        {:else}
          <p class="storage-empty">{t('Nothing saved in the app yet. Open a photo or video, then press Storage, or upload from your computer.')}</p>
        {/if}
      </div>
      <div class="storage-stage">
        {#if playing && playUrl}
          {#if playing.kind === 'image'}
            <img src={playUrl} alt={playing.title} />
          {:else if playing.kind === 'audio'}
            <audio src={playUrl} controls autoplay></audio>
          {:else}
            <video src={playUrl} controls autoplay playsinline></video>
          {/if}
        {:else}
          <p>{t('Select a file, then press View.')}</p>
        {/if}
      </div>
    </div>
    {#if status}<p class="storage-status">{status}</p>{/if}
  {/if}
</div>
