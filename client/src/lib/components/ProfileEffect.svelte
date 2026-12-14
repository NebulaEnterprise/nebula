<script>
  let { kind = '' } = $props();

  const counts = {
    snow: 32,
    rain: 40,
    blossoms: 16,
    fireflies: 14,
    hearts: 14,
    sparkles: 18,
    bubbles: 12,
    leaves: 14,
    stars: 16,
  };

  function partsFor(name) {
    const count = counts[name] || 0;
    return Array.from({ length: count }, (_, i) => {
      const left = (i * 17 + 5) % 100;
      const top = (i * 23 + 8) % 100;
      const delay = -((i * 0.41) % 11);
      const drift = ((i % 2 === 0 ? 1 : -1) * (6 + (i % 7) * 3)) + 'px';
      const size = name === 'rain' ? 12 + (i % 5) * 3 : 3 + (i % 5);
      const dur = name === 'rain' ? 0.9 + (i % 5) * 0.18 : name === 'fireflies' || name === 'sparkles' ? 2.4 + (i % 5) * 0.45 : 6 + (i % 8) * 0.7;
      const opacity = 0.4 + (i % 6) * 0.09;
      const spin = (i * 37) % 360;
      const tone = i % 3;
      return { left, top, delay, drift, size, dur, opacity, spin, tone };
    });
  }

  const parts = $derived(partsFor(kind));
</script>

{#if counts[kind] || kind === 'lightning'}
  <div class="fx fx-{kind}" aria-hidden="true">
    {#if kind === 'lightning'}
      <b class="flash"></b>
      <b class="bolt" style="left:24%"></b>
      <b class="bolt late" style="left:67%"></b>
    {:else}
      {#each parts as part}
        <i style="left:{part.left}%;{kind === 'fireflies' || kind === 'sparkles' || kind === 'stars' ? `top:${part.top}%;` : ''}animation-duration:{part.dur}s;animation-delay:{part.delay}s;--size:{part.size}px;--drift:{part.drift};--spin:{part.spin}deg;opacity:{part.opacity}"></i>
      {/each}
    {/if}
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
  .fx i, .bolt, .flash { position: absolute; }
  .fx-snow i, .fx-stars i, .fx-sparkles i {
    width: var(--size);
    height: var(--size);
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.75);
  }
  .fx-snow i {
    top: 0;
    animation: fall linear infinite;
  }
  .fx-rain i {
    top: 0;
    width: 1.5px;
    height: var(--size);
    border-radius: 2px;
    background: linear-gradient(#e7f4ff, rgba(180, 210, 255, 0));
    animation: rain linear infinite;
  }
  .fx-blossoms i, .fx-leaves i {
    top: 0;
    width: calc(var(--size) + 5px);
    height: calc(var(--size) + 8px);
    animation: tumble linear infinite;
  }
  .fx-blossoms i {
    background: #f6b3cb;
    border-radius: 80% 0 80% 0;
  }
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
  .fx-hearts i {
    top: auto;
    bottom: 0;
    width: calc(var(--size) + 4px);
    height: calc(var(--size) + 4px);
    background: #ff7aa8;
    transform: rotate(45deg);
    animation: rise linear infinite;
  }
  .fx-hearts i::before, .fx-hearts i::after {
    content: '';
    position: absolute;
    width: 100%;
    height: 100%;
    background: inherit;
    border-radius: 50%;
  }
  .fx-hearts i::before { left: -50%; }
  .fx-hearts i::after { top: -50%; }
  .fx-sparkles i {
    animation: twinkle ease-in-out infinite;
    clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
    border-radius: 0;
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
  .fx-stars i {
    animation: drift linear infinite, twinkle ease-in-out infinite;
    clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);
    border-radius: 0;
  }
  .flash {
    inset: 0;
    background: transparent;
    animation: flash 6.4s linear infinite;
  }
  .bolt {
    top: -4%;
    width: 18px;
    height: 42%;
    background: linear-gradient(#fff, #d7e6ff);
    clip-path: polygon(45% 0, 8% 46%, 40% 46%, 18% 100%, 92% 38%, 56% 38%);
    filter: drop-shadow(0 0 8px rgba(220, 235, 255, 0.9));
    opacity: 0;
    animation: bolt 6.4s linear infinite;
  }
  .bolt.late { animation-delay: -3.1s; height: 34%; }
  @keyframes fall {
    0% { transform: translate3d(0, -16px, 0); }
    100% { transform: translate3d(var(--drift), calc(100cqh + 20px), 0); }
  }
  @keyframes rain {
    0% { transform: translate3d(0, -24px, 0); }
    100% { transform: translate3d(-14px, calc(100cqh + 24px), 0); }
  }
  @keyframes tumble {
    0% { transform: translate3d(0, -18px, 0) rotate(var(--spin)); }
    100% { transform: translate3d(var(--drift), calc(100cqh + 18px), 0) rotate(calc(var(--spin) + 220deg)); }
  }
  @keyframes rise {
    0% { transform: translate3d(0, 12px, 0) rotate(45deg); opacity: 0; }
    15% { opacity: 0.9; }
    100% { transform: translate3d(var(--drift), calc(-100cqh - 16px), 0) rotate(45deg); opacity: 0; }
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
  @keyframes drift {
    0% { transform: translate3d(0, 0, 0); }
    100% { transform: translate3d(var(--drift), -28px, 0); }
  }
  @keyframes twinkle {
    0%, 100% { opacity: 0.15; }
    50% { opacity: 1; }
  }
  @keyframes flash {
    0%, 8%, 16%, 100% { background: transparent; }
    9% { background: rgba(236, 244, 255, 0.28); }
    12% { background: rgba(236, 244, 255, 0.08); }
  }
  @keyframes bolt {
    0%, 8%, 14%, 100% { opacity: 0; }
    9%, 12% { opacity: 1; }
  }
  :global(html.no-motion) .fx { display: none; }
</style>
