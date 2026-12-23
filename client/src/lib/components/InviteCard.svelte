<script module>
  const loaded = new Map();
</script>

<script>
  import { BadgeCheck, ChevronRight, Compass, Gamepad2, GraduationCap, Hash, LogIn, MessageSquare, Music, Plus, Star, Users } from '@lucide/svelte';
  import { api } from '../api.js';
  import { openServer, toast, ui } from '../state.svelte.js';
  import { cleanDiscoverTags, discoverTagLabel } from '../format.js';
  import { clipBlurb } from '../serverface.js';
  import Photo from './Photo.svelte';

  const CHIP_ICONS = {
    chat: MessageSquare,
    gaming: Gamepad2,
    anime: Star,
    music: Music,
    tech: Compass,
    social: Users,
    education: GraduationCap,
  };

  let { slug = '' } = $props();
  let card = $state(null);
  let missing = $state(false);
  let joining = $state(false);

  function load(code) {
    if (!loaded.has(code)) {
      loaded.set(code, api('/api/invites/' + encodeURIComponent(code)).then((data) => data.invite || null).catch(() => null));
    }
    return loaded.get(code);
  }

  $effect(() => {
    const code = String(slug || '').toLowerCase();
    if (!code) return;
    let stop = false;
    missing = false;
    card = null;
    load(code).then((invite) => {
      if (stop) return;
      if (!invite) missing = true;
      else card = invite;
    });
    return () => { stop = true; };
  });

  const extra = $derived.by(() => {
    const servers = ui.servers || [];
    const code = String(slug || '').toLowerCase();
    return servers.find((server) =>
      (card?.serverId && String(server.id) === String(card.serverId)) ||
      (server.slug && String(server.slug).toLowerCase() === code) ||
      (card?.name && server.name === card.name)
    ) || null;
  });
  const bannerUrl = $derived(String(card?.bannerUrl || extra?.bannerUrl || '').trim());
  const about = $derived(String(card?.about || extra?.about || card?.tagline || extra?.tagline || '').replace(/\s+/g, ' ').trim());
  const blurb = $derived(clipBlurb(about));
  const official = $derived(!!(card?.official || extra?.official));
  const chips = $derived.by(() => {
    const tags = cleanDiscoverTags(card?.tags?.length ? card.tags : extra?.tags);
    const rows = [{ id: 'chat', label: 'Chat', icon: MessageSquare }];
    for (const tag of tags) {
      if (rows.length >= 3) break;
      rows.push({ id: tag, label: discoverTagLabel(tag), icon: CHIP_ICONS[tag] || Hash });
    }
    return { rows, more: tags.length > 2 };
  });

  async function join() {
    if (!card || joining) return;
    if (card.joined && card.serverId) {
      await openServer(card.serverId);
      return;
    }
    joining = true;
    try {
      const data = await api('/api/invites/' + encodeURIComponent(slug) + '/join', { method: 'POST', body: {} });
      if (data.pending) toast('Request sent. An owner has to accept you.');
      else if (data.server) {
        card = { ...card, joined: true, serverId: data.server.id, members: Math.max(card.members, 1) };
        loaded.set(String(slug || '').toLowerCase(), Promise.resolve(card));
        await openServer(data.server.id);
      }
    } catch (err) {
      toast(err.message || 'Could not join that server');
    } finally {
      joining = false;
    }
  }
</script>

{#if card}
  <article class="invite-card">
    <div class="invite-hero" style="background:{card.color || extra?.color || '#7c4dff'}">
      {#if bannerUrl}<Photo url={bannerUrl} fill />{/if}
    </div>
    <div class="invite-body">
      <div class="invite-head">
        <span class="invite-face" style="background:{card.color || extra?.color || '#7c4dff'}">
          {#if card.iconUrl || extra?.iconUrl}<Photo url={card.iconUrl || extra?.iconUrl} fill />{:else}{card.icon || '?'}{/if}
        </span>
        <div class="invite-names">
          <strong>
            {card.name}
            {#if official}<BadgeCheck size={16} />{/if}
          </strong>
          <p class="invite-about" title={about || 'A community on Nebula.'}>{blurb || 'A community on Nebula.'}</p>
        </div>
      </div>
      <div class="invite-stats">
        <span><i class:on={card.online > 0}></i> {card.online} Online</span>
        <em></em>
        <span><Users size={14} /> {card.members} {card.members === 1 ? 'Member' : 'Members'}</span>
      </div>
      <div class="invite-chips">
        {#each chips.rows as chip (chip.id)}
          {@const Icon = chip.icon}
          <span><Icon size={13} strokeWidth={2.2} /> {chip.label}</span>
        {/each}
        {#if chips.more}<span><Plus size={13} strokeWidth={2.2} /> More</span>{/if}
      </div>
      <button type="button" class="invite-join" disabled={joining} onclick={join}>
        <LogIn size={16} />
        <b>{joining ? 'Joining…' : card.joined ? 'Open' : 'Join Server'}</b>
        <ChevronRight size={16} />
      </button>
    </div>
  </article>
{:else if missing}
  <p class="invite-missing">Invite expired</p>
{/if}
