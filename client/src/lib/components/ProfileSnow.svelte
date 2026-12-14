<script>
  const flakes = Array.from({ length: 36 }, (_, i) => ({
    left: (i * 17 + 3) % 100,
    delay: -((i * 0.41) % 9),
    dur: 5.5 + (i % 8) * 0.65,
    size: 2 + (i % 5),
    opacity: 0.45 + (i % 6) * 0.09,
    drift: ((i % 2 === 0 ? 1 : -1) * (6 + (i % 7) * 3)) + 'px',
  }));
</script>

<div class="profile-snow" aria-hidden="true">
  {#each flakes as flake}
    <i style="left:{flake.left}%;animation-duration:{flake.dur}s;animation-delay:{flake.delay}s;width:{flake.size}px;height:{flake.size}px;opacity:{flake.opacity};--drift:{flake.drift}"></i>
  {/each}
</div>

<style>
  .profile-snow {
    position: absolute;
    inset: 0;
    z-index: 5;
    overflow: hidden;
    pointer-events: none;
    border-radius: inherit;
    container-type: size;
  }
  .profile-snow i {
    position: absolute;
    top: 0;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 0 6px rgba(255, 255, 255, 0.75);
    animation-name: profile-snow-fall;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
  }
  @keyframes profile-snow-fall {
    0% { transform: translate3d(0, -16px, 0); }
    100% { transform: translate3d(var(--drift), calc(100cqh + 20px), 0); }
  }
  :global(html.no-motion) .profile-snow { display: none; }
</style>
