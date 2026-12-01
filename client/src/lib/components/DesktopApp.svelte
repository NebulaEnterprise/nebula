<script>
  import { onMount } from 'svelte';
  import { DESKTOP_VERSION, versionBehind } from '../desktopVersion.js';

  const desk = typeof window !== 'undefined' ? window.nebulaDesktop : null;
  let settings = $state({
    startWithWindows: false,
    startInTray: false,
    closeToTray: true,
    hardwareAcceleration: true,
    showPlaying: false,
    slideNotifications: true,
    gameOverlay: true,
  });
  let ready = $state(false);
  let installed = $state('');

  const rows = [
    { group: 'Starting and closing', id: 'startWithWindows', title: 'Start with Windows', text: 'Nebula opens when you log in.' },
    { id: 'startInTray', title: 'Start in the tray', text: 'When it starts with Windows, stay out of the way until you open it.' },
    { id: 'closeToTray', title: 'Keep running in the tray when I close the window', text: 'Calls and notifications keep working. Off: closing the window quits Nebula.' },
    { group: 'Performance', id: 'hardwareAcceleration', title: 'Hardware acceleration', text: 'Uses your graphics card to draw Nebula. Turn off if you see black boxes or stutter in a game. Takes effect after you quit and open Nebula again.' },
    { group: 'Playing', id: 'showPlaying', title: 'Show what I’m playing', text: 'Off unless you turn it on. When on, the app checks which programs are running every 20 seconds to spot games, and friends and servers see “Playing …”. Only the game’s name leaves this computer.' },
    { id: 'gameOverlay', title: 'Game overlay', text: 'Shows your voice channel, friends, and chat over a game. Press Shift+F1 to show or hide it. A game in exclusive fullscreen can cover this panel.' },
    { group: 'Notifications', id: 'slideNotifications', title: 'Slide-in notifications', text: 'A card slides in from the corner with the person’s name and the message, like Telegram. Turn this off to use the Windows notification instead.' },
  ];

  onMount(async () => {
    if (!desk || typeof desk.settings !== 'function') return;
    try {
      settings = { ...settings, ...(await desk.settings()) };
    } catch (_) {}
    if (typeof desk.version === 'function') {
      try {
        const reported = await desk.version();
        installed = String(reported || '').trim();
      } catch (_) {}
    }
    ready = true;
  });

  async function toggle(id) {
    const next = !settings[id];
    settings = { ...settings, [id]: next };
    if (!desk || typeof desk.setSetting !== 'function') return;
    try {
      settings = { ...settings, ...(await desk.setSetting(id, next)) };
    } catch (_) {
      settings = { ...settings, [id]: !next };
    }
  }

  function previewSlide() {
    if (!desk || typeof desk.slideNotice !== 'function') return;
    desk.slideNotice({ title: 'Alex', body: 'The card slides in like this when someone messages you.', preview: true });
  }

  function previewOverlay() {
    if (!desk || typeof desk.previewOverlay !== 'function') return;
    desk.previewOverlay();
  }
</script>

<div class="sound-page">
  <p class="sound-kicker">Version</p>
  <div class="sound-row">
    <div class="copy">
      {#if installed}
        <strong>You're on {installed}</strong>
        {#if versionBehind(installed)}
          <em>Version {DESKTOP_VERSION} is ready. Download it from the Nebula home page.</em>
        {:else}
          <em>This is the current desktop app.</em>
        {/if}
      {:else}
        <strong>Version not reported</strong>
        <em>This copy is older than {DESKTOP_VERSION}. Download the update from the home page.</em>
      {/if}
    </div>
  </div>
  <p class="hint">These are saved on this computer by the Nebula app.</p>
  {#if desk && typeof desk.settings !== 'function'}
    <p class="hint">Update the Nebula desktop app to change these.</p>
  {/if}
  {#each rows as row}
    {#if row.group}<p class="sound-kicker">{row.group}</p>{/if}
    <div class="sound-row">
      <div class="copy">
        <strong>{row.title}</strong>
        <em>{row.text}</em>
        {#if row.id === 'slideNotifications'}
          {#if desk && typeof desk.slideNotice === 'function'}
            <button type="button" class="slide-preview" onclick={previewSlide}>Preview</button>
          {:else if desk}
            <em>Update the Nebula desktop app to use this.</em>
          {/if}
        {/if}
        {#if row.id === 'gameOverlay'}
          {#if desk && typeof desk.previewOverlay === 'function'}
            <button type="button" class="slide-preview" onclick={previewOverlay}>Preview</button>
          {:else if desk}
            <em>Update the Nebula desktop app to use this.</em>
          {/if}
        {/if}
      </div>
      <button type="button" class="switch green" class:on={!!settings[row.id]} aria-pressed={!!settings[row.id]} disabled={(!!desk && typeof desk.settings === 'function' && !ready) || (row.id === 'slideNotifications' && !!desk && typeof desk.slideNotice !== 'function') || (row.id === 'gameOverlay' && !!desk && typeof desk.previewOverlay !== 'function')} onclick={() => toggle(row.id)}><i></i></button>
    </div>
  {/each}
</div>

<style>
  .slide-preview { margin-top: 8px; border: 0; background: #7c4dff; color: #fff; border-radius: 999px; padding: 6px 12px; font: inherit; font-size: 13px; font-weight: 700; cursor: pointer; }
  .slide-preview:hover { filter: brightness(1.08); }
</style>
