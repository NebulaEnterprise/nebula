<script>
  import { onMount } from 'svelte';
  import { BookOpen, ChevronDown, Folder, Globe, Home as HomeIcon, Lock, LogIn, Moon, Shield, Sun, User } from '@lucide/svelte';
  import { ui, login, requestCode, cancelAdd, savedAccounts, switchAccount, loginWithPasskey } from '../state.svelte.js';
  import { t, locale, languages, applyLanguage } from '../i18n.svelte.js';
  import { recoveryCode } from '../vault.js';
  import DeveloperDocs from './DeveloperDocs.svelte';
  import Guide from './Guide.svelte';
  import Legal from './Legal.svelte';
  import Auth from './Auth.svelte';
  import Avatar from './Avatar.svelte';
  import { legalPageFromPath } from '../legal.js';
  import { guideIdFromPath } from '../guide.js';
  import { profileNameFromPath } from '../format.js';
  import { openAuthPage, openLegalLink, plainClick, goPath, authPageFromPath } from '../site.js';
  import ProfileShare from './ProfileShare.svelte';

  let theme = $state(localStorage.getItem('nebula-home-theme') === 'light' ? 'light' : 'dark');
  let docs = $state(false);
  let guide = $state('');
  let legal = $state('');
  let profileName = $state('');
  let langOpen = $state(false);
  let email = $state('');
  let username = $state('');
  let password = $state('');
  let secret = $state('');
  let method = $state('code');
  let generated = $state(recoveryCode());
  let saved = $state(false);
  let busy = $state(false);

  const signing = $derived(ui.auth === 'register');
  const extraGate = $derived(['locked', 'mfa', 'verify', 'setup', 'appeal'].includes(ui.auth));
  const currentLang = $derived(languages.find((row) => row.code === locale.code) || languages[0]);

  function toggleTheme() {
    theme = theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('nebula-home-theme', theme);
  }

  function openAuth(mode, event) {
    openAuthPage(mode, event);
  }

  function toTop() {
    document.querySelector('.home')?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function readPath() {
    const path = location.pathname.replace(/\/+$/, '');
    const nextGuide = guideIdFromPath(path);
    const nextDocs = !nextGuide && (new URLSearchParams(location.search).get('docs') === '1' || path.endsWith('/developers'));
    const nextProfile = !nextGuide && !nextDocs ? profileNameFromPath(path) : '';
    guide = nextGuide;
    docs = nextDocs;
    profileName = nextProfile;
    legal = nextGuide || nextDocs || nextProfile ? '' : legalPageFromPath(path);
    if (typeof location !== 'undefined' && !ui.me) {
      const auth = authPageFromPath(location.pathname);
      if (auth && (ui.auth === 'login' || ui.auth === 'register' || !extraGate)) ui.auth = auth;
    }
  }

  if (typeof location !== 'undefined') readPath();

  function goHome() {
    docs = false;
    guide = '';
    legal = '';
    profileName = '';
    langOpen = false;
    if (!ui.me) {
      ui.auth = 'login';
      ui.authError = '';
      ui.authOk = '';
      ui.authGate = false;
      ui.mfa = null;
      ui.pending = null;
    }
    const path = location.pathname.replace(/\/+$/, '');
    if (path && path !== '/') {
      history.pushState({}, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
    toTop();
  }

  function openLegal(event, id) {
    if (event && !plainClick(event)) return;
    openLegalLink(event, id);
    docs = false;
    guide = '';
    legal = id;
    toTop();
  }

  function openGuide(event, id = 'home') {
    if (event && !plainClick(event)) return;
    event?.preventDefault();
    docs = false;
    legal = '';
    guide = id || 'home';
    goPath(id && id !== 'home' ? '/docs/' + id : '/docs');
    toTop();
  }

  function openDocs() {
    docs = true;
    guide = '';
    legal = '';
    requestAnimationFrame(() => document.querySelector('.home')?.scrollTo({ top: 0 }));
  }

  function chosenSecret() {
    if (method === 'code') {
      if (!saved) throw new Error('Save the recovery code before you continue');
      return generated;
    }
    if (String(secret).trim().length < 8) throw new Error('Use a passphrase of at least 8 characters');
    return secret.trim();
  }

  async function run(fn) {
    busy = true;
    ui.authError = '';
    ui.authOk = '';
    try { await fn(); }
    catch (err) { ui.authError = err.message; }
    finally { busy = false; }
  }

  function onSubmit(event) {
    event.preventDefault();
    if (signing) run(() => requestCode(email, username, password, chosenSecret(), method));
    else run(() => login(email, password));
  }

  onMount(() => {
    readPath();
    window.addEventListener('popstate', readPath);
    const closeLang = (event) => {
      if (!event.target?.closest?.('.lang')) langOpen = false;
    };
    window.addEventListener('pointerdown', closeLang);
    return () => {
      window.removeEventListener('popstate', readPath);
      window.removeEventListener('pointerdown', closeLang);
    };
  });
</script>

<div class="home" class:light={theme === 'light' && !profileName}>
  {#if profileName}
    <ProfileShare name={profileName} />
  {:else}
  <div class="sky" aria-hidden="true"></div>
  <header class="bar">
    <nav class="nav" aria-label="Site">
      <button type="button" class="nav-item" class:on={!docs && !legal && !guide} onclick={goHome}>
        <HomeIcon size={16} /> {t('Home')}
      </button>
      <a class="nav-item" href="/docs" class:on={!!guide} onclick={(event) => openGuide(event, 'home')}>
        <Folder size={16} /> Docs
      </a>
      <a class="nav-item" href="/guidelines" class:on={legal === 'guidelines'} onclick={(event) => openLegal(event, 'guidelines')}>
        <BookOpen size={16} /> {t('Guidelines')}
      </a>
      <a class="nav-item" href="/privacy" class:on={legal === 'privacy'} onclick={(event) => openLegal(event, 'privacy')}>
        <Shield size={16} /> {t('Privacy')}
      </a>
    </nav>
    <button class="logo" type="button" onclick={goHome}>
      <img class="gem" src="/logo.webp?v=3" alt="" />
      Nebula
    </button>
    <div class="tools">
      <button class="theme" type="button" onclick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}>
        {#if theme === 'dark'}
          <Sun size={16} />
        {:else}
          <Moon size={16} />
        {/if}
      </button>
      <div class="lang">
        <button class="lang-btn" type="button" aria-haspopup="listbox" aria-expanded={langOpen} onclick={() => (langOpen = !langOpen)}>
          <Globe size={15} />
          <span>{currentLang.native}</span>
          <ChevronDown size={14} />
        </button>
        {#if langOpen}
          <div class="lang-menu" role="listbox">
            {#each languages as row (row.code)}
              <button type="button" class:on={row.code === locale.code} onclick={() => { applyLanguage(row.code); langOpen = false; }}>
                {row.native}
              </button>
            {/each}
          </div>
        {/if}
      </div>
      {#if ui.me}
        <button class="signup-btn" type="button" onclick={goHome}>{t('Open Nebula')}</button>
      {:else if extraGate}
        <button class="signup-btn" type="button" onclick={goHome}>{t('Home')}</button>
      {:else if signing}
        <a class="signup-btn" href="/login" onclick={(event) => openAuth('login', event)}>{t('Login')}</a>
      {:else}
        <a class="signup-btn" href="/register" onclick={(event) => openAuth('register', event)}>{t('Sign up')}</a>
      {/if}
    </div>
  </header>

  {#if docs}
    <section class="home-docs">
      <DeveloperDocs onback={goHome} />
    </section>
  {:else if guide}
    <section class="home-docs">
      <Guide id={guide} onopen={openGuide} />
    </section>
  {:else if legal}
    <section class="home-docs">
      <Legal id={legal} />
    </section>
  {:else if extraGate}
    <section class="hero extra">
      <Auth />
    </section>
  {:else}
  <section class="hero">
    <form class="hero-form" class:signup={signing} onsubmit={onSubmit}>
      <div class="hero-fields">
        {#if signing}
          <label class="hero-field">
            <User size={18} />
            <input bind:value={email} type="email" autocomplete="email" placeholder={t('Email')} />
          </label>
          <label class="hero-field">
            <User size={18} />
            <input bind:value={username} maxlength="32" autocomplete="username" placeholder={t('Username')} />
          </label>
        {:else}
          <label class="hero-field">
            <User size={18} />
            <input name="username" bind:value={email} autocomplete="username" spellcheck="false" placeholder="{t('Username')}..." />
          </label>
        {/if}
        <label class="hero-field">
          <Lock size={18} />
          <input name="password" bind:value={password} type="password" autocomplete={signing ? 'new-password' : 'current-password'} placeholder="{t('Password')}..." />
        </label>
        {#if signing}
          <p class="hero-hint">{t('Pick how you will unlock this account. Email and password alone will not open it.')}</p>
          <label class="hero-field select">
            <span>{t('Unlock method')}</span>
            <select bind:value={method}>
              <option value="code">{t('Recovery code')}</option>
              <option value="pass">{t('Passphrase')}</option>
            </select>
          </label>
          {#if method === 'pass'}
            <label class="hero-field">
              <Lock size={18} />
              <input bind:value={secret} type="password" autocomplete="new-password" placeholder={t('Passphrase')} />
            </label>
          {:else}
            <label class="hero-field">
              <Lock size={18} />
              <input value={generated} readonly aria-label={t('Recovery code')} />
            </label>
            <label class="hero-check">
              <input type="checkbox" bind:checked={saved} />
              {t('I saved this code somewhere safe')}
            </label>
            <button class="hero-text" type="button" onclick={() => { generated = recoveryCode(); saved = false; }}>{t('Make another code')}</button>
          {/if}
          <p class="hero-legal">
            Creating an account means you agree to the
            <a href="/terms" onclick={(event) => openLegalLink(event, 'terms')}>Terms of Service</a>,
            the <a href="/guidelines" onclick={(event) => openLegalLink(event, 'guidelines')}>Community Guidelines</a>,
            and the <a href="/privacy" onclick={(event) => openLegalLink(event, 'privacy')}>Privacy Policy</a>.
          </p>
        {/if}
        {#if ui.authError || ui.authOk}
          <p class="hero-note" class:err={!!ui.authError}>{ui.authError || ui.authOk}</p>
        {/if}
        {#if !signing}
          <button class="hero-text" type="button" disabled={busy} onclick={() => run(() => loginWithPasskey())}>Sign in with a passkey</button>
        {/if}
        {#if ui.addingAccount}
          <button class="hero-text" type="button" onclick={() => run(() => cancelAdd())}>Back</button>
        {/if}
        {#if !signing && savedAccounts().length}
          <div class="hero-accounts">
            {#each savedAccounts() as row (row.id)}
              <button type="button" onclick={() => run(() => switchAccount(row.id))} disabled={busy}>
                <Avatar user={row} size={44} dot={false} />
                <span>{row.displayName || row.username}</span>
              </button>
            {/each}
          </div>
        {/if}
      </div>
      <button class="hero-go" type="submit" disabled={busy}>
        <LogIn size={18} />
        {signing ? t('Sign up') : t('Login')}
      </button>
    </form>
  </section>
  {/if}
  {#if docs || guide || legal}
    <footer class="legal-foot">
      <a href="/terms" onclick={(event) => openLegal(event, 'terms')}>Terms</a>
      <a href="/guidelines" onclick={(event) => openLegal(event, 'guidelines')}>Community Guidelines</a>
      <a href="/privacy" onclick={(event) => openLegal(event, 'privacy')}>Privacy</a>
      <button type="button" onclick={openDocs}>{t('Developers')}</button>
    </footer>
  {/if}
  {/if}
</div>

<style>
  .home {
    position: fixed;
    inset: 0;
    z-index: 30;
    overflow: auto;
    color: #f6f3ff;
    background: #120428;
  }
  .sky {
    position: fixed;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background:
      radial-gradient(1200px 520px at 50% 110%, rgba(8, 0, 22, 0.35), transparent 58%),
      linear-gradient(180deg, rgba(12, 2, 28, 0.18) 0%, rgba(12, 2, 28, 0.04) 42%, rgba(10, 0, 22, 0.22) 100%),
      url('/horizon.png?v=5') center / cover no-repeat;
  }
  .home.light { color: #1b1230; }
  .home.light .sky {
    filter: saturate(0.92) brightness(1.08);
  }
  .bar, .hero, .home-docs, .legal-foot { position: relative; z-index: 1; }
  .bar {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 16px;
    width: 100%;
    padding: 18px 28px 0;
  }
  .logo, .theme, .nav-item, .lang-btn, .signup-btn, .hero-go, .hero-text {
    border: 0;
    cursor: pointer;
    font: inherit;
  }
  .logo {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    justify-self: center;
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
    border-radius: 10px;
    object-fit: cover;
    background: #000;
    filter: drop-shadow(0 0 12px rgba(196, 120, 255, 0.7));
  }
  .nav {
    display: flex;
    align-items: center;
    gap: 2px;
    justify-self: start;
  }
  .nav-item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    color: rgba(244, 236, 255, 0.82);
    font-size: 14px;
    font-weight: 650;
    text-decoration: none;
    background: none;
    position: relative;
  }
  .nav-item:hover { color: #fff; }
  .nav-item.on { color: #fff; }
  .nav-item.on::after {
    content: '';
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 4px;
    height: 2px;
    border-radius: 99px;
    background: #e879f9;
    box-shadow: 0 0 10px rgba(232, 121, 249, 0.7);
  }
  .legal-foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px 18px;
    width: min(1180px, calc(100% - 40px));
    margin: 4px auto 36px;
    color: rgba(236, 230, 255, 0.62);
    font-size: 13px;
  }
  .legal-foot a, .legal-foot button { color: inherit; background: none; }
  .tools { display: flex; justify-content: flex-end; align-items: center; gap: 10px; }
  .theme, .lang-btn {
    color: inherit;
    background: rgba(18, 6, 40, 0.38);
    border: 1px solid rgba(255, 255, 255, 0.16);
    backdrop-filter: blur(14px);
  }
  .theme {
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
  .lang { position: relative; }
  .lang-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 40px;
    padding: 0 14px;
    border-radius: 999px;
    font-weight: 650;
  }
  .lang-menu {
    position: absolute;
    right: 0;
    top: calc(100% + 8px);
    z-index: 4;
    width: 220px;
    max-height: 320px;
    overflow: auto;
    padding: 8px;
    border-radius: 16px;
    background: rgba(16, 6, 34, 0.92);
    border: 1px solid rgba(196, 146, 255, 0.28);
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.35);
    backdrop-filter: blur(18px);
  }
  .lang-menu button {
    display: block;
    width: 100%;
    padding: 8px 10px;
    border-radius: 10px;
    text-align: left;
    color: #efe6ff;
    font-weight: 600;
    background: none;
  }
  .lang-menu button:hover, .lang-menu button.on { background: rgba(168, 85, 247, 0.28); }
  .signup-btn {
    display: inline-flex;
    align-items: center;
    padding: 10px 18px;
    border-radius: 999px;
    color: #fff;
    font-weight: 700;
    text-decoration: none;
    background: linear-gradient(90deg, #d946ef, #7c3aed);
    box-shadow: 0 8px 24px rgba(168, 85, 247, 0.45);
  }
  .signup-btn:hover { filter: brightness(1.08); }
  .hero {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    min-height: calc(100dvh - 88px);
    width: min(1080px, calc(100% - 48px));
    margin: 0 auto;
    padding: 24px 0 64px;
  }
  .hero.extra {
    justify-content: center;
    width: 100%;
  }
  .hero.extra :global(.auth) {
    width: 100%;
    min-height: auto;
    padding: 12px 16px 48px;
  }
  .hero-form {
    display: grid;
    grid-template-columns: minmax(260px, 460px) auto;
    gap: 28px 36px;
    align-items: center;
    width: min(760px, 100%);
  }
  .hero-form.signup {
    align-items: start;
  }
  .hero-fields {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }
  .hero-field {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    padding: 0 18px;
    border-radius: 18px;
    color: #f4e8ff;
    background: rgba(28, 10, 58, 0.42);
    border: 1.5px solid rgba(196, 146, 255, 0.55);
    box-shadow: 0 10px 28px rgba(20, 0, 50, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(16px);
  }
  .hero-field :global(svg) { flex: none; opacity: 0.86; }
  .hero-field input, .hero-field select {
    flex: 1;
    min-width: 0;
    background: none;
    border: 0;
    outline: none;
    color: inherit;
    font: inherit;
    font-size: 16px;
    box-shadow: none;
    padding: 12px 0;
  }
  .hero-field input::placeholder { color: rgba(226, 196, 255, 0.58); }
  .hero-field.select {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 12px;
    align-items: center;
  }
  .hero-field.select span {
    font-size: 13px;
    font-weight: 700;
    color: rgba(226, 196, 255, 0.78);
    white-space: nowrap;
  }
  .hero-field select {
    appearance: none;
    background-image: linear-gradient(45deg, transparent 50%, #e9d5ff 50%), linear-gradient(135deg, #e9d5ff 50%, transparent 50%);
    background-position: calc(100% - 14px) 50%, calc(100% - 8px) 50%;
    background-size: 6px 6px, 6px 6px;
    background-repeat: no-repeat;
    padding-right: 28px;
  }
  .hero-check {
    display: flex;
    align-items: center;
    gap: 10px;
    color: rgba(236, 224, 255, 0.86);
    font-size: 14px;
    font-weight: 600;
  }
  .hero-hint, .hero-legal, .hero-text, .hero-note {
    margin: 0;
    color: rgba(232, 220, 255, 0.78);
    font-size: 13px;
    line-height: 1.45;
  }
  .hero-legal a { color: #f5e1ff; text-decoration: underline; }
  .hero-text {
    align-self: flex-start;
    padding: 0;
    background: none;
    color: rgba(244, 232, 255, 0.86);
    font-weight: 700;
  }
  .hero-note.err { color: #ff8a9a; font-weight: 700; }
  .hero-go {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    height: 64px;
    min-width: 180px;
    padding: 0 32px;
    border-radius: 999px;
    color: #fff;
    font-size: 18px;
    font-weight: 750;
    background: linear-gradient(90deg, #e879f9, #a855f7 42%, #7c3aed);
    box-shadow: 0 14px 36px rgba(168, 85, 247, 0.45);
  }
  .hero-go:hover { filter: brightness(1.06); }
  .hero-go:disabled { opacity: 0.6; }
  .hero-accounts {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 4px;
  }
  .hero-accounts button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    width: 72px;
    padding: 0;
    background: none;
    color: #efe6ff;
    font-size: 12px;
    font-weight: 700;
  }
  .hero-accounts span {
    max-width: 72px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .home-docs {
    width: min(1140px, calc(100% - 32px));
    margin: 28px auto 72px;
    padding: 22px 28px 36px;
    border-radius: 28px;
    background: rgba(8, 4, 18, 0.86);
    border: 1px solid rgba(196, 160, 255, 0.22);
    box-shadow: 0 24px 70px rgba(0, 0, 0, 0.45);
    backdrop-filter: blur(18px);
  }
  .home.light .home-docs {
    background: rgba(255, 255, 255, 0.92);
    border-color: rgba(90, 40, 160, 0.14);
  }
  .home.light .nav-item, .home.light .logo, .home.light .theme, .home.light .lang-btn { color: #1b1230; }
  .home.light .nav-item { color: rgba(28, 16, 48, 0.78); }
  .home.light .nav-item.on, .home.light .nav-item:hover { color: #1b1230; }
  .home.light .hero-field {
    background: rgba(255, 248, 255, 0.72);
    border-color: rgba(140, 80, 210, 0.35);
    color: #1b1230;
  }
  .home.light .hero-field input::placeholder { color: rgba(70, 40, 110, 0.5); }
  .home.light .hero-hint, .home.light .hero-legal, .home.light .hero-text { color: rgba(40, 24, 70, 0.78); }
  .home.light .legal-foot, .home.light .legal-foot a, .home.light .legal-foot button { color: #6b5b86; }
  @media (max-width: 860px) {
    .bar {
      grid-template-columns: auto 1fr;
      grid-template-areas:
        "logo tools"
        "nav nav";
      padding: 12px 14px 0;
    }
    .logo { grid-area: logo; justify-self: start; font-size: 18px; }
    .tools { grid-area: tools; }
    .nav {
      grid-area: nav;
      width: 100%;
      overflow-x: auto;
      padding: 4px 0 2px;
    }
    .nav-item { white-space: nowrap; padding: 8px 10px; }
    .hero, .hero-form, .hero-form.signup {
      width: 100%;
      grid-template-columns: 1fr;
      justify-items: stretch;
    }
    .hero { min-height: calc(100dvh - 112px); align-items: flex-start; padding-top: 36px; }
    .hero-go { width: 100%; }
    .home-docs { width: calc(100% - 16px); padding: 16px 14px 28px; }
  }
</style>
