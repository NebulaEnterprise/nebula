<script>
  import { ChevronRight, Compass, LogOut, Menu, MessageSquare, Palette, Plus, Server, Settings, User, Users, X } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import NameExtras from './NameExtras.svelte';
  import { ui, showFriends, showMessages, showServers, showDiscover, openDm, phoneBrowse, logout, savedAccounts, switchAccount, addAccount, saveBio, toast } from '../state.svelte.js';
  import { shortBio } from '../format.js';
  import { t } from '../i18n.svelte.js';

  $effect(() => {
    if (!accountOpen) return;
    const onKey = (event) => { if (event.key === 'Escape') accountOpen = false; };
    const away = (event) => {
      const node = event.target;
      if (node instanceof Element && node.closest('.rail-account, .rail-menu')) return;
      accountOpen = false;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', away);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', away);
    };
  });

  const onMessages = $derived(ui.mode === 'dm' || ui.mode === 'group' || ui.mode === 'messages');
  const onPeople = $derived(ui.mode === 'friends' || ui.mode === 'add');
  const onServers = $derived(ui.mode === 'servers' || ui.mode === 'chat' || ui.mode === 'thread');
  const onDiscover = $derived(ui.mode === 'discover');
  const chatUnread = $derived(Object.entries(ui.activity.dms || {}).reduce((sum, [id, row]) => {
    if (ui.mode === 'dm' && String(ui.dmUser?.id || '') === String(id)) return sum;
    if (ui.quickOpen && String(ui.quickUser?.id || '') === String(id)) return sum;
    return sum + (Number(row?.unread) || 0);
  }, 0));
  const peopleUnread = $derived((ui.incoming || []).length);
  let accountOpen = $state(false);
  let bioEditing = $state(false);
  let bioDraft = $state('');
  let bioBusy = $state(false);
  const otherAccounts = $derived(savedAccounts().filter((row) => row.id !== ui.me?.id));

  function openAccountPage(page) {
    accountOpen = false;
    bioEditing = false;
    ui.userPage = page;
    ui.userSettings = true;
  }

  function startBio() {
    bioDraft = ui.me?.bio || '';
    bioEditing = true;
  }

  async function commitBio() {
    if (bioBusy) return;
    bioBusy = true;
    try {
      await saveBio(bioDraft);
      bioEditing = false;
    } catch (err) {
      toast(err.message || 'Could not save bio');
    } finally {
      bioBusy = false;
    }
  }

  async function pickAccount(id) {
    accountOpen = false;
    bioEditing = false;
    try {
      await switchAccount(id);
    } catch (err) {
      toast(err.message || 'Could not switch accounts');
    }
  }

  function startAdd() {
    accountOpen = false;
    bioEditing = false;
    addAccount();
  }

  function latestDm() {
    return [...(ui.dms || [])]
      .filter((dm) => dm.other)
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))[0];
  }

  function messages() {
    ui.menuOpen = false;
    accountOpen = false;
    if (onMessages) {
      phoneBrowse();
      return;
    }
    const dm = latestDm();
    if (dm?.other) openDm(dm.other);
    else showMessages();
  }

  function people() {
    ui.menuOpen = false;
    accountOpen = false;
    if (onPeople) {
      phoneBrowse();
      return;
    }
    showFriends('all');
  }

  function servers() {
    ui.menuOpen = false;
    accountOpen = false;
    if (ui.mode === 'servers') {
      phoneBrowse();
      return;
    }
    showServers();
  }

  function discover() {
    ui.menuOpen = false;
    accountOpen = false;
    if (onDiscover) {
      phoneBrowse();
      return;
    }
    showDiscover();
  }

  function count(n) {
    return n > 99 ? '99+' : String(n);
  }
</script>

<div class="rail-wrap">
  <button type="button" class="rail-menu" title="Menu" aria-expanded={accountOpen} aria-haspopup="dialog" onclick={() => (accountOpen = !accountOpen)}>
    <Menu size={16} />
  </button>
  <aside class="rail">
  <button class="rail-logo" title="Nebula" onclick={messages}>
    <img src="./logo.webp?v=3" alt="" />
  </button>
  <button class="rail-tab" class:on={onMessages} title={t('Messages')} onclick={messages}>
    <MessageSquare size={22} />
    <span>{t('Messages')}</span>
    {#if chatUnread}<em class="rail-count">{count(chatUnread)}</em>{/if}
  </button>
  <button class="rail-tab" class:on={onPeople} title={t('Friends')} onclick={people}>
    <Users size={22} />
    <span>{t('Friends')}</span>
    {#if peopleUnread}<em class="rail-count">{count(peopleUnread)}</em>{/if}
  </button>
  <button class="rail-tab" class:on={onServers} title={t('Servers')} onclick={servers}>
    <Server size={22} />
    <span>{t('Servers')}</span>
  </button>
  <button class="rail-tab" class:on={onDiscover} title={t('Discover')} onclick={discover}>
    <Compass size={22} />
    <span>{t('Discover')}</span>
  </button>
  <div class="rail-spacer"></div>
  <button class="rail-tab" class:on={ui.userSettings} title={t('Settings')} onclick={() => { ui.userPage = 'profile'; ui.userSettings = true; }}>
    <Settings size={22} />
    <span>{t('Settings')}</span>
  </button>
  <button type="button" class="rail-user" title={ui.me?.displayName || ui.me?.username || t('You')} onclick={() => openAccountPage('profile')}>
    <Avatar user={ui.me} size={32} />
    <ChevronRight size={14} />
  </button>
  </aside>
  {#if accountOpen}
    <div class="rail-account" role="dialog" aria-label="Account">
      <div class="rail-account-head">
        <Avatar user={ui.me} size={42} />
        <span>
          <strong><Name user={ui.me} /></strong>
          <em>
            <b>@{ui.me?.username}</b>
            <NameExtras user={ui.me} />
          </em>
        </span>
        <button type="button" class="rail-account-x" aria-label="Close" onclick={() => (accountOpen = false)}><X size={16} /></button>
      </div>
      {#if bioEditing}
        <form class="rail-bio-edit" onsubmit={(event) => { event.preventDefault(); commitBio(); }}>
          <input bind:value={bioDraft} maxlength="29" placeholder="Add a bio" aria-label="Bio" />
          <button type="submit" disabled={bioBusy}>Save</button>
        </form>
      {:else}
        <button type="button" class="rail-bio" onclick={startBio}>{shortBio(ui.me?.bio) || 'Add a bio'}</button>
      {/if}
      <div class="rail-account-rule"></div>
      {#each otherAccounts as row (row.id)}
        <button type="button" class="rail-acct" onclick={() => pickAccount(row.id)}>
          <Avatar user={row} size={28} />
          <span>
            <strong>{row.displayName || row.username}</strong>
            <em>@{row.username}</em>
          </span>
        </button>
      {/each}
      <button type="button" class="rail-acct add" onclick={startAdd}><Plus size={18} /> Add account</button>
      <div class="rail-account-rule"></div>
      <button type="button" onclick={() => openAccountPage('profile')}><User size={18} /> {t('My Profile')}</button>
      <button type="button" onclick={() => openAccountPage('profile')}><Settings size={18} /> {t('Settings')}</button>
      <button type="button" onclick={() => openAccountPage('theme')}><Palette size={18} /> {t('Appearance')}</button>
      <button type="button" class="out" onclick={() => { accountOpen = false; logout(); }}><LogOut size={18} /> {t('Log Out')}</button>
    </div>
  {/if}
</div>
