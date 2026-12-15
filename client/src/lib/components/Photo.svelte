<script>
  import { bannerGif, fileUrl, pinnedSrc, resolveMedia, primeMedia, mediaReady } from '../api.js';
  import { bannerLayout } from '../format.js';

  let { url = '', fill = false, focus = '', pan = false } = $props();
  let src = $state('');
  let ready = $state(false);
  let node = $state(null);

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
  }

  function motion(value) {
    const raw = String(value || '');
    return /\.gif(\?|#|$)/i.test(raw) || /\/uploads\/a_/i.test(raw);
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
    const known = mediaReady(next);
    if (next !== src) {
      ready = known;
      src = next;
    } else if (known) {
      ready = true;
    }
  }

  $effect(() => {
    const current = bannerGif(url);
    let stop = false;
    const paint = () => {
      if (stop) return;
      show(direct(current));
    };
    if (motion(current) && !current.startsWith('blob:') && !current.startsWith('data:')) {
      primeMedia(current).then((next) => { if (!stop) show(next); });
    } else {
      paint();
      if (current && !direct(current)) resolveMedia(current).then((next) => { if (!stop) show(next); });
    }
    const onReady = () => {
      if (motion(current)) primeMedia(current).then((next) => { if (!stop) show(next); });
      else paint();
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
    const current = bannerGif(url);
    if (!current || current.startsWith('blob:') || current.startsWith('data:')) return;
    resolveMedia(current).then((next) => show(next));
  }
</script>

{#if src}<img bind:this={node} class:fill class:pan class:ready src={src} alt="" style:object-position={pan ? undefined : (focus || 'center')} decoding={ready ? 'sync' : 'async'} onload={() => { ready = true; place(); }} onerror={failed} />{/if}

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
    object-fit: fill;
    inset: auto;
    max-width: none;
    max-height: none;
  }
</style>
