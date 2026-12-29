<script>
  import { Inbox, X, Check, ChevronDown } from '@lucide/svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import { ui, markAllRead, openMention, openServer, pickChannel, friendAct, showFriends, showAddFriend } from '../state.svelte.js';

  let { embedded = false, panel = false } = $props();
  let tab = $state('you');

  function closeInbox() {
    ui.inboxOpen = false;
    if (panel) ui.dock = '';
    if (embedded) ui.userSettings = false;
  }

  const mentionCount = $derived(Object.values(ui.activity.channels || {}).reduce((sum, row) => sum + (Number(row?.mentions) || 0), 0));
  const unreadCount = $derived(Object.values(ui.activity.channels || {}).reduce((sum, row) => sum + (Number(row?.unread) || 0), 0) + Object.values(ui.activity.dms || {}).reduce((sum, row) => sum + (Number(row?.unread) || 0), 0));

  const unreadRows = $derived.by(() => {
    const rows = [];
    for (const [id, note] of Object.entries(ui.activity.channels || {})) {
      const server = (ui.servers || []).find((item) => item.id === note.serverId);
      const channel = note.serverId === ui.serverId ? (ui.channels || []).find((item) => item.id === id) : null;
      rows.push({
        id,
        serverId: note.serverId,
        serverName: server?.name || 'Server',
        channelName: channel?.name || 'channel',
        mentions: note.mentions || 0,
        unread: note.unread || 0,
      });
    }
    rows.sort((a, b) => (b.mentions - a.mentions) || (b.unread - a.unread));
    return rows;
  });

  function mentionLine(text) {
    const value = String(text || '').trim();
    if (!value || value.startsWith('NEB2.')) return 'Mentioned you';
    return value;
  }

  function ago(iso) {
    const then = typeof iso === 'number' ? iso : Date.parse(iso || '');
    if (!then) return '';
    const diff = Date.now() - then;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return Math.max(1, Math.round(diff / 60000)) + 'm';
    if (diff < 86400000) return Math.round(diff / 3600000) + 'h';
    return Math.round(diff / 86400000) + 'd';
  }

  function count(n) {
    return n > 99 ? '99+' : String(n);
  }

  async function openUnread(row) {
    closeInbox();
    if (row.serverId && row.serverId !== ui.serverId) await openServer(row.serverId);
    const channel = (ui.channels || []).find((item) => item.id === row.id);
    if (channel) pickChannel(channel);
  }
</script>

<div class="inbox-pop" class:inbox-page={embedded} class:inbox-panel={panel} class:inbox-rail={!embedded && !panel} onclick={(e) => e.stopPropagation()}>
  {#if !panel}
  <div class="inbox-h">
    <strong>{#if embedded}<Inbox size={16} /> {/if}Inbox</strong>
    {#if !embedded}
      <button type="button" class="rail-account-chev" title="Close" onclick={() => (ui.inboxOpen = false)}><ChevronDown size={18} /></button>
    {/if}
  </div>
  {/if}
  <div class="inbox-tabs" role="tablist" aria-label="Inbox">
    <button type="button" role="tab" aria-selected={tab === 'you'} class:on={tab === 'you'} onclick={() => (tab = 'you')}>For you {#if ui.incoming.length || (ui.missedCalls || []).length}<em>{count(ui.incoming.length + (ui.missedCalls || []).length)}</em>{/if}</button>
    <button type="button" role="tab" aria-selected={tab === 'mentions'} class:on={tab === 'mentions'} onclick={() => (tab = 'mentions')}>Mentions {#if mentionCount}<em>{count(mentionCount)}</em>{/if}</button>
    <button type="button" role="tab" aria-selected={tab === 'unreads'} class:on={tab === 'unreads'} onclick={() => (tab = 'unreads')}>Unreads {#if unreadCount}<em>{count(unreadCount)}</em>{/if}</button>
  </div>
  <button type="button" class="inbox-read" onclick={markAllRead}><Check size={14} /> Mark all read</button>
  <div class="inbox-body">
    {#if tab === 'you'}
      {#each ui.missedCalls || [] as call (call.id)}
        <article class="inbox-row">
          <Avatar user={call.from} size={32} />
          <div class="inbox-copy">
            <strong>Missed call from <Name user={call.from} /></strong>
            <span>{ago(call.at)}</span>
          </div>
        </article>
      {/each}
      {#each ui.incoming as person (person.id)}
        <article class="inbox-row">
          <Avatar user={person} size={32} />
          <div class="inbox-copy">
            <strong><Name user={person} /> sent you a friend request</strong>
            <span>Incoming request</span>
          </div>
          <button class="btn icon" title="Accept" onclick={() => friendAct('accept', { userId: person.id })}><Check size={14} /></button>
          <button class="btn icon" title="Ignore" onclick={() => friendAct('decline', { userId: person.id })}><X size={14} /></button>
        </article>
      {/each}
      {#if !(ui.missedCalls || []).length && !ui.incoming.length}
        <div class="empty-note">
          <strong>You're all caught up</strong>
          <p>Friend requests and missed calls show up here.</p>
          <button class="btn brand empty-act" type="button" onclick={() => { closeInbox(); showAddFriend(); }}>Find friends</button>
        </div>
      {/if}
    {:else if tab === 'mentions'}
      {#if mentionCount}
        <p class="inbox-total">{count(mentionCount)} mention{mentionCount === 1 ? '' : 's'}</p>
      {/if}
      {#each ui.mentions as row (row.id)}
        <button type="button" class="inbox-row" onclick={() => { closeInbox(); openMention(row); }}>
          <Avatar user={row.author} size={32} dot={false} />
          <div class="inbox-copy">
            <strong><Name user={row.author} /></strong>
            <span>{row.serverName} · #{row.channelName} · {ago(row.at)}</span>
            <p>{mentionLine(row.content)}</p>
          </div>
          <i class="inbox-dot"></i>
        </button>
      {:else}
        <div class="empty-note">
          <strong>{mentionCount ? count(mentionCount) + ' mentions' : "You're all caught up"}</strong>
          <p>{mentionCount ? 'Open a server to catch up on mentions.' : 'Mentions of you will show up here.'}</p>
        </div>
      {/each}
    {:else}
      {#each unreadRows as row (row.id)}
        <button type="button" class="inbox-row unread-row" onclick={() => openUnread(row)}>
          <div class="inbox-copy">
            <strong>{row.serverName} · #{row.channelName}</strong>
          </div>
          {#if row.mentions}<em class="pill-count">@{count(row.mentions)}</em>{/if}
          <em class="quiet-count">{count(row.unread)}</em>
        </button>
      {:else}
        <div class="empty-note">
          <strong>You're all caught up</strong>
          <p>Channels with new messages show up here.</p>
        </div>
      {/each}
    {/if}
  </div>
</div>
