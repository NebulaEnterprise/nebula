<script>
  import { bannerGif, fileUrl, pinnedSrc, resolveMedia, mediaReady } from '../api.js';
  import { bannerLayout } from '../format.js';

  let { url = '', fill = false, focus = '', pan = false } = $props();
  let src = $state('');
  let ready = $state(false);
  let placed = $state(false);
  let node = $state(null);
  let view = 0;

  function place() {
    const img = node;
    if (!pan || !img || !img.naturalWidth || !img.naturalHeight) return;
    const frame = img.parentElement;
    if (!frame) return;
    const box = frame.getBoundingClientRect();
    if (box.width < 2 || box.height < 2) return;
    const layout = bannerLayout(box.width, box.height, img.naturalWidth, img.naturalHeight);
    const bits = String(focus || '50% 50%').trim().split(/\s+/);
    const axis = (value) => {
      const num = parseFloat(value);
      if (!Number.isFinite(num)) return 50;
      return Math.max(0, Math.min(100, num));
    };
    const x = axis(bits[0]);
    const y = axis(bits[1]);
    img.style.width = layout.width + 'px';
    img.style.height = layout.height + 'px';
    img.style.left = (-layout.extraX * x / 100) + 'px';
    img.style.top = (-layout.extraY * y / 100) + 'px';
    img.style.right = 'auto';
    img.style.bottom = 'auto';
    placed = true;
  }

  function direct(value) {
    if (!value) return '';
    if (value.startsWith('blob:') || value.startsWith('data:') || value.startsWith('http://') || value.startsWith('https://')) return value;
    const pinned = pinnedSrc(value) || pinnedSrc(url);
    if (pinned) return pinned;
    if (navigator.serviceWorker?.controller) return fileUrl(value);
    return '';
  }

  function show(next) {
    if (!next) return;
    if (next === src) {
      ready = ready || mediaReady(next);
      return;
    }
    placed = false;
    src = next;
    ready = next.startsWith('blob:') || next.startsWith('data:') || mediaReady(next);
  }

  $effect(() => {
    const source = String(url || '');
    const mine = ++view;
    let stop = false;
    const target = bannerGif(source);
    if (!target) {
      src = '';
      ready = false;
      placed = false;
      return;
    }
    const straight = direct(target);
    if (straight) show(straight);
    else resolveMedia(target).then((next) => { if (!stop && mine === view) show(next); });
    const onReady = () => {
      if (stop || mine !== view) return;
      const again = direct(bannerGif(source));
      if (again) show(again);
      else resolveMedia(bannerGif(source)).then((next) => { if (!stop && mine === view) show(next); });
    };
    navigator.serviceWorker?.addEventListener('controllerchange', onReady);
    return () => {
      stop = true;
      navigator.serviceWorker?.removeEventListener('controllerchange', onReady);
    };
  });

  $effect(() => {
    focus;
    pan;
    ready;
    src;
    if (!pan || !node) return;
    place();
    const frame = node.parentElement;
    if (!frame || typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(() => place());
    watch.observe(frame);
    return () => watch.disconnect();
  });

  function failed() {
    const target = bannerGif(url);
    if (!target || target.startsWith('blob:') || target.startsWith('data:')) return;
    if (src && src.startsWith('blob:')) return;
    resolveMedia(target).then((next) => show(next));
  }
</script>

{#if src}<img bind:this={node} class:fill class:pan class:placed class:ready src={src} alt="" style:object-position={pan && !placed ? (focus || 'center') : undefined} decoding="async" onload={() => { ready = true; place(); }} onerror={failed} />{/if}

<style>
  img.fill {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    object-fit: cover;
    display: block;
  }
  img.fill.pan {
    object-fit: cover;
    inset: 0;
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
  }
  img.fill.pan.placed {
    object-fit: fill;
    inset: auto;
  }
</style>
