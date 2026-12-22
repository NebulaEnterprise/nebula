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
  <div class="paper" aria-hidden="true"></div>
  <header class="top">
    <button class="brand" type="button" onclick={goHome}>
      <img src="./logo.webp?v=3" alt="" />
      Nebula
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
    background: #0b0714;
    font-family: Outfit, Segoe UI, sans-serif;
  }
  .paper {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0.55;
    background-color: #090611;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220' viewBox='0 0 220 220'><g fill='none' stroke='%23c4a574' stroke-width='1.15' opacity='0.55'><circle cx='28' cy='34' r='9'/><circle cx='28' cy='34' r='3'/><path d='M18 34h-8M38 34h8M28 24v-8M28 44v8'/><path d='M92 18l3 8h9l-7 5 3 8-8-5-8 5 3-8-7-5h9z'/><path d='M168 46c8 0 14 8 12 16-6 2-10-1-12-6-2 5-7 8-13 6 1-8 5-16 13-16z'/><circle cx='54' cy='118' r='11'/><path d='M43 118h-7M65 118h7M54 107v-7M54 129v7'/><circle cx='196' cy='92' r='6'/><path d='M130 96c12 0 18 14 10 22-9 3-16-4-16-12 0 8-6 16-16 12-7-8-1-22 10-22 4 0 8 2 12 0z'/><path d='M24 176l2 6h7l-5 4 2 6-6-4-6 4 2-6-5-4h7z'/><circle cx='108' cy='168' r='8'/><circle cx='108' cy='168' r='3'/><path d='M178 158c10 4 12 16 4 22-8 2-14-4-14-11 0 6-7 12-14 9-6-8 1-18 10-20 5-1 9 0 14 0z'/><path d='M150 198l12-4-4 12'/><path d='M70 54c6-8 16-6 18 2'/><path d='M200 150l8 3'/></g></svg>");
    background-size: 220px 220px;
  }
  .top, .stage, .foot { position: relative; z-index: 1; }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 56px;
    padding: 0 18px;
    background: rgba(12, 8, 22, 0.92);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: 700 18px/1 Outfit, sans-serif;
    cursor: pointer;
  }
  .brand img {
    width: 32px;
    height: 32px;
    border-radius: 9px;
    object-fit: cover;
  }
  .get {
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
