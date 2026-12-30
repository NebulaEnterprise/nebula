<script>
  import { Activity, Bell, BellOff, CalendarDays, ChevronLeft, ChevronRight, FileText, Image as ImageIcon, Info, Link2, MessagesSquare, MoreHorizontal, Pin, Search, Sparkles, Star, UserPlus, Users } from '@lucide/svelte';
  import Photo from './Photo.svelte';
  import Avatar from './Avatar.svelte';
  import Name from './Name.svelte';
  import FullPhoto from './FullPhoto.svelte';
  import { hasBit, PERM } from '../format.js';
  import { fileUrl, api } from '../api.js';
  import { isSealedText } from '../vault.js';
  import {
    ui, openServer, openServerSettings, openPopout, hasPerm, toast,
    pickChannel, isVoiceRoom, revealList, serverMuted, serverInvite,
  } from '../state.svelte.js';
  import {
    isFavoriteServer,
    memberCountOf,
    onlineCountOf,
    serverAbout,
    serverFace,
    toggleFavoriteServer,
  } from '../serverface.js';

  let moreOpen = $state(false);
  let aboutOpen = $state(false);
  let favTick = $state(0);
  let shareTab = $state('media');
  let pins = $state([]);
  let media = $state([]);
  let docs = $state([]);
  let full = $state('');

  $effect(() => {
    ui.serverId;
    aboutOpen = false;
    moreOpen = false;
    shareTab = 'media';
    pins = [];
    media = [];
    docs = [];
    full = '';
  });

  $effect(() => {
    if (!moreOpen) return;
    const onKey = (event) => { if (event.key === 'Escape') moreOpen = false; };
    const away = (event) => {
      const node = event.target;
      if (node instanceof Element && node.closest('.home-more, .home-dots')) return;
      moreOpen = false;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', away);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', away);
    };
  });

  const server = $derived.by(() => {
    favTick;
    return ui.serverMeta || (ui.servers || []).find((row) => String(row.id) === String(ui.serverId)) || null;
  });
  const face = $derived(serverFace(server || {}));
  const fav = $derived.by(() => {
    favTick;
    return isFavoriteServer(ui.serverId);
  });
  const about = $derived(serverAbout(server) || ui.about || '');
  const aboutShort = $derived(about.length > 140 && !aboutOpen ? about.slice(0, 132).replace(/\s+\S*$/, '') + '…' : about);
  const canInvite = $derived(hasPerm(PERM.INVITE) || hasPerm(PERM.ADMIN) || !!server?.owner);
  const canManage = $derived(!!(server?.owner || hasBit(server?.permissions, PERM.ADMIN) || hasBit(server?.permissions, PERM.MANAGE_SERVER) || hasPerm(PERM.MANAGE_SERVER)));
  const canManageEvents = $derived(canManage || hasPerm(PERM.MANAGE_EVENTS));
  const onlineN = $derived(onlineCountOf(server) < 0 ? (ui.members || []).filter((m) => m && m.status && m.status !== 'offline').length : onlineCountOf(server));
  const memberN = $derived(memberCountOf(server) < 0 ? (ui.members || []).length : memberCountOf(server));
  const muted = $derived.by(() => {
    ui.muteTick;
    ui.serverId;
    return serverMuted();
  });
  const textRooms = $derived.by(() => {
    const list = ui.channels || [];
    return list.filter((c) => c && c.type === 'text' && !isVoiceRoom(c));
  });
  const textChannel = $derived(textRooms[0] || (ui.channels || []).find((c) => c && c.type === 'text') || null);
  const showMembersCard = $derived(ui.seeMembers !== false);
  const upcoming = $derived.by(() => (ui.events || [])
    .filter((ev) => ev && ev.status !== 'cancelled')
    .slice()
    .sort((a, b) => Date.parse(a.start || 0) - Date.parse(b.start || 0)));
  const nextEvent = $derived(upcoming[0] || null);
  const links = $derived(ui.links || []);
  const pinMsg = $derived(pins[0] || null);
  const pinLine = $derived.by(() => {
    const msg = pinMsg;
    if (!msg) return '';
    const text = String(msg.content || '').replace(/\[\[(?:gif|sticker):[^\]]+\]\]/g, '').trim();
    if (!text || isSealedText(text)) return msg.files?.length ? 'Pinned attachment' : '';
    return text;
  });
  const aboutArt = $derived(ui.bannerUrl || '');
  const createdLabel = $derived.by(() => {
    if (!ui.showCreatedAt) return '';
    const n = Date.parse(ui.createdAt || '');
    if (!n) return '';
    return 'Created ' + new Date(n).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  });
  const homeLink = $derived.by(() => {
    if (!ui.showInviteLink) return '';
    const slug = ui.inviteSlug || ui.serverMeta?.slug || '';
    return slug ? 'nebulaapp.space/' + slug : '';
  });
  const showEventMeta = $derived(!!(createdLabel || homeLink));

  const activity = $derived.by(() => {
    const rows = [];
    const seen = new Set();
    for (const row of ui.mentions || []) {
      if (row.serverId && String(row.serverId) !== String(ui.serverId)) continue;
      const key = String(row.id || row.messageId || rows.length);
      if (seen.has(key)) continue;
      seen.add(key);
      const who = row.author || row.user || null;
      const text = String(row.content || row.preview || '').trim();
      rows.push({
        id: key,
        who,
        name: who?.displayName || who?.username || row.serverName || 'Someone',
        line: !text || text.startsWith('NEB2.') ? 'New activity' : text,
        at: row.createdAt || row.at || '',
      });
      if (rows.length >= 4) break;
    }
    if (!rows.length) {
      for (const [id, note] of Object.entries(ui.activity.channels || {})) {
        if (String(note.serverId || '') !== String(ui.serverId || '')) continue;
        if (!(note.unread || note.mentions)) continue;
        rows.push({
          id: 'u-' + id,
          who: null,
          name: (ui.channels || []).find((ch) => String(ch.id) === String(id))?.name || 'Channel',
          line: note.mentions ? 'Mentioned you' : 'New messages',
          at: '',
        });
        if (rows.length >= 4) break;
      }
    }
    return rows;
  });

  $effect(() => {
    const id = String(ui.serverId || '');
    const rooms = textRooms.slice(0, 4);
    if (!id || !rooms.length) return;
    let stop = false;
    Promise.all(rooms.flatMap((ch) => {
      const q = 'channelId=' + encodeURIComponent(ch.id) + '&serverId=' + encodeURIComponent(id);
      return [
        api('/api/room/pins?' + q).then((data) => data.messages || []).catch(() => []),
        api('/api/room/media?' + q + '&kind=all&user=anyone').then((data) => data.files || []).catch(() => []),
      ];
    })).then(async (chunks) => {
      if (stop || String(ui.serverId) !== id) return;
      const pinMsgs = [];
      const files = [];
      for (let i = 0; i < chunks.length; i += 2) {
        pinMsgs.push(...(chunks[i] || []));
        files.push(...(chunks[i + 1] || []));
      }
      pins = await revealList(pinMsgs);
      const shots = [];
      const other = [];
      const seen = new Set();
      for (const file of files) {
        if (!file?.url || file.kind === 'audio' || file.voice) continue;
        const key = String(file.messageId || '') + '|' + String(file.url);
        if (seen.has(key)) continue;
        seen.add(key);
        const name = file.name || file.url || '';
        const image = file.kind === 'image' || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(name);
        const video = file.kind === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(name);
        if (image || video) shots.push(file);
        else other.push(file);
      }
      media = shots.slice(-12).reverse();
      docs = other.slice(-8).reverse();
    }).catch(() => {});
    return () => { stop = true; };
  });

  function when(iso) {
    const n = typeof iso === 'number' ? iso : Date.parse(iso || '');
    if (!n) return '';
    const d = new Date(n);
    const now = new Date();
    const same = d.toDateString() === now.toDateString();
    const yest = new Date(now);
    yest.setDate(now.getDate() - 1);
    const time = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    if (same) return 'Today at ' + time;
    if (d.toDateString() === yest.toDateString()) return 'Yesterday at ' + time;
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' at ' + time;
  }

  function eventWhen(ev) {
    if (!ev) return 'Check upcoming events';
    if (ev.status === 'live') return 'Happening now';
    const at = ev.start ? new Date(ev.start) : null;
    if (!at || Number.isNaN(at.getTime())) return ev.when || 'Scheduled';
    const mins = Math.round((at.getTime() - Date.now()) / 60000);
    if (mins < -1) return at.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    if (mins < 60) return 'in ' + Math.max(1, mins) + ' min';
    if (mins < 60 * 24) return 'in ' + Math.round(mins / 60) + ' hr';
    return at.toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function goChat(dock = '') {
    const ch = textChannel;
    if (ch) pickChannel(ch);
    else openServer(ui.serverId).catch((err) => toast(err.message || 'Could not open that server'));
    if (dock) ui.dock = dock;
  }

  function exploreServer() {
    goChat();
  }

  function exploreMembers() {
    ui.phone = 'people';
    ui.showMembers = true;
    const node = document.querySelector('.members.home-members .mem-search input');
    if (node) node.focus();
  }

  function openEvents() {
    if (canManageEvents) return openServerSettings('events');
    const ev = nextEvent;
    const id = ev?.announceChannelId || ev?.channelId || '';
    const ch = (ui.channels || []).find((row) => String(row.id) === String(id) && row.type === 'text');
    if (ch) pickChannel(ch);
    else goChat();
  }

  function invite() {
    if (!canInvite) {
      toast('You cannot invite people here');
      return;
    }
    ui.dialog = { kind: 'invite' };
  }

  function notify() {
    ui.dialog = { kind: 'notify' };
  }

  async function copyHomeLink() {
    const slug = ui.inviteSlug || ui.serverMeta?.slug || '';
    const link = serverInvite(slug, ui.serverId) || (homeLink ? 'https://' + homeLink : '');
    if (!link) return;
    try { await navigator.clipboard.writeText(link); } catch (_) {}
    toast('Invite link copied');
  }

  function star() {
    toggleFavoriteServer(ui.serverId);
    favTick += 1;
  }

  function runMore(act) {
    moreOpen = false;
    if (act === 'chat') return exploreServer();
    if (act === 'search') return goChat('search');
    if (act === 'notify') return notify();
    if (act === 'events') return openEvents();
    if (act === 'favorite') return star();
    if (act === 'settings') return openServerSettings('overview');
    if (act === 'leave') ui.dialog = { kind: 'leave-server' };
  }

  function seeAll() {
    ui.inboxOpen = true;
  }

  function seeShare() {
    goChat('media');
  }

  function shotKind(file) {
    const name = file?.name || file?.url || '';
    return file?.kind === 'video' || /\.(mp4|webm|mov)(\?|$)/i.test(name);
  }
</script>

<div class="home-dash">
  {#if server}
    {#key ui.serverId}
      <div class="home-dash-in">
        {#if about}
          <aside class="home-chip">
            <Star size={14} />
            <span>{about.slice(0, 72)}</span>
          </aside>
        {/if}
        <button type="button" class="phone-back home-phone-back" title="Back" onclick={() => (ui.phone = 'browse')}><ChevronLeft size={22} /></button>
        <section class="home-id">
          <span class="home-icon" style="--srv:{face.color}">
            {#if face.image}<Photo url={face.image} fill />{:else}{face.mark}{/if}
          </span>
          <div class="home-id-copy">
            <h1>
              {server.name}
              <button type="button" class="home-star" class:on={fav} title={fav ? 'Unfavorite' : 'Favorite'} onclick={star}><Star size={18} /></button>
            </h1>
            {#if about}<p>{about.slice(0, 160)}</p>{/if}
            <div class="home-counts">
              <span><i class="srv-dot"></i> {onlineN < 0 ? 0 : onlineN} Online</span>
              <span>{memberN < 0 ? 0 : memberN} {memberN === 1 ? 'Member' : 'Members'}</span>
            </div>
            <div class="home-id-acts">
              {#if canInvite}
                <button type="button" class="home-invite" onclick={invite}><UserPlus size={15} /> Invite</button>
              {/if}
              <button type="button" class="home-open" onclick={exploreServer}>Open Chat</button>
              {#if textChannel}
                <button type="button" class="home-ico-btn" title="Search" onclick={() => goChat('search')}><Search size={16} /></button>
              {/if}
              <button type="button" class="home-ico-btn" class:muted={muted} title="Notifications" onclick={notify}>
                {#if muted}<BellOff size={16} />{:else}<Bell size={16} />{/if}
              </button>
              <button type="button" class="home-ico-btn home-dots" title="Server options" onclick={() => (moreOpen = !moreOpen)}><MoreHorizontal size={18} /></button>
            </div>
            {#if moreOpen}
              <div class="home-more" role="menu">
                <button type="button" onclick={() => runMore('chat')}>Open chat</button>
                {#if textChannel}<button type="button" onclick={() => runMore('search')}>Search messages</button>{/if}
                <button type="button" onclick={() => runMore('notify')}>Notifications</button>
                <button type="button" onclick={() => runMore('events')}>Events</button>
                <button type="button" onclick={() => runMore('favorite')}>{fav ? 'Remove favorite' : 'Mark as favorite'}</button>
                {#if canManage}<button type="button" onclick={() => runMore('settings')}>Server settings</button>{/if}
                {#if !server.official && String(server.id) !== 'nebula-official'}
                  <button type="button" class="danger" onclick={() => runMore('leave')}>Leave server</button>
                {/if}
              </div>
            {/if}
          </div>
        </section>

        <div class="home-actions">
          <button type="button" class="home-action" onclick={exploreServer}>
            <span class="home-action-ico"><MessagesSquare size={22} /></span>
            <span>
              <strong>Chat</strong>
              <small>Start chatting</small>
            </span>
            <em><ChevronRight size={18} /></em>
          </button>
          {#if showMembersCard}
            <button type="button" class="home-action" onclick={exploreMembers}>
              <span class="home-action-ico"><Users size={22} /></span>
              <span>
                <strong>Members</strong>
                <small>Browse people</small>
              </span>
              <em><ChevronRight size={18} /></em>
            </button>
          {/if}
          <div class="home-action-col">
            {#if showEventMeta}
              <div class="home-event-meta">
                {#if createdLabel}<span>{createdLabel}</span>{/if}
                {#if homeLink}
                  <button type="button" class="home-event-link" onclick={copyHomeLink} title="Copy invite link">
                    <Link2 size={12} /> {homeLink}
                  </button>
                {/if}
              </div>
            {/if}
            <button type="button" class="home-action" onclick={openEvents}>
              <span class="home-action-ico"><CalendarDays size={22} /></span>
              <span>
                <strong>Events</strong>
                <small>{nextEvent ? (nextEvent.title || 'Event') + ' · ' + eventWhen(nextEvent) : 'Check upcoming events'}</small>
              </span>
              <em><ChevronRight size={18} /></em>
            </button>
          </div>
        </div>

        <div class="home-lower">
          <div class="home-col">
            <section class="home-card home-share">
              <header class="home-card-h">
                <h2><Sparkles size={16} /> Shared Content</h2>
                <button type="button" class="home-more-link" onclick={seeShare}>See all →</button>
              </header>
              <div class="home-share-tabs">
                <button type="button" class:on={shareTab === 'media'} onclick={() => (shareTab = 'media')}><ImageIcon size={13} /> Media</button>
                <button type="button" class:on={shareTab === 'files'} onclick={() => (shareTab = 'files')}><FileText size={13} /> Files</button>
                <button type="button" class:on={shareTab === 'links'} onclick={() => (shareTab = 'links')}><Link2 size={13} /> Links</button>
              </div>
              {#if shareTab === 'media'}
                <div class="home-share-grid">
                  {#if media.length}
                    {#each media.slice(0, 6) as file, index (`${file.messageId || file.url}-${index}`)}
                      <button type="button" class="home-share-shot" onclick={() => (full = file.url)}>
                        {#if shotKind(file)}
                          <video src={fileUrl(file.url)} muted playsinline></video>
                        {:else}
                          <Photo url={file.url} fill />
                        {/if}
                      </button>
                    {/each}
                  {:else}
                    {#each [0, 1, 2, 3, 4, 5] as slot (slot)}
                      <span class="home-share-shot empty"></span>
                    {/each}
                  {/if}
                </div>
                {#if !media.length}
                  <p class="home-card-empty">Photos and videos shared in this server show up here.</p>
                {/if}
              {:else if shareTab === 'files'}
                {#if docs.length}
                  <div class="home-share-files">
                    {#each docs.slice(0, 6) as file, index (`${file.messageId || file.url}-doc-${index}`)}
                      <a class="home-share-file" href={fileUrl(file.url)} target="_blank" rel="noreferrer">
                        <FileText size={16} />
                        <span>{file.name || 'File'}</span>
                      </a>
                    {/each}
                  </div>
                {:else}
                  <p class="home-card-empty">Files people upload here will land in this list.</p>
                {/if}
              {:else if links.length}
                <div class="home-links home-share-links">
                  {#each links as link}
                    <a href={link.url} target="_blank" rel="noreferrer">{link.label || link.url}</a>
                  {/each}
                </div>
              {:else}
                <p class="home-card-empty">Add links in server settings to show them here.</p>
              {/if}
            </section>

            <article class="home-about">
              <h2><Info size={16} /> About This Server</h2>
              <div class="home-about-row">
                <span class="home-about-art" style="--srv:{face.color}">
                  {#if aboutArt}<Photo url={aboutArt} fill />
                  {:else if face.image}<Photo url={face.image} fill />
                  {:else}{face.mark}{/if}
                </span>
                <div class="home-about-copy">
                  <p>{aboutShort || 'A community on Nebula. Meet people, share what you love, and hang out.'}</p>
                  {#if links.length}
                    <div class="home-links">
                      {#each links as link}
                        <a href={link.url} target="_blank" rel="noreferrer">{link.label || link.url}</a>
                      {/each}
                    </div>
                  {/if}
                  {#if about.length > 140}
                    <button type="button" class="home-more-link" onclick={() => (aboutOpen = !aboutOpen)}>{aboutOpen ? 'Show less' : 'Read more'} →</button>
                  {/if}
                </div>
              </div>
            </article>
          </div>

          <div class="home-col">
            <section class="home-card home-pin">
              <header class="home-card-h">
                <h2><Pin size={16} /> Pinned Message</h2>
                <button type="button" class="home-more-link" onclick={() => goChat('pins')}>View all →</button>
              </header>
              {#if pinMsg}
                <button type="button" class="home-pin-msg" onclick={() => goChat('pins')}>
                  {#if pinMsg.author}
                    <Avatar user={pinMsg.author} size={36} />
                  {/if}
                  <span>
                    <strong>{#if pinMsg.author}<Name user={pinMsg.author} />{:else}Pinned{/if}</strong>
                    {#if pinMsg.createdAt}<em>{when(pinMsg.createdAt)}</em>{/if}
                    <small>{pinLine || 'Pinned attachment'}</small>
                  </span>
                </button>
              {:else}
                <p class="home-card-empty home-pin-empty">Nothing pinned yet. Pin a message in chat to keep it here.</p>
              {/if}
            </section>

            <section class="home-activity">
              <header>
                <h2><Activity size={16} /> Recent Activity</h2>
                <button type="button" onclick={seeAll}>See all →</button>
              </header>
              {#if activity.length}
                {#each activity as row (row.id)}
                  <button type="button" class="home-act" onclick={() => row.who ? openPopout(row.who, 0, 0) : exploreServer()}>
                    {#if row.who}
                      <Avatar user={row.who} size={36} />
                    {:else}
                      <span class="home-act-face" style="--srv:{face.color}">{(row.name || '?').slice(0, 1)}</span>
                    {/if}
                    <span>
                      <strong>{#if row.who}<Name user={row.who} />{:else}{row.name}{/if}</strong>
                      {#if row.at}<em>{when(row.at)}</em>{/if}
                      <small>{row.line}</small>
                    </span>
                  </button>
                {/each}
              {:else}
                <p class="home-act-empty">Mentions and new messages in this server show up here.</p>
              {/if}
            </section>
          </div>
        </div>
      </div>
    {/key}
  {:else}
    <div class="home-empty">
      <strong>Pick a server</strong>
      <p>Choose one from Your Servers, or join a new community.</p>
    </div>
  {/if}
</div>

{#if full}
  <FullPhoto url={full} label="Shared media" onclose={() => (full = '')} />
{/if}
