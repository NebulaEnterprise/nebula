<script>
  import { ExternalLink, X, ZoomIn, ZoomOut } from '@lucide/svelte';
  import { api, fileUrl, pinnedSrc, resolveMedia } from '../api.js';
  import { formatSize, imageLayout } from '../image-view.js';
  import { openAttachment, openedFile } from '../opened.js';
  import { fileRoomKeys, toast, ui } from '../state.svelte.js';
  import { blobFromSrc, desktopStorage, saveBlobToStorage } from '../desk-storage.js';
  import StorageLock from './StorageLock.svelte';
  import VoiceNote from './VoiceNote.svelte';

  let { file, room = null } = $props();
  const ready = openedFile(file?.url);
  let src = $state(ready?.src || '');
  let poster = $state('');
  let open = $state(false);
  let view = $state(false);
  let zoomed = $state(false);
  let details = $state(false);
  let focus = $state({ x: 0.5, y: 0.5 });
  let natural = $state({ w: 0, h: 0 });
  let bytes = $state(0);
  let frame = $state({ w: 0, h: 0 });
  let over = $state(false);
  let revealed = $state(false);
  let unlockedName = $state(ready?.name || '');
  let unlockedMime = $state(ready?.mime || '');

  const name = $derived(file?.voice || file?.kind === 'audio' ? 'Voice message' : (unlockedName || file?.name || 'File'));
  const audio = $derived(!!file?.voice || file?.kind === 'audio' || /voice[- ]message/i.test(unlockedName || file?.name || '') || /^audio\//i.test(unlockedMime) || (file?.kind !== 'video' && file?.enc && /^video\/webm/i.test(unlockedMime)) || /\.(mp3|m4a|wav|ogg|aac|flac)(\?|$)/i.test(unlockedName || file?.name || ''));
  const video = $derived(!audio && (file?.kind === 'video' || /^video\//i.test(unlockedMime) || /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(unlockedName || file?.url || file?.name || '')));
  const image = $derived(!video && !audio && (file?.kind === 'image' || /^image\//i.test(unlockedMime) || /\.(png|jpe?g|gif|webp|avif|bmp)(\?|$)/i.test(unlockedName || file?.url || file?.name || '')));
  const gif = $derived(/gif/i.test(unlockedMime) || /\.gif(\?|$)/i.test(unlockedName || file?.name || '') || /\.gif(\?|$)/i.test(file?.url || ''));
  const progress = $derived(Math.max(0, Math.min(100, Number(file?.progress) || 0)));
  const spoiler = $derived(!!file?.spoiler && !revealed);
  const label = $derived(file?.alt || name);
  const deskStore = desktopStorage();
  let storeAsk = $state(false);
  let storing = $state(false);

  function direct(url) {
    if (!url) return '';
    if (String(url).startsWith('blob:') || String(url).startsWith('data:')) return url;
    return pinnedSrc(url) || (navigator.serviceWorker?.controller ? fileUrl(url) : '');
  }

  $effect(() => {
    const url = file?.url || '';
    const lock = file?.lock;
    const posterUrl = file?.poster || '';
    room?.mode;
    room?.dmUserId;
    room?.groupId;
    room?.serverId;
    const known = openedFile(url);
    if (known?.src) {
      src = known.src;
      unlockedName = known.name || '';
      unlockedMime = known.mime || '';
      return;
    }
    if ((lock || file?.enc) && url && !String(url).startsWith('blob:')) {
      let stop = false;
      const local = String(file?.localUrl || '');
      if (local.startsWith('blob:') && (file?.voice || file?.kind === 'audio')) src = local;
      const mode = room?.mode || ui.mode;
      const where = {
        mode,
        dmUserId: room?.dmUserId || ui.dmUser?.id || '',
        groupId: room?.groupId || ui.group?.id || '',
        serverId: room?.serverId || ui.serverId,
      };
      fileRoomKeys(where).then((keys) => openAttachment(file, keys, ui.me?.id)).then((row) => {
        if (stop || !row) return;
        src = row.src;
        unlockedName = row.name || '';
        unlockedMime = row.mime || '';
      }).catch(() => {
        if (stop) return;
        src = local.startsWith('blob:') ? local : '';
      });
      return () => { stop = true; };
    }
    let stop = false;
    const apply = () => {
      if (stop) return;
      const next = direct(url);
      const still = direct(posterUrl);
      if (next) src = next;
      if (still) poster = still;
    };
    apply();
    const onReady = () => apply();
    navigator.serviceWorker?.addEventListener('controllerchange', onReady);
    if (url && !direct(url)) resolveMedia(url).then((next) => { if (!stop && next) src = next; });
    if (posterUrl && !direct(posterUrl)) resolveMedia(posterUrl).then((next) => { if (!stop && next) poster = next; });
    return () => {
      stop = true;
      navigator.serviceWorker?.removeEventListener('controllerchange', onReady);
    };
  });

  function portal(node) {
    document.body.appendChild(node);
    return { destroy() { node.remove(); } };
  }

  function stillFromVideo(url) {
    return new Promise((resolve) => {
      const videoEl = document.createElement('video');
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        resolve(value || '');
      };
      videoEl.preload = 'auto';
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.src = url;
      videoEl.onloadeddata = () => {
        const duration = Number(videoEl.duration) || 0;
        const target = duration ? Math.min(0.25, duration / 2) : 0;
        const draw = () => {
          const w0 = videoEl.videoWidth || 0;
          const h0 = videoEl.videoHeight || 0;
          if (!w0 || !h0) return finish('');
          const scale = Math.min(1, 640 / Math.max(w0, h0));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(w0 * scale));
          canvas.height = Math.max(1, Math.round(h0 * scale));
          canvas.getContext('2d').drawImage(videoEl, 0, 0, canvas.width, canvas.height);
          finish(canvas.toDataURL('image/jpeg', 0.72));
        };
        if (target > 0) {
          videoEl.onseeked = draw;
          try { videoEl.currentTime = target; } catch (_) { draw(); }
        } else draw();
      };
      videoEl.onerror = () => finish('');
      setTimeout(() => finish(''), 2500);
    });
  }

  function failed() {
    const url = file?.url || '';
    if (!url || String(url).startsWith('blob:')) return;
    resolveMedia(url).then((next) => { if (next) src = next; });
  }

  const place = $derived(imageLayout(natural.w, natural.h, frame.w, frame.h, zoomed, focus.x, focus.y));
  const sizeLine = $derived(formatSize(natural.w, natural.h, bytes));

  function rememberSize(event) {
    const img = event.currentTarget;
    if (img?.naturalWidth) natural = { w: img.naturalWidth, h: img.naturalHeight };
  }

  function syncFrame() {
    frame = { w: window.innerWidth, h: window.innerHeight };
  }

  function showImage() {
    zoomed = false;
    details = false;
    focus = { x: 0.5, y: 0.5 };
    over = false;
    syncFrame();
    view = true;
  }

  function showMedia() {
    if (spoiler) return;
    showImage();
  }

  async function putInStorage() {
    if (!deskStore || storing) return;
    if (!src) {
      toast('Could not read that file.');
      return;
    }
    storing = true;
    try {
      const gate = await deskStore.storageStatus();
      if (!gate?.ok && gate?.error) throw new Error(gate.error);
      if (!gate?.hasPassword) {
        storeAsk = true;
        return;
      }
      const blob = await blobFromSrc(src);
      try {
        await saveBlobToStorage(blob, name);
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
    await putInStorage();
  }

  function closeView() {
    view = false;
    zoomed = false;
    details = false;
  }

  function pointInImage(event) {
    const box = place;
    if (!box) return false;
    return event.clientX >= box.x && event.clientX <= box.x + box.w && event.clientY >= box.y && event.clientY <= box.y + box.h;
  }

  function onMove(event) {
    over = pointInImage(event);
    if (!zoomed) return;
    const vw = frame.w || window.innerWidth;
    const vh = frame.h || window.innerHeight;
    focus = {
      x: Math.min(1, Math.max(0, event.clientX / vw)),
      y: Math.min(1, Math.max(0, event.clientY / vh)),
    };
  }

  function onStageClick(event) {
    const hit = pointInImage(event);
    if (zoomed) {
      zoomed = false;
      return;
    }
    if (!hit) {
      closeView();
      return;
    }
    const vw = frame.w || window.innerWidth;
    const vh = frame.h || window.innerHeight;
    focus = {
      x: Math.min(1, Math.max(0, event.clientX / vw)),
      y: Math.min(1, Math.max(0, event.clientY / vh)),
    };
    zoomed = true;
  }

  function zoomFromButton(event) {
    event.stopPropagation();
    event.preventDefault();
    if (!zoomed) focus = { x: 0.5, y: 0.5 };
    zoomed = !zoomed;
  }

  function onKey(event) {
    if (view && event.key === 'Escape') closeView();
  }

  async function openInBrowser(event) {
    event.preventDefault();
    event.stopPropagation();
    const url = src;
    if (!url) return;
    if (/^https?:/i.test(url)) {
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }
    const popup = window.open('', '_blank');
    try {
      const blob = await fetch(url).then((res) => res.blob());
      if (!blob || !blob.size) throw new Error('Could not open that picture');
      const type = /^image\//i.test(blob.type || '') ? blob.type : 'image/png';
      const saved = await api('/api/preview', { method: 'POST', body: blob, headers: { 'Content-Type': type } });
      if (!saved || !saved.url) throw new Error('Could not open that picture');
      const pretty = 'https://nebulaapp.space' + saved.url;
      if (popup && !popup.closed) popup.location.replace(pretty);
      else window.open(pretty, '_blank', 'noopener,noreferrer');
    } catch (err) {
      if (popup && !popup.closed) popup.close();
      toast(err.message || 'Could not open that picture');
    }
  }

  $effect(() => {
    const url = src;
    if (!view && video && url && !poster) {
      let stop = false;
      stillFromVideo(url).then((next) => { if (!stop && next) poster = next; });
      return () => { stop = true; };
    }
  });

  $effect(() => {
    if (!view) return;
    syncFrame();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const blockWheel = (event) => event.preventDefault();
    window.addEventListener('wheel', blockWheel, { passive: false });
    let stop = false;
    bytes = 0;
    if (src) {
      fetch(src).then((res) => res.blob()).then((blob) => {
        if (!stop) bytes = blob.size || 0;
      }).catch(() => {});
    }
    return () => {
      stop = true;
      document.body.style.overflow = previous;
      window.removeEventListener('wheel', blockWheel);
    };
  });
</script>

<svelte:window onkeydown={onKey} onresize={syncFrame} />

<div class="file-card" class:is-spoiler={spoiler}>
  {#if spoiler}
    <button type="button" class="spoiler-cover" title="Spoiler" onclick={() => (revealed = true)}>
      {#if src}<img src={src} alt="" />{/if}
      <span>SPOILER</span>
    </button>
  {:else if video}
    {#if src}
      <div class="file-video-wrap">
        <video class="file-video" src={src} poster={poster || undefined} controls playsinline preload="metadata" crossorigin="anonymous" onerror={failed}></video>
        {#if deskStore}
          <button type="button" class="file-open-media" title={label} onclick={showMedia}>Open</button>
        {/if}
      </div>
    {:else}<span class="file-hold" aria-hidden="true"></span>{/if}
  {:else if audio}
    <VoiceNote src={src} />
  {:else if image}
    {#if src}<button type="button" class="file-open" class:gif-crop={gif} title={label} onclick={showImage}><img class="file-img" class:gif-crop={gif} src={src} alt={label} decoding="async" crossorigin="anonymous" onload={rememberSize} onerror={failed} /></button>{:else}<span class="file-hold" aria-hidden="true"></span>{/if}
  {:else if (file?.lock || file?.enc) && !src}
    <span class="file-hold" aria-hidden="true"></span>
  {:else if name && name !== 'file' && name !== 'File'}
    <a class="file-chip" href={src || fileUrl(file?.url)} target="_blank" rel="noreferrer">{name}</a>
  {/if}
  {#if progress > 0 && progress < 100}
    <span class="file-progress"><i style="width:{progress}%"></i></span>
  {/if}
</div>
{#if view}
  <div class="image-view" role="dialog" aria-modal="true" aria-label={name} use:portal>
    <div
      class="image-stage"
      style:cursor={video ? 'default' : (zoomed ? 'zoom-out' : (over ? 'zoom-in' : 'default'))}
      onpointermove={video ? undefined : onMove}
      onclick={video ? undefined : onStageClick}
    >
      {#if video}
        <video class="image-video" src={src} poster={poster || undefined} controls autoplay playsinline></video>
      {:else}
        <img
          src={src}
          alt={name}
          draggable="false"
          style:width={place ? `${place.w}px` : undefined}
          style:height={place ? `${place.h}px` : undefined}
          style:transform={place ? `translate(${place.x}px, ${place.y}px)` : undefined}
          onload={rememberSize}
        />
      {/if}
    </div>
    <div class="image-bar">
      {#if !video}
        <button type="button" title={zoomed ? 'Zoom out' : 'Zoom in'} aria-label={zoomed ? 'Zoom out' : 'Zoom in'} onclick={zoomFromButton}>
          {#if zoomed}<ZoomOut size={20} />{:else}<ZoomIn size={20} />{/if}
        </button>
      {/if}
      <button type="button" title="Open in browser" aria-label="Open in browser" onclick={openInBrowser}><ExternalLink size={20} /></button>
      {#if deskStore}
        <button type="button" class="words" title="Save to storage" aria-label="Storage" disabled={storing} onclick={(event) => { event.stopPropagation(); putInStorage(); }}>{storing ? 'Saving...' : 'Storage'}</button>
      {/if}
      <button type="button" class="words" class:on={details} title="View details" aria-label="View details" aria-expanded={details} onclick={(event) => { event.stopPropagation(); details = !details; }}>View details</button>
      <button type="button" title="Close" aria-label="Close" onclick={(event) => { event.stopPropagation(); closeView(); }}><X size={20} /></button>
    </div>
    {#if details}
      <aside class="image-details">
        <p>Filename</p>
        <strong>{name}</strong>
        <p>Size</p>
        <strong>{sizeLine}</strong>
      </aside>
    {/if}
  </div>
{:else if open}
  <div class="lightbox" role="presentation" onclick={() => (open = false)}>
    {#if video}
      <video src={src} poster={poster || undefined} controls autoplay playsinline onclick={(e) => e.stopPropagation()}></video>
    {:else}
      <img src={src} alt={name} onclick={(e) => e.stopPropagation()} />
    {/if}
  </div>
{/if}
{#if storeAsk}
  <div class="storage-ask" role="dialog" aria-modal="true" aria-label="Storage" use:portal onclick={() => (storeAsk = false)}>
    <div class="storage-ask-card" onclick={(event) => event.stopPropagation()}>
      <StorageLock compact onready={afterUnlock} />
    </div>
  </div>
{/if}
