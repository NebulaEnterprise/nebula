<script>
  import { Users } from '@lucide/svelte';
  import { votePoll, toast } from '../state.svelte.js';

  let { poll, messageId } = $props();
  let picked = $state([]);
  let busy = $state(false);

  $effect(() => {
    picked = [...(poll?.mine || [])];
  });

  function toggle(id) {
    if (poll.closed) return;
    if (poll.multi) {
      picked = picked.includes(id) ? picked.filter((row) => row !== id) : [...picked, id];
      return;
    }
    picked = [id];
  }

  async function vote() {
    if (!picked.length || busy) return;
    busy = true;
    try {
      await votePoll(messageId, picked);
    } catch (err) {
      toast(err.message);
    } finally {
      busy = false;
    }
  }

  function left(endsAt) {
    const ms = Number(endsAt || 0) - Date.now();
    if (ms <= 0) return 'Ended';
    const hours = Math.ceil(ms / 3600000);
    if (hours < 24) return 'Ends in ' + hours + 'h';
    return 'Ends in ' + Math.ceil(hours / 24) + 'd';
  }
</script>

<div class="poll-card">
  <strong class="poll-kicker">Poll</strong>
  {#if poll.question}<p class="poll-question">{poll.question}</p>{/if}
  <p class="poll-sub">{poll.multi ? 'Select one or more' : 'Select one answer'}</p>
  {#each poll.options as opt, index}
    {@const count = poll.counts?.[index] || 0}
    {@const pct = poll.total ? Math.round((count / poll.total) * 100) : 0}
    <button type="button" class="poll-opt" class:on={picked.includes(opt.id)} disabled={poll.closed} onclick={() => toggle(opt.id)}>
      <span class="poll-mark"></span>
      <span class="poll-text">{opt.text}</span>
      <span class="poll-count">{pct}%</span>
      {#if pct}<i style="width:{pct}%"></i>{/if}
    </button>
  {/each}
  <div class="poll-foot">
    <span>
      <Users size={14} />
      {poll.total || 0} {poll.total === 1 ? 'vote' : 'votes'} • {left(poll.endsAt)}
    </span>
    {#if !poll.closed}
      <button type="button" class="poll-vote" disabled={busy || !picked.length} onclick={vote}>Vote</button>
    {/if}
  </div>
</div>
