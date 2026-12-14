<script>
  let { kind = '' } = $props();

  const counts = {
    snow: 32,
    rain: 40,
    blossoms: 16,
    fireflies: 14,
    hearts: 16,
    bubbles: 12,
    leaves: 14,
  };
  const heartColors = ['#ff8fb3', '#ff5c8a', '#ffb4cb'];

  function partsFor(name) {
    const count = counts[name] || 0;
    return Array.from({ length: count }, (_, i) => {
      const left = (i * 17 + 5) % 100;
      const top = (i * 23 + 8) % 100;
      const delay = -((i * 0.41) % 11);
      const drift = ((i % 2 === 0 ? 1 : -1) * (8 + (i % 6) * 4)) + 'px';
      const size = name === 'rain' ? 12 + (i % 5) * 3 : name === 'hearts' ? 16 + (i % 4) * 5 : 3 + (i % 5);
      const dur = name === 'rain' ? 0.9 + (i % 5) * 0.18 : name === 'fireflies' ? 2.4 + (i % 5) * 0.45 : name === 'hearts' ? 7 + (i % 6) * 0.85 : 6 + (i % 8) * 0.7;
      const opacity = 0.45 + (i % 6) * 0.08;
      const spin = name === 'hearts' ? ((i % 7) - 3) * 8 : (i * 37) % 360;
      const tone = i % 3;
      return { left, top, delay, drift, size, dur, opacity, spin, tone };
    });
  }

  const parts = $derived(partsFor(kind));
</script>

{#if counts[kind]}
  <div class="fx fx-{kind}" aria-hidden="true">
    {#each parts as part}
      {#if kind === 'hearts'}
        <svg class="heart" viewBox="0 0 24 24" style="left:{part.left}%;animation-duration:{part.dur}s;animation-delay:{part.delay}s;width:{part.size}px;height:{part.size}px;color:{heartColors[part.tone]};--drift:{part.drift};--spin:{part.spin}deg">
          <path fill="currentColor" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      {:else}
        <i style="left:{part.left}%;{kind === 'fireflies' ? `top:${part.top}%;` : ''}animation-duration:{part.dur}s;animation-delay:{part.delay}s;--size:{part.size}px;--drift:{part.drift};--spin:{part.spin}deg;opacity:{part.opacity}"></i>
      {/if}
    {/each}
  </div>
{/if}

<style>
  .fx {
    position: absolute;
    inset: 0;
    z-index: 5;
    overflow: hidden;
    pointer-events: none;
    border-radius: inherit;
    container-type: size;
  }
  .fx i, .heart { position: absolute; top: 0; }
  .fx-snow i {
    width: var(--size);
    height: var(--size);
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.75);
    animation: fall linear infinite;
  }
  .fx-rain i {
    width: 1.5px;
    height: var(--size);
    border-radius: 2px;
    background: linear-gradient(#e7f4ff, rgba(180, 210, 255, 0));
    animation: rain linear infinite;
  }
  .fx-blossoms i, .fx-leaves i {
    width: calc(var(--size) + 5px);
    height: calc(var(--size) + 8px);
    animation: tumble linear infinite;
  }
  .fx-blossoms i { background: #f6b3cb; border-radius: 80% 0 80% 0; }
  .fx-blossoms i:nth-child(3n) { background: #f7d0dc; }
  .fx-blossoms i:nth-child(3n + 1) { background: #f48fb4; }
  .fx-leaves i { border-radius: 0 80% 0 80%; background: #e08a3c; }
  .fx-leaves i:nth-child(3n) { background: #d4533a; }
  .fx-leaves i:nth-child(3n + 1) { background: #e2b15a; }
  .fx-fireflies i {
    width: var(--size);
    height: var(--size);
    border-radius: 50%;
    background: #d6ff6b;
    box-shadow: 0 0 8px #d6ff6b;
    animation: wander ease-in-out infinite;
  }
  .heart {
    top: auto;
    bottom: 0;
    overflow: visible;
    animation: heart-rise linear infinite;
    filter: drop-shadow(0 1px 2px rgba(180, 40, 80, 0.28));
  }
  .fx-bubbles i {
    bottom: 0;
    top: auto;
    width: calc(var(--size) + 6px);
    height: calc(var(--size) + 6px);
    border-radius: 50%;
    background: transparent;
    border: 1.5px solid rgba(210, 245, 255, 0.75);
    box-shadow: inset 0 0 6px rgba(255, 255, 255, 0.25);
    animation: bubble linear infinite;
  }
  @keyframes fall {
    0% { transform: translate3d(0, -16px, 0); }
    100% { transform: translate3d(var(--drift), calc(100cqh + 20px), 0); }
  }
  @keyframes heart-rise {
    0% { transform: translate3d(0, 16px, 0) rotate(var(--spin)); opacity: 0; }
    12% { opacity: 1; }
    100% { transform: translate3d(var(--drift), calc(-100cqh - 20px), 0) rotate(calc(var(--spin) + 24deg)); opacity: 0.85; }
  }
  @keyframes rain {
    0% { transform: translate3d(0, -24px, 0); }
    100% { transform: translate3d(-14px, calc(100cqh + 24px), 0); }
  }
  @keyframes tumble {
    0% { transform: translate3d(0, -18px, 0) rotate(var(--spin)); }
    100% { transform: translate3d(var(--drift), calc(100cqh + 18px), 0) rotate(calc(var(--spin) + 220deg)); }
  }
  @keyframes bubble {
    0% { transform: translate3d(0, 12px, 0); opacity: 0; }
    18% { opacity: 0.85; }
    100% { transform: translate3d(var(--drift), calc(-100cqh - 16px), 0); opacity: 0; }
  }
  @keyframes wander {
    0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.2; }
    40% { transform: translate3d(var(--drift), -16px, 0); opacity: 1; }
    70% { transform: translate3d(calc(var(--drift) * -0.6), 12px, 0); opacity: 0.35; }
  }
  :global(html.no-motion) .fx { display: none; }
</style>
