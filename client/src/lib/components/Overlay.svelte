<script>
  import { onMount } from 'svelte';
  import { MapPin, Check } from '@lucide/svelte';
  import { ui } from '../state.svelte.js';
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
    overlayScale: 1,
    overlayColor: '#a855f7',
  });
  const swatches = ['#a855f7', '#ec4899', '#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#e5e7eb'];
  let ready = $state(false);
  let capable = $state(false);
  let installed = $state('');

  onMount(async () => {
    if (!desk || typeof desk.settings !== 'function') return;
    try {
      const saved = await desk.settings();
      settings = { ...settings, ...saved };
      if (typeof saved.overlayScale !== 'number') settings.overlayScale = saved.overlayCompact ? 0.75 : 1;
      if (!/^#[0-9a-fA-F]{6}$/.test(String(saved.overlayColor || ''))) settings.overlayColor = '#a855f7';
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
      const next = await desk.setSetting(key, value);
      settings = { ...settings, ...next };
      if (key === 'overlayScale' && typeof next.overlayScale !== 'number') settings.overlayScale = value;
      if (key === 'overlayColor' && !/^#[0-9a-fA-F]{6}$/.test(String(next.overlayColor || ''))) settings.overlayColor = value;
    } catch (_) {
      settings = { ...settings, [key]: previous };
    }
  }

  const sample = [
    { name: 'Alex', speaking: true, color: '#7c5cfc' },
    { name: 'Mina', muted: true, color: '#db2777' },
    { name: 'Kai', deafened: true, color: '#5b21b6' },
  ];

  const livePeople = $derived.by(() => {
    const voice = ui.voice;
    const room = voice && voice.channelId ? ui.voiceRooms?.[voice.channelId] : null;
    if (!voice || !Array.isArray(room) || !room.length) return null;
    return room.slice(0, 3).map((person) => ({
      name: person.displayName || person.username || 'Someone',
      speaking: !!person.speaking,
      muted: !!person.muted,
      deafened: !!person.deafened,
      color: person.avatarColor || '#7c5cfc',
      avatar: person.avatarUrl || '',
    }));
  });

  const people = $derived(livePeople || sample);
  const corner = $derived(['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(settings.overlayCorner) ? settings.overlayCorner : 'top-left');
  const scale = $derived.by(() => {
    const n = Number(settings.overlayScale);
    if (!Number.isFinite(n)) return 1;
    return Math.min(1.25, Math.max(0.5, n));
  });
  const origin = $derived(corner.endsWith('right') ? (corner.startsWith('bottom') ? 'bottom right' : 'top right') : (corner.startsWith('bottom') ? 'bottom left' : 'top left'));
  const accent = $derived(/^#[0-9a-fA-F]{6}$/.test(String(settings.overlayColor || '')) ? String(settings.overlayColor).toLowerCase() : '#a855f7');
  function tint(hex, alpha) {
    const n = parseInt(String(hex).slice(1), 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }
</script>

<div class="overlay-page" style:--accent={accent} style:--line={tint(accent, 0.78)} style:--glow={tint(accent, 0.5)} style:--soft={tint(accent, 0.35)}>
  <p class="lead">Customize your in-game overlay experience.</p>
  <div class="stage" class:dimmed={!settings.gameOverlay}>
    <div class="hud {corner}" style:transform="scale({scale})" style:transform-origin={origin}>
      <div class="pill head">
        <span class="badge" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2"/><path d="M16 13.5a4.5 4.5 0 0 1 5 4.5"/></svg>
        </span>
        <b>In Call</b>
      </div>
      {#each people as person, index (`${person.name}-${index}`)}
        <div class="pill person">
          <span class="face" style:background={person.color}>
            {person.name.slice(0, 1).toUpperCase()}
            {#if person.avatar}<img src={person.avatar} alt="" onerror={(event) => event.currentTarget.remove()} />{/if}
          </span>
          <span class="name">{person.name}</span>
          <span class="mark">
            {#if person.deafened}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 13a8 8 0 0 1 16 0"/><rect x="3" y="13" width="4" height="7" rx="1"/><rect x="17" y="13" width="4" height="7" rx="1"/><path d="M4 4l16 16"/></svg>
            {:else if person.muted}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 9 5"/><path d="M4 4l16 16"/></svg>
            {:else if settings.overlaySpeaking !== false && person.speaking}
              <span class="bars"><i></i><i></i><i></i><i></i></span>
            {/if}
          </span>
        </div>
      {/each}
    </div>
    <p class="stage-note">
      {#if !settings.gameOverlay}
        Voice Chat Overlay is off, so this stays hidden over a game.
      {:else if settings.overlayHideAlone && !livePeople}
        Hidden until you join a call. This is the list players see.
      {:else if livePeople}
        Your call, in the {corners.find((row) => row[0] === corner)?.[1] || 'corner'} of the screen.
      {:else}
        Preview. It sits in the {corners.find((row) => row[0] === corner)?.[1] || 'corner'} while you play.
      {/if}
    </p>
  </div>
  {#if desk && ready && !capable}
    <p class="need">Download desktop {DESKTOP_VERSION} to use this overlay. You're on {installed || 'an older copy'}.</p>
  {:else if installed && versionBehind(installed)}
    <p class="need">Version {DESKTOP_VERSION} is ready. Download it from the Nebula home page.</p>
  {/if}

  <div class="size">
    <div>
      <strong>Size</strong>
      <em>Drag left to make the overlay smaller.</em>
    </div>
    <div class="size-control">
      <span>Small</span>
      <input type="range" min="0.5" max="1.25" step="0.05" value={scale} disabled={!capable} aria-label="Overlay size" oninput={(event) => save('overlayScale', Number(event.currentTarget.value))} />
      <span>Large</span>
      <b>{Math.round(scale * 100)}%</b>
    </div>
  </div>

  <div class="size">
    <div>
      <strong>Color</strong>
      <em>Changes the glow around the call list.</em>
    </div>
    <div class="swatches">
      {#each swatches as hex}
        <button type="button" class="swatch" style:background={hex} class:on={accent === hex} aria-label={hex} disabled={!capable} onclick={() => save('overlayColor', hex)}></button>
      {/each}
      <label class="swatch custom">
        <input type="color" value={accent} aria-label="Custom overlay color" disabled={!capable} oninput={(event) => save('overlayColor', event.currentTarget.value)} />
      </label>
    </div>
  </div>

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
  <p class="foot">Press Shift+F1 in a game to show or hide it. A game in exclusive fullscreen can cover it.</p>
</div>

<style>
  .overlay-page { max-width: 720px; display: flex; flex-direction: column; gap: 14px; }
  .stage {
    position: relative; height: 300px; border-radius: 18px; overflow: hidden;
    background:
      radial-gradient(circle at 72% 38%, rgba(88, 28, 135, 0.38), transparent 52%),
      linear-gradient(180deg, #161022, #07060d);
    border: 1px solid rgba(196, 140, 255, 0.22);
  }
  .stage.dimmed .hud { opacity: 0.38; }
  .hud { position: absolute; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; }
  .hud.top-left { top: 16px; left: 16px; }
  .hud.top-right { top: 16px; right: 16px; align-items: flex-end; }
  .hud.bottom-left { bottom: 42px; left: 16px; }
  .hud.bottom-right { bottom: 42px; right: 16px; align-items: flex-end; }
  .pill {
    display: flex; align-items: center; gap: 10px;
    background: rgba(34, 18, 58, 0.92);
    border: 1.5px solid var(--line, rgba(196, 140, 255, 0.72));
    box-shadow: 0 0 18px var(--glow, rgba(168, 85, 247, 0.45));
  }
  .head { height: 34px; padding: 0 14px 0 6px; border-radius: 999px; }
  .badge {
    width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center;
    background: var(--soft, rgba(168, 85, 247, 0.35)); color: #fff;
  }
  .head b { font-size: 14px; }
  .head span { color: #d8b4fe; font-size: 14px; font-weight: 650; }
  .person { width: 248px; height: 52px; padding: 0 12px 0 6px; border-radius: 18px; box-sizing: border-box; }
  .face {
    width: 40px; height: 40px; border-radius: 50%; flex: 0 0 40px; position: relative;
    display: grid; place-items: center; overflow: hidden; color: white; font-weight: 800;
    box-shadow: 0 0 0 2px rgba(216, 180, 254, 0.55);
  }
  .face img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .name { flex: 1; min-width: 0; font-size: 16px; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mark { width: 28px; height: 28px; display: grid; place-items: center; color: var(--accent, #f0abfc); }
  .bars { display: flex; align-items: flex-end; gap: 2px; height: 16px; }
  .bars i { width: 3px; border-radius: 99px; background: linear-gradient(#fff, var(--accent, #a855f7)); animation: talk 0.8s ease-in-out infinite; }
  .bars i:nth-child(1) { height: 6px; }
  .bars i:nth-child(2) { height: 14px; animation-delay: 0.15s; }
  .bars i:nth-child(3) { height: 9px; animation-delay: 0.3s; }
  .bars i:nth-child(4) { height: 12px; animation-delay: 0.08s; }
  .compact .head { height: 28px; }
  .compact .head b, .compact .head span { font-size: 12px; }
  .compact .person { width: 196px; height: 40px; }
  .compact .face { width: 30px; height: 30px; flex-basis: 30px; font-size: 13px; }
  .compact .name { font-size: 13px; }
  .stage-note {
    position: absolute; left: 16px; right: 16px; bottom: 10px; margin: 0;
    color: #c4b5fd; font-size: 12px;
  }
  @keyframes talk { 50% { transform: scaleY(0.45); } }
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
  .size {
    background: rgba(42, 22, 72, 0.55); border: 1px solid rgba(196, 140, 255, 0.18);
    border-radius: 16px; padding: 14px 16px;
  }
  .size strong { font-size: 15px; }
  .size em { display: block; margin: 4px 0 0; color: var(--muted, #b7a8d4); font-style: normal; font-size: 13px; }
  .size-control { display: flex; align-items: center; gap: 10px; margin-top: 12px; color: #ddd4ee; font-size: 12px; font-weight: 650; }
  .size-control input { flex: 1; accent-color: #a855f7; }
  .size-control b { min-width: 44px; text-align: right; font-size: 14px; }
  .swatches { display: flex; align-items: center; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
  .swatch {
    width: 28px; height: 28px; border-radius: 50%; border: 2px solid transparent; padding: 0; cursor: pointer;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.25);
  }
  .swatch.on { border-color: #fff; }
  .swatch:disabled { cursor: default; }
  .swatch.custom { display: grid; place-items: center; overflow: hidden; background: conic-gradient(#f43f5e, #f59e0b, #22c55e, #3b82f6, #a855f7, #f43f5e); }
  .swatch.custom input { width: 28px; height: 28px; border: 0; padding: 0; background: transparent; cursor: pointer; opacity: 0; }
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
