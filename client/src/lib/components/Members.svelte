<script>
  import { ChevronLeft, Gamepad2, Search } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import NameExtras from './NameExtras.svelte';
  import { shortBio, playingName } from '../format.js';
  import { ui, openPopout, peekProfile, openMemberMenu } from '../state.svelte.js';
  import { presenceDot, countsAsOnline } from '../seen.js';
  import { t } from '../i18n.svelte.js';
  import { prefs } from '../prefs.svelte.js';
  let { variant = 'chat' } = $props();
  let memberQuery = $state('');
  const home = $derived(variant === 'home');
  const q = $derived(memberQuery.trim().toLowerCase());
  function nameOf(m) {
    return ((m?.displayName || '') + ' ' + (m?.username || '') + ' ' + (m?.nick || '')).toLowerCase();
  }
  function shown(m) {
    if (m.id === ui.me?.id && ui.me) {
      return {
        ...m,
        username: ui.me.username || m.username,
        displayName: ui.me.displayName || m.displayName,
        nameEffect: ui.me.nameEffect || m.nameEffect || '',
        nameFont: ui.me.nameFont || m.nameFont || '',
        nameColors: ui.me.nameColors && ui.me.nameColors.length ? ui.me.nameColors : (m.nameColors || []),
        avatarUrl: ui.me.avatarUrl || m.avatarUrl,
        avatarColor: ui.me.avatarColor || m.avatarColor,
        bio: ui.me.bio ?? m.bio,
        activity: ui.me.activity || m.activity || '',
        roleIcon: m.roleIcon || '',
        showcase: ui.me.showcase || null,
        showcaseBadge: ui.me.showcaseBadge || '',
        serverOwner: !!m.serverOwner,
        badges: ui.me.badges || m.badges,
        staff: ui.me.staff || m.staff,
        developer: !!(ui.me.developer || m.developer),
      };
    }
    return m;
  }
  function previewRoleColor(m) {
    const preview = ui.roleColorPreview;
    if (!preview?.roleId) return m.roleColor || '';
    const roles = [...(m.roles || [])].sort((a, b) => (b.position || 0) - (a.position || 0));
    const top = roles.find((role) => role && role.id !== 'everyone' && role.id !== 'owner');
    if (!top || top.id !== preview.roleId) return m.roleColor || '';
    return preview.color || '';
  }
  function nameInk(m) {
    const person = shown(m);
    if (person?.nameEffect) return '';
    return previewRoleColor(m) || m.accentColor || 'inherit';
  }
  function hoistOf(member) {
    const saved = new Map((ui.roles || []).map((role) => [role.id, role]));
    const roles = (member?.roles || []).map((role) => {
      const full = saved.get(role?.id);
      if (!full) return role;
      return { ...full, ...role, hoist: role?.hoist != null ? role.hoist : full.hoist, position: role?.position != null ? role.position : full.position };
    }).filter((role) => role && role.hoist && role.id !== 'everyone' && role.id !== 'here' && role.id !== 'owner');
    roles.sort((a, b) => (b.position || 0) - (a.position || 0));
    return roles[0] || null;
  }
  const grouped = $derived.by(() => {
    const online = [];
    const idle = [];
    const dnd = [];
    const offline = [];
    const buckets = new Map();
    for (const member of ui.members || []) {
      if (q && !nameOf(member).includes(q)) continue;
      const dot = presenceDot(member);
      if (dot === 'offline') {
        offline.push(member);
        continue;
      }
      if (home) {
        online.push(member);
        continue;
      }
      const role = hoistOf(member);
      if (role && !home) {
        if (!buckets.has(role.id)) buckets.set(role.id, { role, members: [] });
        buckets.get(role.id).members.push(member);
        continue;
      }
      if (dot === 'idle') idle.push(member);
      else if (dot === 'dnd') dnd.push(member);
      else if (countsAsOnline(member)) online.push(member);
      else offline.push(member);
    }
    const roles = [...buckets.values()].sort((a, b) => (b.role.position || 0) - (a.role.position || 0));
    return { roles, online, idle, dnd, offline };
  });
</script>

{#snippet person(m)}
  <button class="member" onpointerenter={() => peekProfile(m)} onclick={(e) => openPopout(m, e.clientX, e.clientY)} oncontextmenu={(e) => openMemberMenu(e, m)}>
    <Avatar user={m} size={34} />
    <div class="meta">
      <div class="name-row"><strong><Name user={shown(m)} color={nameInk(m)} /></strong>{#if m.bot}<span class="bot-tag">BOT</span>{/if}<NameExtras user={shown(m)} /></div>
      {#if prefs.showFriendActivity !== false && playingName(shown(m))}
        <span class="playing"><Gamepad2 size={12} /> Playing {playingName(shown(m))}</span>
      {:else if shortBio(shown(m).bio)}
        <span>{shortBio(shown(m).bio)}</span>
      {/if}
    </div>
  </button>
{/snippet}

<aside class="members" class:home-members={home}>
  <button type="button" class="phone-people-back" onclick={() => (ui.phone = home ? 'chat' : 'chat')}><ChevronLeft size={18} /> {home ? 'Back' : 'Back to chat'}</button>
  {#if home}
    <div class="mem-head">
      <strong>Members</strong>
      <label class="mem-search">
        <Search size={15} />
        <input placeholder="Search members" bind:value={memberQuery} />
      </label>
    </div>
  {/if}
  {#if !grouped.roles.length && !grouped.online.length && !grouped.idle.length && !grouped.dnd.length && !grouped.offline.length}
    <div class="cat">{t('Online')} — 0</div>
  {/if}
  {#each grouped.roles as group (group.role.id)}
    <div class="cat role-cat">{group.role.name} — {group.members.length}</div>
    {#each group.members as m (m.id)}
      {@render person(m)}
    {/each}
  {/each}
  {#if grouped.online.length}
    <div class="cat">{t('Online')} — {grouped.online.length}</div>
    {#each grouped.online as m (m.id)}
      {@render person(m)}
    {/each}
  {/if}
  {#if grouped.idle.length}
    <div class="cat">{t('Idle')} — {grouped.idle.length}</div>
    {#each grouped.idle as m (m.id)}
      {@render person(m)}
    {/each}
  {/if}
  {#if grouped.dnd.length}
    <div class="cat">{t('Do not disturb')} — {grouped.dnd.length}</div>
    {#each grouped.dnd as m (m.id)}
      {@render person(m)}
    {/each}
  {/if}
  {#if grouped.offline.length}
    <div class="cat">{t('Offline')} — {grouped.offline.length}</div>
    {#each grouped.offline as m (m.id)}
      {@render person(m)}
    {/each}
  {/if}
</aside>
