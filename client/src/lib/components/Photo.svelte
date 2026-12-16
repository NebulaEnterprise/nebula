<script>
  import { bannerFile, bannerGif, fileUrl, pinnedSrc, resolveMedia, mediaReady } from '../api.js';
  import { bannerLayout } from '../format.js';

  let { url = '', fill = false, focus = '', pan = false } = $props();
  let src = $state('');
  let poster = $state('');
  let ready = $state(false);
  let node = $state(null);
  let cardTry = 0;
  let usedFull = false;
  let view = 0;
  let retryTimer = 0;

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

  function calm() {
    return pan && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function load(target) {
    if (!target) return Promise.resolve('');
    const straight = direct(target);
    if (straight) return Promise.resolve(straight);
    return resolveMedia(target);
  }

  $effect(() => {
    const source = String(url || '');
    const mine = ++view;
    let stop = false;
    cardTry = 0;
    usedFull = false;
    poster = '';
    src = '';
    ready = false;
    const banner = pan && /\/banners\/.+\.gif(\?|#|$)/i.test(source);
    const current = banner ? bannerFile(source, '.512.gif') : bannerGif(source);
    const paint = () => {
      if (stop) return;
      show(direct(current));
    };
    if (banner) {
      load(bannerFile(source, '.still.png')).then((next) => { if (!stop && next) poster = next; });
      if (!calm()) {
        load(current).then((next) => {
          if (stop || mine !== view) return;
          if (next) show(next);
          else failed();
        });
      }
    } else if (motion(current) && !current.startsWith('blob:') && !current.startsWith('data:')) {
      load(current).then((next) => { if (!stop && next) show(next); });
    } else {
      paint();
      if (current && !direct(current)) resolveMedia(current).then((next) => { if (!stop) show(next); });
    }
    const onReady = () => {
      if (stop) return;
      if (banner) {
        if (!calm()) load(bannerFile(source, '.512.gif')).then((next) => { if (!stop && next) show(next); });
        return;
      }
      if (motion(current)) load(current).then((next) => { if (!stop && next) show(next); });
      else paint();
    };
    navigator.serviceWorker?.addEventListener('controllerchange', onReady);
    return () => {
      stop = true;
      clearTimeout(retryTimer);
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
    const source = String(url || '');
    const mine = view;
    const banner = pan && /\/banners\/.+\.gif(\?|#|$)/i.test(source);
    if (banner && !calm()) {
      if (cardTry < 1) {
        cardTry += 1;
        src = '';
        ready = false;
        clearTimeout(retryTimer);
        retryTimer = setTimeout(() => {
          if (mine !== view) return;
          load(bannerFile(source, '.512.gif')).then((next) => {
            if (mine !== view) return;
            if (next) show(next);
            else failed();
          });
        }, 900);
        return;
      }
      if (!usedFull) {
        usedFull = true;
        load(bannerGif(source)).then((next) => { if (mine === view && next) show(next); });
      }
      return;
    }
    const current = bannerGif(source);
    if (!current || current.startsWith('blob:') || current.startsWith('data:')) return;
    resolveMedia(current).then((next) => show(next));
  }
</script>

{#if poster}<img class="fill poster ready" src={poster} alt="" style:object-position={focus || 'center'} onerror={() => (poster = '')} />{/if}
{#if src}<img bind:this={node} class:fill class:pan class:ready class:motion={pan} src={src} alt="" style:object-position={pan ? undefined : (focus || 'center')} decoding="async" onload={() => { ready = true; place(); }} onerror={failed} />{/if}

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
