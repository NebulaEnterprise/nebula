<script>
  import { Bell, Check, ChevronRight, Compass, Home, Lock, LogOut, MessageSquare, Plus, Settings, Users } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import NameExtras from './NameExtras.svelte';
  import Inbox from './Inbox.svelte';
  import { ui, showFriends, showMessages, showHome, showDiscover, showVault, phoneBrowse, logout, savedAccounts, switchAccount, addAccount, saveBio, saveStatus, toast, pollActivity } from '../state.svelte.js';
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
      if (node instanceof Element && node.closest('.rail-account, .rail-me')) return;
      closeAccount();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', away);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', away);
    };
  });

  const onHome = $derived(ui.hub === 'home' || (!ui.hub && (ui.mode === 'chat' || ui.mode === 'thread')));
  const onPeople = $derived(ui.hub === 'friends' || ui.hub === 'add' || (!ui.hub && (ui.mode === 'friends' || ui.mode === 'add')));
  const onMessages = $derived(!ui.hub && (ui.mode === 'dm' || ui.mode === 'group' || ui.mode === 'messages'));
  const onDiscover = $derived(ui.hub === 'discover' || (!ui.hub && ui.mode === 'discover'));
  const onVault = $derived(ui.hub === 'vault');
  const chatUnread = $derived(Object.entries(ui.activity.dms || {}).reduce((sum, [id, row]) => {
    if (ui.mode === 'dm' && String(ui.dmUser?.id || '') === String(id)) return sum;
    if (ui.quickOpen && String(ui.quickUser?.id || '') === String(id)) return sum;
    return sum + (Number(row?.unread) || 0);
  }, 0));
  const peopleUnread = $derived((ui.incoming || []).length);
  const inboxBadge = $derived((ui.incoming || []).length + (ui.missedCalls || []).length + Object.values(ui.activity.channels || {}).reduce((sum, row) => sum + (Number(row?.mentions) || 0), 0));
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

  function home() {
    ui.menuOpen = false;
    closeAccount();
    if (ui.hub === 'home') {
      phoneBrowse();
      return;
    }
    showHome();
  }

  function messages() {
    ui.menuOpen = false;
    closeAccount();
    showMessages();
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

  function discover() {
    ui.menuOpen = false;
    closeAccount();
    if (onDiscover) {
      phoneBrowse();
      return;
    }
    showDiscover();
  }

  function vault() {
    ui.menuOpen = false;
    closeAccount();
    if (onVault) {
      phoneBrowse();
      return;
    }
    showVault();
  }

  function openInbox() {
    closeAccount();
    ui.inboxOpen = !ui.inboxOpen;
    if (ui.inboxOpen) pollActivity().catch(() => {});
  }

  function count(n) {
    return n > 99 ? '99+' : String(n);
  }
</script>

<div class="rail-wrap">
  <aside class="rail">
  <button class="rail-logo" title="Nebula" onclick={home}>
    <img src="./logo.webp?v=3" alt="" />
  </button>
  <button class="rail-tab" class:on={onHome} title="Home" onclick={home}>
    <Home size={22} />
    <span>Home</span>
  </button>
  <button class="rail-tab" class:on={onPeople} title={t('Friends')} onclick={people}>
    <Users size={22} />
    <span>{t('Friends')}</span>
    {#if peopleUnread}<em class="rail-count">{count(peopleUnread)}</em>{/if}
  </button>
  <button class="rail-tab" class:on={onMessages} title={t('Messages')} onclick={messages}>
    <MessageSquare size={22} />
    <span>{t('Messages')}</span>
    {#if chatUnread}<em class="rail-count">{count(chatUnread)}</em>{/if}
  </button>
  <button class="rail-tab" class:on={onDiscover} title={t('Discover')} onclick={discover}>
    <Compass size={22} />
    <span>{t('Discover')}</span>
  </button>
  <button class="rail-tab" class:on={onVault} title="Vault" onclick={vault}>
    <Lock size={22} />
    <span>Vault</span>
  </button>
  <span class="rail-spacer"></span>
  <button type="button" class="rail-me" title={ui.me?.displayName || ui.me?.username || 'Account'} onclick={toggleAccount}>
    <Avatar user={ui.me} size={40} />
  </button>
  <button type="button" class="rail-foot inbox-btn" title="Notifications" onclick={openInbox}>
    <Bell size={18} />
    {#if inboxBadge}<em class="rail-count">{count(inboxBadge)}</em>{/if}
  </button>
  <button type="button" class="rail-foot" title={t('Settings')} onclick={() => openAccountPage('profile')}>
    <Settings size={18} />
  </button>
  </aside>
  {#if accountOpen}
    <div class="rail-account rail-account-bottom" role="dialog" aria-label="Account">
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
  {#if ui.inboxOpen}
    <Inbox />
  {/if}
</div>
