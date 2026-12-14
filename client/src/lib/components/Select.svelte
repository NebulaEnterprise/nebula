<script>
  import { ChevronDown } from '@lucide/svelte';
  import { t } from '../i18n.svelte.js';
  let { value = '', options = [], placeholder = 'Choose', onpick } = $props();
  let open = $state(false);
  let pos = $state({ top: 0, left: 0, width: 180 });
  const label = $derived(options.find((o) => o.value === value)?.label || placeholder);

  function place(node) {
    const r = node.getBoundingClientRect();
    const width = Math.max(r.width, 180);
    const menuHeight = Math.min(240, options.length * 40 + 12);
    const below = window.innerHeight - r.bottom;
    const top = below < menuHeight + 12 && r.top > menuHeight + 12 ? r.top - menuHeight - 6 : r.bottom + 6;
    pos = { top, left: Math.min(r.left, window.innerWidth - width - 8), width };
  }

  function toggle(e) {
    e.stopPropagation();
    if (open) {
      open = false;
      return;
    }
    place(e.currentTarget);
    open = true;
  }

  function pick(e, v) {
    e.stopPropagation();
    open = false;
    onpick?.(v);
  }

  function outside(event) {
    const node = event.target;
    if (node instanceof Element && node.closest('.select, .select-menu')) return;
    open = false;
  }

  function lift(node) {
    document.body.appendChild(node);
    return { destroy() { node.remove(); } };
  }
</script>

<svelte:window onclick={outside} />

<div class="select">
  <button type="button" class="select-btn" onclick={toggle}>
    <span>{t(label)}</span>
    <ChevronDown size={16} />
  </button>
  {#if open}
    <div class="select-menu floating" use:lift style="top:{pos.top}px;left:{pos.left}px;width:{pos.width}px">
      {#each options as opt}
        <button type="button" class:on={opt.value === value} onclick={(e) => pick(e, opt.value)}>{t(opt.label)}</button>
      {/each}
    </div>
  {/if}
</div>
