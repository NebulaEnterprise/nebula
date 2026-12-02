<script>
  import { onMount } from 'svelte';
  import { MapPin, Check } from '@lucide/svelte';
  import { DESKTOP_VERSION, versionBehind } from '../desktopVersion.js';

  const desk = typeof window !== 'undefined' ? window.nebulaDesktop : null;
  const corners = [
    ['top-left', 'Top Left'],
    ['top-right', 'Top Right'],
    ['bottom-left', 'Bottom Left'],
    ['bottom-right', 'Bottom Right'],
  ];
  let settings = $state({
    gameOverlay: true,
    overlayCorner: 'top-left',
    overlayHideAlone: false,
    overlaySpeaking: true,
    overlayCompact: false,
  });
  let ready = $state(false);
  let capable = $state(false);
  let installed = $state('');

  onMount(async () => {
    if (!desk || typeof desk.settings !== 'function') return;
    try {
      const saved = await desk.settings();
      settings = { ...settings, ...saved };
      capable = typeof saved.overlayCorner === 'string';
    } catch (_) {}
    if (typeof desk.version === 'function') {
      try { installed = String(await desk.version() || '').trim(); } catch (_) {}
    }
    ready = true;
  });

  async function save(key, value) {
    const previous = settings[key];
    settings = { ...settings, [key]: value };
    if (!desk || typeof desk.setSetting !== 'function') return;
    try {
      settings = { ...settings, ...(await desk.setSetting(key, value)) };
    } catch (_) {
      settings = { ...settings, [key]: previous };
    }
  }
</script>

<div class="overlay-page">
  <p class="lead">Customize your in-game overlay experience.</p>
  {#if desk && ready && !capable}
    <p class="need">Download desktop {DESKTOP_VERSION} to use this overlay. You're on {installed || 'an older copy'}.</p>
  {:else if installed && versionBehind(installed)}
    <p class="need">Version {DESKTOP_VERSION} is ready. Download it from the Nebula home page.</p>
  {/if}

  <div class="row top">
    <div>
      <strong>Voice Chat Overlay</strong>
      <em>Shows users who are in call while you play.</em>
    </div>
    <button type="button" class="switch" class:on={!!settings.gameOverlay} aria-pressed={!!settings.gameOverlay} disabled={!capable} onclick={() => save('gameOverlay', !settings.gameOverlay)}><i></i></button>
  </div>

  <div class="position">
    <div class="pos-label"><MapPin size={16} /> <span>Position</span></div>
    <p>Pinned. Choose where the overlay should appear.</p>
    <div class="spots">
      {#each corners as [id, label]}
        <button type="button" class="spot {id}" class:on={settings.overlayCorner === id} disabled={!capable} onclick={() => save('overlayCorner', id)}>
          {#if settings.overlayCorner === id}<span class="tick"><Check size={12} strokeWidth={3} /></span>{/if}
          <span class="mini"></span>
          {label}
        </button>
      {/each}
    </div>
  </div>

  <div class="row">
    <div>
      <strong>Hide when alone</strong>
      <em>Only show the overlay when you are in a call.</em>
    </div>
    <button type="button" class="switch" class:on={!!settings.overlayHideAlone} aria-pressed={!!settings.overlayHideAlone} disabled={!capable} onclick={() => save('overlayHideAlone', !settings.overlayHideAlone)}><i></i></button>
  </div>
  <div class="row">
    <div>
      <strong>Show Speaking Indicator</strong>
      <em>Highlight who is currently speaking.</em>
    </div>
    <button type="button" class="switch" class:on={settings.overlaySpeaking !== false} aria-pressed={settings.overlaySpeaking !== false} disabled={!capable} onclick={() => save('overlaySpeaking', !(settings.overlaySpeaking !== false))}><i></i></button>
  </div>
  <div class="row">
    <div>
      <strong>Compact Mode</strong>
      <em>Use a smaller, minimal design.</em>
    </div>
    <button type="button" class="switch" class:on={!!settings.overlayCompact} aria-pressed={!!settings.overlayCompact} disabled={!capable} onclick={() => save('overlayCompact', !settings.overlayCompact)}><i></i></button>
  </div>
  <p class="foot">Press Shift+F1 in a game to show or hide it. A game in exclusive fullscreen can cover it.</p>
</div>

<style>
  .overlay-page { max-width: 640px; display: flex; flex-direction: column; gap: 14px; }
  .lead, .foot, .need { margin: 0; color: var(--muted, #a99bc4); font-size: 14px; }
  .need { color: #e9d5ff; }
  .row, .position {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    background: rgba(42, 22, 72, 0.55); border: 1px solid rgba(196, 140, 255, 0.18);
    border-radius: 16px; padding: 14px 16px;
  }
  .position { display: block; }
  .row strong, .pos-label { display: flex; align-items: center; gap: 8px; font-size: 15px; }
  .row em, .position p { display: block; margin: 4px 0 0; color: var(--muted, #b7a8d4); font-style: normal; font-size: 13px; }
  .pos-label { color: #e9d5ff; font-weight: 700; }
  .spots { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 12px; }
  .spot {
    position: relative; border: 1px solid rgba(255,255,255,0.08); background: rgba(18, 10, 32, 0.72);
    border-radius: 14px; min-height: 92px; color: #ddd4ee; cursor: pointer; font: inherit; font-size: 12px; font-weight: 650;
  }
  .spot.on { border-color: #c084fc; box-shadow: 0 0 0 1px #c084fc, 0 0 18px rgba(168, 85, 247, 0.45); }
  .spot:disabled { cursor: default; opacity: 0.7; }
  .tick {
    position: absolute; top: 8px; right: 8px; width: 18px; height: 18px; border-radius: 50%;
    display: grid; place-items: center; background: #a855f7; color: white;
  }
  .mini {
    position: absolute; width: 28px; height: 16px; border-radius: 5px;
    background: linear-gradient(#d8b4fe, #7c3aed); box-shadow: 0 0 8px rgba(168, 85, 247, 0.8);
  }
  .top-left .mini { top: 14px; left: 12px; }
  .top-right .mini { top: 14px; right: 12px; }
  .bottom-left .mini { bottom: 28px; left: 12px; }
  .bottom-right .mini { bottom: 28px; right: 12px; }
  @media (max-width: 720px) {
    .spots { grid-template-columns: repeat(2, 1fr); }
  }
</style>
