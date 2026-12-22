<script>
  import { onMount } from 'svelte';
  import { ui, openDm } from '../state.svelte.js';
  import { t } from '../i18n.svelte.js';
  import { getApiBase } from '../api.js';
  import { saveProfileAct } from '../format.js';
  import { openAuthPage, goPath } from '../site.js';
  import { DESKTOP_VERSION } from '../desktopVersion.js';
  import Avatar from './Avatar.svelte';

  let { name = '' } = $props();
  let person = $state(null);
  let state = $state('loading');
  let busy = $state('');

  const desktop = typeof window !== 'undefined' && (!!window.nebulaDesktop || /Electron/i.test(navigator.userAgent));
  const downloadUrl = 'https://github.com/NebulaEnterprise/nebula/releases/latest/download/Nebula.exe?v=120';

  function titleFor(row) {
    if (!row) return 'Nebula';
    const shown = row.displayName || row.username || name;
    return shown + (row.username ? ' (@' + row.username + ')' : '') + ' • Nebula';
  }

  async function load() {
    const who = String(name || '').trim();
    if (!who) {
      state = 'missing';
      person = null;
      return;
    }
    state = 'loading';
    try {
      const res = await fetch(getApiBase() + '/api/public/profile/' + encodeURIComponent(who), {
        headers: {
          'ngrok-skip-browser-warning': 'true',
          'bypass-tunnel-reminder': 'true',
        },
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.user || !data.user.id) {
        person = null;
        document.title = 'Nebula';
        if (ui.me) {
          ui.profilePassed = true;
          return;
        }
        state = 'missing';
        return;
      }
      person = data.user;
      state = 'ready';
      document.title = titleFor(person);
    } catch {
      person = null;
      state = 'error';
    }
  }

  function remember(act) {
    if (!person) return;
    saveProfileAct({
      act,
      id: person.id,
      username: person.username,
      displayName: person.displayName,
      avatarUrl: person.avatarUrl,
      avatarColor: person.avatarColor,
    });
  }

  async function sendMessage() {
    if (!person || busy) return;
    busy = 'dm';
    remember('dm');
    if (!ui.me) {
      openAuthPage('login');
      busy = '';
      return;
    }
    ui.profilePassed = true;
    if (String(person.id) !== String(ui.me.id)) await openDm(person);
    busy = '';
  }

  function openInWeb() {
    if (busy) return;
    busy = 'web';
    if (person) remember('web');
    if (!ui.me) {
      openAuthPage('login');
      busy = '';
      return;
    }
    ui.profilePassed = true;
    busy = '';
  }

  function goHome() {
    goPath('/');
  }

  onMount(() => {
    return () => {
      if (document.title.includes('• Nebula')) document.title = 'Nebula';
    };
  });

  $effect(() => {
    name;
    load();
  });
</script>

<div class="share">
  <div class="sky" aria-hidden="true"><img src="./space.png?v=4" alt="" /></div>
  <header class="top">
    <button class="brand" type="button" onclick={goHome}>
      <img src="./logo.webp?v=3" alt="" />
      <strong>Nebula</strong>
    </button>
    {#if !desktop}
      <a class="get" href={downloadUrl} download="Nebula.exe">{t('Download')}</a>
    {/if}
  </header>

  <main class="stage">
    <section class="card">
      {#if state === 'loading'}
        <i class="spin" aria-hidden="true"></i>
        <p class="wait">Looking up this person</p>
      {:else if state === 'error'}
        <strong class="gone">Could not reach Nebula</strong>
        <p class="bio">Check your connection, then try again.</p>
        <button class="fill" type="button" onclick={load}>Try again</button>
        <button class="line" type="button" onclick={goHome}>Open in web</button>
      {:else if state === 'missing'}
        <strong class="gone">This user doesn't exist</strong>
        <p class="bio">That username is not on Nebula.</p>
        <button class="fill" type="button" onclick={goHome}>Open in web</button>
      {:else}
        <Avatar user={person} size={118} dot={false} />
        <h1>{person.displayName || person.username}</h1>
        <p class="handle">@{person.username}</p>
        {#if person.customStatus || person.bio}
          <p class="bio">{person.customStatus || person.bio}</p>
        {/if}
        <button class="fill" type="button" onclick={sendMessage} disabled={!!busy}>
          {t('Send message')}
        </button>
        <button class="line" type="button" onclick={openInWeb} disabled={!!busy}>
          {t('Open in web')}
        </button>
      {/if}
    </section>
  </main>
  {#if !desktop}
    <p class="foot">Windows app {DESKTOP_VERSION}</p>
  {/if}
</div>

<style>
  .share {
    position: fixed;
    inset: 0;
    z-index: 40;
    display: flex;
    flex-direction: column;
    color: #f4f5f7;
    background: #05010d;
    font-family: Outfit, Segoe UI, sans-serif;
  }
  .sky {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    background: #05010d;
  }
  .sky img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .sky::after {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse at center, transparent 0%, rgba(5, 1, 13, 0.22) 58%, rgba(5, 1, 13, 0.62) 100%);
  }
  .top, .stage, .foot { position: relative; z-index: 1; }
  .top {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-height: 48px;
    padding: 0 18px;
    background: transparent;
  }
  .brand {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
  }
  .brand img {
    width: 22px;
    height: 22px;
    display: block;
    object-fit: cover;
    filter: drop-shadow(0 0 6px color-mix(in srgb, var(--logo, var(--brand)) 95%, transparent)) drop-shadow(0 0 14px color-mix(in srgb, var(--logo, var(--brand)) 75%, transparent));
  }
  .brand strong {
    font: 650 13px/1 Outfit, sans-serif;
    letter-spacing: -0.03em;
  }
  .get {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    height: 34px;
    padding: 0 14px;
    border-radius: 8px;
    background: #7c6af7;
    color: #fff;
    font: 700 13px/1 Outfit, sans-serif;
    text-decoration: none;
  }
  .stage {
    flex: 1;
    display: grid;
    place-items: center;
    padding: 28px 16px 40px;
  }
  .card {
    width: min(392px, 100%);
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 36px 28px 28px;
    border-radius: 16px;
    background: rgba(22, 16, 36, 0.94);
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
    text-align: center;
  }
  .card :global(.avatar) {
    margin-bottom: 18px;
    box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.04);
  }
  h1 {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.03em;
    line-height: 1.15;
    word-break: break-word;
  }
  .handle, .bio, .wait, .gone {
    margin: 8px 0 0;
    color: #9aa0b4;
    font-size: 15px;
  }
  .gone {
    display: block;
    color: #f4f5f7;
    font-size: 22px;
    font-weight: 700;
  }
  .bio {
    max-width: 28ch;
    line-height: 1.4;
  }
  .fill, .line {
    width: 100%;
    margin-top: 12px;
    height: 46px;
    border-radius: 11px;
    font: 700 15px Outfit, sans-serif;
    cursor: pointer;
  }
  .fill {
    margin-top: 22px;
    border: 0;
    background: #7c6af7;
    color: #fff;
  }
  .fill:disabled, .line:disabled { opacity: 0.6; cursor: default; }
  .line {
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: transparent;
    color: #f4f5f7;
  }
  .spin {
    width: 28px;
    height: 28px;
    margin: 24px 0 8px;
    border: 3px solid rgba(255, 255, 255, 0.12);
    border-top-color: #c4b5fd;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  .foot {
    margin: 0;
    padding: 0 16px 16px;
    color: #6f7384;
    font-size: 12px;
    text-align: center;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (max-width: 520px) {
    .card { padding: 28px 20px 22px; }
    h1 { font-size: 22px; }
  }
</style>
