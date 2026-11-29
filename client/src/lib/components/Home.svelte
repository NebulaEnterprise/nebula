<script>
  import { onMount } from 'svelte';
  import { ArrowRight, Code2, Download, Home as HomeIcon, Moon, Sun } from '@lucide/svelte';
  import { ui } from '../state.svelte.js';
  import { t } from '../i18n.svelte.js';
  import { getApiBase } from '../api.js';
  import DeveloperDocs from './DeveloperDocs.svelte';
  import Legal from './Legal.svelte';
  import { legalPageFromPath } from '../legal.js';

  let theme = $state(localStorage.getItem('nebula-home-theme') === 'light' ? 'light' : 'dark');
  let docs = $state(false);
  let legal = $state('');
  let online = $state(null);
  let onlineState = $state('loading');
  let newsEmail = $state('');
  let newsNote = $state('');

  const desktop = typeof window !== 'undefined' && (!!window.nebulaDesktop || /Electron/i.test(navigator.userAgent));
  const downloadUrl = 'https://github.com/NebulaEnterprise/nebula/releases/latest/download/Nebula.exe';

  function toggleTheme() {
    theme = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('nebula-home-theme', theme);
  }

  function openAuth(mode) {
    ui.auth = mode;
    ui.authError = '';
    ui.authOk = '';
    ui.mfa = null;
    ui.pending = null;
    ui.authGate = true;
  }

  function toTop() {
    document.querySelector('.home')?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function readPath() {
    const path = location.pathname.replace(/\/+$/, '');
    const nextDocs = new URLSearchParams(location.search).get('docs') === '1' || path.endsWith('/developers');
    docs = nextDocs;
    legal = nextDocs ? '' : legalPageFromPath(path);
  }

  function goHome() {
    docs = false;
    legal = '';
    const path = location.pathname.replace(/\/+$/, '');
    if (path && path !== '/') {
      history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    toTop();
  }

  function openLegal(event, id) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    docs = false;
    legal = id;
    const next = '/' + id;
    if (location.pathname.replace(/\/+$/, '') !== next) history.pushState({}, '', next);
    toTop();
  }

  function openDocs() {
    docs = true;
    legal = '';
    requestAnimationFrame(() => document.querySelector('.home')?.scrollTo({ top: 0 }));
  }

  function subscribe(event) {
    event.preventDefault();
    const addr = newsEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) {
      newsNote = 'Enter an email address.';
      return;
    }
    newsNote = 'Email nebulasmtp@gmail.com from that address and Nebula will write back.';
  }

  async function loadOnline() {
    try {
      const res = await fetch(`${getApiBase()}/api/online`, {
        headers: {
          'ngrok-skip-browser-warning': 'true',
          'bypass-tunnel-reminder': 'true',
        },
        cache: 'no-store',
      });
      const data = await res.json().catch(() => ({}));
      const count = Number(data.online);
      if (!res.ok || !Number.isFinite(count)) {
        onlineState = 'error';
        return;
      }
      online = count;
      onlineState = 'ready';
    } catch {
      onlineState = 'error';
    }
  }

  onMount(() => {
    readPath();
    window.addEventListener('popstate', readPath);
    loadOnline();
    const timer = setInterval(loadOnline, 60000);
    return () => {
      clearInterval(timer);
      window.removeEventListener('popstate', readPath);
    };
  });
</script>

<div class="home" class:light={theme === 'light'}>
  <div class="sky" aria-hidden="true"></div>
  <header class="bar">
    <button class="logo" type="button" onclick={goHome}>
      <img class="gem" src="./logo.webp?v=3" alt="" />
      Nebula
    </button>
    <nav class="nav" aria-label="Site">
      <button type="button" class:on={!docs && !legal} onclick={goHome}><HomeIcon size={14} /> {t('Home')}</button>
      {#if !desktop}
        <a href={downloadUrl} download="Nebula.exe"><Download size={14} /> {t('Download')}</a>
      {/if}
      <button type="button" class:on={docs} onclick={openDocs}><Code2 size={14} /> {t('Developers')}</button>
    </nav>
    <div class="tools">
      <button class="theme" type="button" onclick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}>
        {#if theme === 'dark'}
          <Sun size={16} />
        {:else}
          <Moon size={16} />
        {/if}
      </button>
      {#if ui.me}
        <button class="login" type="button" onclick={goHome}>Open Nebula <ArrowRight size={15} /></button>
      {:else}
        <button class="signup" type="button" onclick={() => openAuth('register')}>{t('Sign up')}</button>
        <button class="login" type="button" onclick={() => openAuth('login')}>{t('Login')} <ArrowRight size={15} /></button>
      {/if}
    </div>
  </header>

  {#if docs}
    <section class="home-docs">
      <DeveloperDocs onback={goHome} />
    </section>
  {:else if legal}
    <section class="home-docs">
      <Legal id={legal} />
    </section>
  {:else}
    <section class="hero">
      <img class="heroine" src="./home/heroine.png?v=1" alt="" />
      <div class="copy">
        <p class="pill"><span class="dot"></span> {t('The next generation chat platform')}</p>
        <h1>{t('Connect beyond')}<br /><em>{t('the stars.')}</em></h1>
        <p class="lead">Nebula is a fast, secure, and beautiful platform to chat, share, and build with your community.</p>
        <div class="actions">
          {#if !desktop}
            <a class="cta" href={downloadUrl} download="Nebula.exe"><Download size={15} /> {t('Download')} <ArrowRight size={15} /></a>
          {/if}
          <button class="ghost" type="button" onclick={() => openAuth('register')}>Join Community</button>
        </div>
        <p class="live">
          <span class="faces" aria-hidden="true"><i></i><i></i><i></i></span>
          {#if onlineState === 'ready'}
            <strong>{online.toLocaleString()}+</strong> online
          {:else if onlineState === 'error'}
            People are talking
          {:else}
            Checking who’s online
          {/if}
          <span class="pulse" aria-hidden="true"></span>
        </p>
      </div>
      <img class="mock" src="./home/mock.png?v=1" alt="Nebula welcome screen" />
    </section>

    <section class="join">
      <p class="eyebrow">Get Started Today</p>
      <h2>{t('Join Nebula')}</h2>
      <p>Create an account or log in and talk with the people who are online right now.</p>
      <div class="actions">
        {#if ui.me}
          <button class="cta" type="button" onclick={goHome}>Open Nebula <ArrowRight size={15} /></button>
        {:else}
          <button class="cta" type="button" onclick={() => openAuth('register')}>{t('Sign up')} <ArrowRight size={15} /></button>
          <button class="ghost" type="button" onclick={() => openAuth('login')}>{t('Login')}</button>
        {/if}
      </div>
    </section>

    <footer class="site-foot">
      <div class="foot-grid">
        <div class="brand">
          <button class="logo" type="button" onclick={goHome}>
            <img class="gem" src="./logo.webp?v=3" alt="" />
            Nebula
          </button>
          <p>Connect. Share. Explore.</p>
          <div class="social" aria-hidden="true">
            <span><svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M6 8h2v2H6V8zm4 0h8v2h-8V8zM6 12h2v2H6v-2zm4 0h8v2h-8v-2zM4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-5l-3 3-3-3H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/></svg></span>
            <span><svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M14.5 3h3.2l-7 8.1L19 21h-5.6l-4.4-5.8L4.2 21H1l7.5-8.7L1.4 3H7l4 5.3L14.5 3zm-1.1 16.2h1.8L6.7 4.7H4.8l8.6 14.5z"/></svg></span>
            <span><svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M23 12.2a11 11 0 1 1-3.2-7.8L16.6 7.6A7 7 0 1 0 19 12h-7V9.2H23v3z"/></svg></span>
            <span><svg viewBox="0 0 24 24" width="14" height="14"><path fill="currentColor" d="M19.3 5.2A17 17 0 0 0 15 4l-.4.8a15 15 0 0 1 3.6 1.4 16 16 0 0 0-13.4 0A15 15 0 0 1 8.4 4.8L8 4a17 17 0 0 0-4.3 1.2C1.2 9.1.4 13 1 16.8A17.2 17.2 0 0 0 7 19.6l.8-1.3a11.2 11.2 0 0 1-1.7-.8l.4-.3c3.3 1.5 6.9 1.5 10.1 0l.4.3c-.5.4-1.1.6-1.7.8l.8 1.3a17.2 17.2 0 0 0 6-2.8c.7-4.4-.9-8.2-2.8-11.6zM8.7 14.6c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2-.8 2-1.8 2z"/></svg></span>
          </div>
        </div>
        <div>
          <h3>Links</h3>
          <div class="foot-links">
            <button type="button" onclick={goHome}>Home</button>
            {#if !desktop}
              <a href={downloadUrl} download="Nebula.exe">Download</a>
            {/if}
            <button type="button" onclick={openDocs}>Developers</button>
            <a href="/guidelines" onclick={(event) => openLegal(event, 'guidelines')}>Guidelines</a>
            <a href="/terms" onclick={(event) => openLegal(event, 'terms')}>Terms</a>
          </div>
        </div>
        <div>
          <h3>Community</h3>
          <div class="foot-links">
            <span>Discord</span>
            <a href="mailto:nebulasmtp@gmail.com">Support</a>
            <span>Status</span>
            <span>Stats</span>
            <span>Blog</span>
          </div>
        </div>
        <form class="news" onsubmit={subscribe}>
          <h3>Newsletter</h3>
          <p>Stay updated with the latest Nebula news.</p>
          <label class="mail">
            <span class="sr">Email</span>
            <input type="email" bind:value={newsEmail} placeholder="Enter your email..." autocomplete="email" />
            <button type="submit" aria-label="Send"><ArrowRight size={16} /></button>
          </label>
          {#if newsNote}<p class="news-note">{newsNote}</p>{/if}
        </form>
      </div>
      <div class="foot-bar">
        <small>© 2026 Nebula. All rights reserved.</small>
        <div class="fine">
          <a href="/privacy" onclick={(event) => openLegal(event, 'privacy')}>Privacy Policy</a>
          <a href="/terms" onclick={(event) => openLegal(event, 'terms')}>Terms of Service</a>
          <a href="/guidelines" onclick={(event) => openLegal(event, 'guidelines')}>Community Guidelines</a>
        </div>
        <button class="to-top" type="button" onclick={toTop} aria-label="Back to top"><ArrowRight size={16} /></button>
      </div>
    </footer>
  {/if}
</div>

<style>
  .home {
    position: fixed;
    inset: 0;
    z-index: 30;
    overflow: auto;
    color: #f6f3ff;
    background: #07010f;
    font-family: Outfit, ui-sans-serif, sans-serif;
  }
  .sky {
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background:
      radial-gradient(540px 420px at 10% 32%, rgba(196, 70, 255, 0.38), transparent 68%),
      radial-gradient(460px 340px at 88% 16%, rgba(130, 40, 220, 0.32), transparent 70%),
      radial-gradient(700px 280px at 72% 92%, rgba(110, 30, 190, 0.34), transparent 72%),
      linear-gradient(180deg, #160824 0%, #1a0830 38%, #090312 100%);
  }
  .home.light { color: #1b1230; background: #f6f1ff; }
  .home.light .sky {
    background:
      radial-gradient(540px 420px at 10% 24%, rgba(196, 140, 255, 0.45), transparent 68%),
      radial-gradient(460px 320px at 90% 8%, rgba(170, 120, 255, 0.35), transparent 70%),
      linear-gradient(180deg, #fcfbff 0%, #efe6ff 100%);
  }
  .bar, .hero, .join, .site-foot, .home-docs { position: relative; z-index: 1; }
  .bar {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 16px;
    width: min(1180px, calc(100% - 32px));
    margin: 18px auto 0;
  }
  .logo, .login, .theme, .nav button, .signup, .cta, .ghost, .to-top, .foot-links button, .mail button {
    border: 0;
    cursor: pointer;
    font: inherit;
  }
  .logo {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    justify-self: start;
    padding: 0;
    background: none;
    color: inherit;
    font-size: 22px;
    font-weight: 700;
    letter-spacing: -0.03em;
  }
  .gem {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    object-fit: cover;
    background: #000;
    box-shadow: 0 0 16px rgba(170, 80, 255, 0.75);
  }
  .nav {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 5px;
    border-radius: 999px;
    background: rgba(18, 8, 36, 0.72);
    border: 1px solid rgba(180, 120, 255, 0.18);
    box-shadow: 0 10px 40px rgba(0, 0, 0, 0.28);
    backdrop-filter: blur(16px);
  }
  .nav button, .nav a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 999px;
    color: rgba(244, 240, 255, 0.78);
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
    background: transparent;
  }
  .nav a:hover, .nav button:hover { color: white; }
  .nav button.on {
    background: #7c3aed;
    color: white;
    box-shadow: 0 6px 18px rgba(124, 58, 237, 0.45);
  }
  .tools { display: flex; justify-content: flex-end; align-items: center; gap: 10px; }
  .theme, .signup, .login {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border-radius: 999px;
    font-weight: 700;
  }
  .theme {
    width: 38px;
    height: 38px;
    color: inherit;
    background: rgba(18, 8, 36, 0.72);
    border: 1px solid rgba(255, 255, 255, 0.12);
  }
  .signup {
    padding: 9px 16px;
    color: white;
    background: rgba(18, 8, 36, 0.55);
    border: 1px solid rgba(180, 120, 255, 0.35);
  }
  .login, .cta {
    padding: 9px 16px;
    background: #7c3aed;
    color: white;
    box-shadow: 0 8px 24px rgba(124, 58, 237, 0.45);
  }
  .login:hover, .cta:hover { background: #6d28d9; }
  .hero {
    display: grid;
    grid-template-columns: minmax(180px, 280px) minmax(260px, 1fr) minmax(280px, 520px);
    gap: 12px 18px;
    align-items: center;
    width: min(1180px, calc(100% - 28px));
    margin: 18px auto 8px;
    min-height: 460px;
  }
  .heroine {
    width: min(520px, 46vw);
    max-width: none;
    margin-left: -8%;
    justify-self: start;
    pointer-events: none;
    user-select: none;
    filter: drop-shadow(0 18px 30px rgba(0, 0, 0, 0.35));
    -webkit-mask-image: linear-gradient(90deg, #000 78%, transparent 100%);
    mask-image: linear-gradient(90deg, #000 78%, transparent 100%);
  }
  .copy { position: relative; z-index: 1; }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 16px;
    padding: 7px 12px 7px 10px;
    border-radius: 999px;
    background: rgba(40, 16, 70, 0.72);
    border: 1px solid rgba(196, 140, 255, 0.35);
    font-size: 13px;
    font-weight: 600;
  }
  .dot, .pulse {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #d8b4fe;
    box-shadow: 0 0 10px #d8b4fe;
  }
  h1 {
    margin: 0;
    font-size: clamp(42px, 5.4vw, 68px);
    line-height: 0.96;
    letter-spacing: -0.045em;
    font-weight: 750;
  }
  h1 em {
    font-style: normal;
    background: linear-gradient(90deg, #e9d5ff, #c084fc 45%, #a855f7);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .lead, .join p, .news p {
    margin: 14px 0 0;
    color: rgba(236, 230, 255, 0.82);
    font-size: 15px;
    line-height: 1.5;
  }
  .lead { max-width: 420px; }
  .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 22px; }
  .join .actions { justify-content: center; }
  a.cta { text-decoration: none; }
  .cta, .ghost {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 12px 18px;
    border-radius: 999px;
    font-weight: 700;
    font-size: 14px;
  }
  .ghost {
    color: white;
    background: rgba(10, 6, 22, 0.55);
    border: 1px solid rgba(255, 255, 255, 0.16);
  }
  .live {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 18px 0 0;
    font-size: 14px;
    color: rgba(236, 230, 255, 0.9);
  }
  .faces { display: inline-flex; }
  .faces i {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    display: inline-block;
    border: 2px solid #1a0b2e;
  }
  .faces i:nth-child(1) { background: linear-gradient(145deg, #f9a8d4, #7c3aed); }
  .faces i:nth-child(2) { background: linear-gradient(145deg, #ddd6fe, #6d28d9); margin-left: -8px; }
  .faces i:nth-child(3) { background: linear-gradient(145deg, #f0abfc, #4c1d95); margin-left: -8px; }
  .pulse { background: #3dd68c; box-shadow: 0 0 0 4px rgba(61, 214, 140, 0.18); }
  .mock {
    width: 100%;
    justify-self: end;
    filter: drop-shadow(0 24px 40px rgba(70, 0, 120, 0.45));
  }
  .join {
    width: min(1180px, calc(100% - 32px));
    margin: 8px auto 28px;
    padding: 48px 24px 42px;
    text-align: center;
    border-radius: 28px;
    border: 1px solid rgba(196, 140, 255, 0.35);
    box-shadow: 0 0 40px rgba(140, 50, 255, 0.22), inset 0 0 0 1px rgba(255, 255, 255, 0.04);
    background:
      linear-gradient(90deg, rgba(8, 2, 18, 0.02), rgba(8, 2, 18, 0.18) 32%, rgba(8, 2, 18, 0.18) 68%, rgba(8, 2, 18, 0.02)),
      url('/home/join.jpg?v=1') center / 100% 100% no-repeat;
  }
  .eyebrow {
    display: inline-flex;
    margin: 0 0 10px;
    padding: 6px 10px;
    border-radius: 999px;
    background: rgba(18, 8, 32, 0.72);
    border: 1px solid rgba(196, 140, 255, 0.28);
    color: #f4e9ff;
    font-size: 12px;
    font-weight: 700;
  }
  .join h2 { margin: 0; font-size: clamp(32px, 4vw, 44px); letter-spacing: -0.04em; }
  .join p { margin-top: 8px; }
  .site-foot {
    width: min(1180px, calc(100% - 32px));
    margin: 0 auto 28px;
    padding: 28px 8px 8px;
    background:
      linear-gradient(180deg, rgba(7, 1, 15, 0), rgba(7, 1, 15, 0.2) 30%, rgba(40, 8, 70, 0.35)),
      url('/home/water.jpg?v=1') center bottom / cover no-repeat;
  }
  .foot-grid {
    display: grid;
    grid-template-columns: 1.4fr 0.7fr 0.8fr 1.3fr;
    gap: 28px;
  }
  .brand p, .foot-bar small, .fine, .foot-links, .news p { color: rgba(226, 214, 255, 0.72); }
  .brand p { margin: 8px 0 0; font-size: 14px; }
  .social { display: flex; gap: 8px; margin-top: 14px; }
  .social span {
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
    border-radius: 8px;
    color: #e9d5ff;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }
  .site-foot h3 { margin: 0 0 12px; font-size: 14px; }
  .foot-links { display: grid; gap: 8px; font-size: 14px; }
  .foot-links a, .foot-links button {
    padding: 0;
    color: inherit;
    background: none;
    text-align: left;
    text-decoration: none;
  }
  .foot-links a:hover, .foot-links button:hover, .fine a:hover { color: white; }
  .mail {
    display: flex;
    align-items: center;
    margin-top: 12px;
    padding: 4px 4px 4px 14px;
    border-radius: 999px;
    background: rgba(8, 4, 18, 0.72);
    border: 1px solid rgba(180, 120, 255, 0.28);
  }
  .mail input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: none;
    background: transparent;
    color: white;
    font: inherit;
    font-size: 14px;
  }
  .mail input::placeholder { color: rgba(226, 214, 255, 0.45); }
  .mail button {
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: #7c3aed;
    color: white;
  }
  .news-note { margin: 8px 0 0; font-size: 13px; }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    border: 0;
  }
  .foot-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 28px;
    padding-top: 16px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    font-size: 13px;
  }
  .fine { display: flex; flex-wrap: wrap; gap: 8px 16px; }
  .fine a { color: inherit; text-decoration: none; }
  .to-top {
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    flex: none;
    border-radius: 50%;
    color: white;
    background: rgba(124, 58, 237, 0.85);
    border: 1px solid rgba(216, 180, 254, 0.4);
    transform: rotate(-90deg);
  }
  .home-docs {
    width: min(1140px, calc(100% - 32px));
    margin: 28px auto 72px;
    padding: 22px 28px 36px;
    border-radius: 28px;
    background: rgba(8, 4, 18, 0.92);
    border: 1px solid rgba(196, 160, 255, 0.22);
    box-shadow: 0 24px 70px rgba(0, 0, 0, 0.45);
  }
  .home.light .home-docs {
    background: rgba(255, 255, 255, 0.94);
    border-color: rgba(90, 40, 160, 0.14);
    box-shadow: 0 18px 50px rgba(80, 40, 140, 0.12);
  }
  .home.light .nav, .home.light .theme, .home.light .signup, .home.light .ghost, .home.light .pill {
    background: rgba(255, 255, 255, 0.82);
    border-color: rgba(90, 40, 160, 0.16);
    color: #3b2a58;
  }
  .home.light .nav button, .home.light .nav a, .home.light .lead, .home.light .live, .home.light .brand p, .home.light .foot-links, .home.light .news p, .home.light .foot-bar, .home.light .fine {
    color: #5c4d78;
  }
  .home.light .nav button.on { background: #6d28d9; color: white; }
  .home.light .ghost { color: #3b2a58; }
  .home.light .mail { background: white; }
  .home.light .mail input { color: #1b1230; }
  .home.light .faces i { border-color: white; }
  .home.light .foot-links a:hover, .home.light .foot-links button:hover, .home.light .fine a:hover { color: #1b1230; }
  @media (max-width: 980px) {
    .bar { grid-template-columns: 1fr auto; }
    .nav { grid-column: 1 / -1; justify-content: center; order: 3; }
    .hero { grid-template-columns: 1fr; min-height: 0; }
    .heroine { width: min(100%, 420px); margin: 0 auto; }
    .mock { width: min(100%, 560px); margin: 0 auto; }
    .foot-grid { grid-template-columns: 1fr 1fr; }
    .news { grid-column: 1 / -1; }
    .home-docs { width: calc(100% - 16px); padding: 16px 14px 28px; }
    .signup, .login { white-space: nowrap; padding: 8px 12px; }
  }
  @media (max-width: 640px) {
    .foot-grid, .foot-bar { grid-template-columns: 1fr; display: grid; }
    .foot-bar { justify-items: start; }
    .to-top { justify-self: end; }
  }
</style>
