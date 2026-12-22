<script>
  import { Download } from '@lucide/svelte';
  import Photo from './Photo.svelte';
  import { mediaBlob } from '../api.js';
  import { toast } from '../state.svelte.js';
  import { desktopStorage, saveBlobToStorage } from '../desk-storage.js';
  import StorageLock from './StorageLock.svelte';

  let { url = '', label = 'Photo', onclose } = $props();
  let node = $state(null);
  let saving = $state(false);
  let storing = $state(false);
  let storeAsk = $state(false);
  let fileBlob = $state(null);
  let fileLabel = $state('profile-picture.png');
  const deskStore = desktopStorage();

  function fileName(source, type) {
    const kind = /banner/i.test(label) ? 'banner' : 'profile-picture';
    const raw = String(source || '');
    if (/gif/i.test(type) || /\.gif(\?|#|$)/i.test(raw)) return kind + '.gif';
    if (/webp/i.test(type) || /\.webp(\?|#|$)/i.test(raw)) return kind + '.webp';
    if (/jpe?g/i.test(type) || /\.jpe?g(\?|#|$)/i.test(raw)) return kind + '.jpg';
    return kind + '.png';
  }

  function saveBlob(blob, name) {
    const local = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = local;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(local), 4000);
  }

  $effect(() => {
    const source = url;
    let stop = false;
    fileBlob = null;
    fileLabel = fileName(source, '');
    if (!source) return;
    mediaBlob(source).then((blob) => {
      if (stop || !blob) return;
      fileBlob = blob;
      fileLabel = fileName(source, blob.type);
    });
    return () => { stop = true; };
  });

  async function putInStorage(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!deskStore || storing) return;
    storing = true;
    try {
      const gate = await deskStore.storageStatus();
      if (!gate?.hasPassword) {
        storeAsk = true;
        return;
      }
      const blob = fileBlob || await mediaBlob(url);
      if (!blob) throw new Error('Could not read that picture');
      fileBlob = blob;
      try {
        await saveBlobToStorage(blob, fileLabel);
      } catch (err) {
        if (/unlock storage first/i.test(err.message || '')) {
          storeAsk = true;
          return;
        }
        throw err;
      }
      toast('Saved to storage');
    } catch (err) {
      toast(err.message || 'Could not save into Storage.');
    } finally {
      storing = false;
    }
  }

  async function afterUnlock() {
    storeAsk = false;
    await putInStorage(new Event('click'));
  }

  async function download(event) {
    event.preventDefault();
    event.stopPropagation();
    if (saving) return;
    if (fileBlob) {
      saveBlob(fileBlob, fileLabel);
      return;
    }
    saving = true;
    try {
      const blob = await mediaBlob(url);
      if (!blob) {
        toast('Could not download that picture');
        return;
      }
      fileBlob = blob;
      fileLabel = fileName(url, blob.type);
      saveBlob(blob, fileLabel);
    } finally {
      saving = false;
    }
  }

  $effect(() => {
    const box = node;
    if (!box) return;
    document.body.appendChild(box);
    const onKey = (event) => {
      if (event.key === 'Escape') onclose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (box.parentNode) box.parentNode.removeChild(box);
    };
  });
</script>

<div bind:this={node} class="lightbox profile-full" role="dialog" aria-modal="true" aria-label={label} tabindex="-1" onclick={(event) => { if (event.target === event.currentTarget) onclose?.(); }} onkeydown={(event) => { if (event.key === 'Escape') onclose?.(); }}>
  <div class="profile-full-bar">
    {#if deskStore}
      <button type="button" class="profile-download" disabled={storing} onclick={putInStorage}>
        {storing ? 'Saving...' : 'Storage'}
      </button>
    {/if}
    <button type="button" class="profile-download" disabled={saving} onclick={download}>
      <Download size={16} />
      {saving ? 'Saving...' : 'Download'}
    </button>
  </div>
  {#if storeAsk}
    <div class="storage-ask" role="dialog" aria-modal="true" aria-label="Storage" onclick={(event) => { event.stopPropagation(); storeAsk = false; }}>
      <div class="storage-ask-card" onclick={(event) => event.stopPropagation()}>
        <StorageLock compact onready={afterUnlock} />
      </div>
    </div>
  {/if}
  <div class="profile-full-frame">
    <Photo {url} />
  </div>
</div>
