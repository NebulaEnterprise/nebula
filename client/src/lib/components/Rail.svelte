<script>
  import { Check, ChevronRight, Compass, HardDrive, LogOut, Menu, MessageSquare, Plus, Server, Settings, Users } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import NameExtras from './NameExtras.svelte';
  import { ui, showFriends, showMessages, showServers, showDiscover, showStorage, openDm, phoneBrowse, logout, savedAccounts, switchAccount, addAccount, saveBio, saveStatus, toast } from '../state.svelte.js';
  import { t } from '../i18n.svelte.js';

  const STATUSES = [
    { id: 'online', label: 'Online' },
    { id: 'idle', label: 'Idle' },
    { id: 'dnd', label: 'Do Not Disturb' },
    { id: 'offline', label: 'Invisible' },
  ];

  $effect(() => {
    if (!accountOpen) return;
    const onKey = (event) => { if (event.key === 'Escape') closeAccount(); };
    const away = (event) => {
      const node = event.target;
      if (node instanceof Element && node.closest('.rail-account, .rail-menu')) return;
      closeAccount();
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
  const onStorage = $derived(ui.mode === 'storage');
  const desktopApp = typeof window !== 'undefined' && !!window.nebulaDesktop;
  const chatUnread = $derived(Object.entries(ui.activity.dms || {}).reduce((sum, [id, row]) => {
    if (ui.mode === 'dm' && String(ui.dmUser?.id || '') === String(id)) return sum;
    if (ui.quickOpen && String(ui.quickUser?.id || '') === String(id)) return sum;
    return sum + (Number(row?.unread) || 0);
  }, 0));
  const peopleUnread = $derived((ui.incoming || []).length);
  let accountOpen = $state(false);
  let bioDraft = $state('');
  let bioBusy = $state(false);
  let statusBusy = $state(false);
  let statusOpen = $state(false);
  const otherAccounts = $derived(savedAccounts().filter((row) => row.id !== ui.me?.id));
  const myStatus = $derived.by(() => {
    const choice = ui.me?.statusChoice || ui.me?.status;
    return STATUSES.some((row) => row.id === choice) ? choice : 'online';
  });
  const currentStatus = $derived(STATUSES.find((row) => row.id === myStatus) || STATUSES[0]);

  function openAccountPage(page) {
    closeAccount();
    ui.userPage = page;
    ui.userSettings = true;
  }

  async function commitBio() {
    if (bioBusy) return;
    if (bioDraft === (ui.me?.bio || '')) return;
    bioBusy = true;
    try {
      const saved = await saveBio(bioDraft);
      bioDraft = saved || '';
    } catch (err) {
      toast(err.message || 'Could not save bio');
    } finally {
      bioBusy = false;
    }
  }

  function closeAccount() {
    commitBio();
    accountOpen = false;
    statusOpen = false;
  }

  function toggleAccount() {
    if (accountOpen) {
      closeAccount();
      return;
    }
    bioDraft = ui.me?.bio || '';
    statusOpen = false;
    accountOpen = true;
  }

  async function pickStatus(id) {
    if (!ui.me || statusBusy || myStatus === id) return;
    const previous = ui.me.statusChoice || ui.me.status || 'online';
    statusBusy = true;
    ui.me = { ...ui.me, statusChoice: id };
    statusOpen = false;
    try {
      await saveStatus(id);
    } catch (err) {
      if (ui.me) ui.me = { ...ui.me, statusChoice: previous };
      toast(err.message || 'Could not update status');
    } finally {
      statusBusy = false;
    }
  }

  async function pickAccount(id) {
    closeAccount();
    try {
      await switchAccount(id);
    } catch (err) {
      toast(err.message || 'Could not switch accounts');
    }
  }

  function startAdd() {
    closeAccount();
    addAccount();
  }

  function latestDm() {
    return [...(ui.dms || [])]
      .filter((dm) => dm.other)
      .sort((a, b) => (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0))[0];
  }

  function messages() {
    ui.menuOpen = false;
    closeAccount();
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
    closeAccount();
    if (onPeople) {
      phoneBrowse();
      return;
    }
    showFriends('all');
  }

  function servers() {
    ui.menuOpen = false;
    closeAccount();
    if (ui.mode === 'servers') {
      phoneBrowse();
      return;
    }
    showServers();
  }

  function discover() {
    ui.menuOpen = false;
    closeAccount();
    if (onDiscover) {
      phoneBrowse();
      return;
    }
    showDiscover();
  }

  function storage() {
    ui.menuOpen = false;
    closeAccount();
    if (onStorage) {
      phoneBrowse();
      return;
    }
    showStorage();
  }

  function count(n) {
    return n > 99 ? '99+' : String(n);
  }
</script>

<div class="rail-wrap">
  <button type="button" class="rail-menu" title="Menu" aria-expanded={accountOpen} aria-haspopup="dialog" onclick={toggleAccount}>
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
  {#if desktopApp}
    <button class="rail-tab" class:on={onStorage} title={t('Storage')} onclick={storage}>
      <HardDrive size={22} />
      <span>{t('Storage')}</span>
    </button>
  {/if}
  </aside>
  {#if accountOpen}
    <div class="rail-account" role="dialog" aria-label="Account">
      <div class="rail-account-head">
        <Avatar user={ui.me} size={56} />
        <div class="rail-account-id">
          <span class="name-row">
            <strong><Name user={ui.me} /></strong>
            <NameExtras user={ui.me} />
          </span>
          <em>@{ui.me?.username}</em>
          <label class="rail-bio">
            <input bind:value={bioDraft} maxlength="100" placeholder="Add a bio..." aria-label="Bio" onblur={commitBio} onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }} />
            <span>{bioDraft.length}/100</span>
          </label>
        </div>
      </div>
      <div class="rail-statuses">
        {#if statusOpen}
          <div role="listbox" aria-label="Status">
            {#each STATUSES as row (row.id)}
              <button type="button" class="rail-status" class:on={myStatus === row.id} role="option" aria-selected={myStatus === row.id} onclick={() => (myStatus === row.id ? (statusOpen = false) : pickStatus(row.id))}>
                <i class="dot {row.id}"></i>
                <span>{t(row.label)}</span>
                {#if myStatus === row.id}<Check size={16} />{/if}
              </button>
            {/each}
          </div>
        {:else}
          <button type="button" class="rail-status rail-status-toggle" aria-expanded="false" aria-label="Status" onclick={() => (statusOpen = true)}>
            <i class="dot {currentStatus.id}"></i>
            <span>{t(currentStatus.label)}</span>
            <ChevronRight size={16} />
          </button>
        {/if}
      </div>
      {#each otherAccounts as row (row.id)}
        <button type="button" class="rail-acct" onclick={() => pickAccount(row.id)}>
          <Avatar user={row} size={28} dot={false} />
          <span>
            <strong>{row.displayName || row.username}</strong>
            <em>@{row.username}</em>
          </span>
        </button>
      {/each}
      <button type="button" class="rail-account-action" onclick={startAdd}><Plus size={18} /> Add account</button>
      <button type="button" class="rail-account-action" onclick={() => openAccountPage('profile')}><Settings size={18} /> {t('Settings')}</button>
      <button type="button" class="rail-account-action out" onclick={() => { closeAccount(); logout(); }}><LogOut size={18} /> {t('Log Out')}</button>
    </div>
  {/if}
</div>
