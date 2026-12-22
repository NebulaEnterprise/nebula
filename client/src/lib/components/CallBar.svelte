<script>
  import { Headphones, HeadphoneOff, Mic, MicOff, Monitor, PhoneOff } from '@lucide/svelte';
  import { nowClock, openDm, openGroup, openServer, openVoiceRoom, toast, ui } from '../state.svelte.js';
  import { leaveVoice, toggleDeafen, toggleMute, toggleShare } from '../voice.js';
  import Avatar from './Avatar.svelte';

  const live = $derived(!!ui.voice);
  const elapsed = $derived.by(() => {
    nowClock.t;
    const start = Number(ui.voice?.joinedAt) || 0;
    return start ? Math.max(0, Date.now() - start) : 0;
  });

  function clock(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
  }

  function callPerson() {
    const voice = ui.voice;
    const channelId = String(voice?.channelId || '');
    if (!channelId.startsWith('dm:') || !ui.me) return null;
    const other = channelId.slice(3).split(':').find((id) => id && id !== String(ui.me.id));
    if (!other) return null;
    const known = (ui.dms || []).find((row) => row.other && String(row.other.id) === String(other));
    return (known && known.other) || voice?.person || { id: other, username: voice?.name || 'user', displayName: voice?.name || 'User' };
  }

  async function backToCall() {
    const voice = ui.voice;
    if (!voice) return;
    try {
      if (voice.serverId === 'call') {
        const channelId = String(voice.channelId || '');
        if (channelId.startsWith('group:')) {
          const id = channelId.slice(6);
          const group = (ui.groups || []).find((row) => String(row.id) === String(id)) || { id, name: voice.name || 'Group' };
          await openGroup(group);
        } else {
          const person = callPerson();
          if (person) await openDm(person);
        }
      } else {
        if (voice.serverId && String(voice.serverId) !== String(ui.serverId)) {
          await openServer(voice.serverId, { keepVoice: true });
        }
        const channel = (ui.channels || []).find((row) => row.id === voice.channelId) || { id: voice.channelId, name: voice.name, type: 'voice' };
        await openVoiceRoom(channel);
      }
      ui.streamUi = { ...(ui.streamUi || {}), view: 'wide', hideChat: voice.serverId !== 'call' };
    } catch (err) {
      toast(err.message || 'Could not open that call');
    }
  }
</script>

{#if live}
  <div class="hub-call" role="status" aria-label="In a call">
    <button type="button" class="hub-call-who" title={ui.voice?.name || 'Call'} onclick={backToCall}>
      <Avatar user={ui.me} size={28} />
      <strong>{clock(elapsed)}</strong>
    </button>
    <div class="hub-call-acts">
      <button type="button" class:on={ui.voice.muted} title={ui.voice.muted ? 'Unmute' : 'Mute'} onclick={toggleMute}>
        {#if ui.voice.muted}<MicOff size={16} />{:else}<Mic size={16} />{/if}
      </button>
      <button type="button" class:on={ui.voice.deafened} title={ui.voice.deafened ? 'Undeafen' : 'Deafen'} onclick={toggleDeafen}>
        {#if ui.voice.deafened}<HeadphoneOff size={16} />{:else}<Headphones size={16} />{/if}
      </button>
      <button type="button" class:on={ui.voice.sharing} title={ui.voice.sharing ? 'Stop sharing' : 'Share screen'} onclick={toggleShare}>
        <Monitor size={16} />
      </button>
      <button type="button" class="hang" title="Disconnect" onclick={() => leaveVoice(!!ui.voice?.stage)}>
        <PhoneOff size={16} />
      </button>
    </div>
  </div>
{/if}
