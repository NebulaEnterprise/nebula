<script>
  import {
    streamResolutions,
    streamResolution,
    streamFrameRate,
    frameRatesFor,
    setStreamResolution,
    setStreamFrameRate,
  } from '../voice.js';

  let { compact = false } = $props();
  let resolution = $state(streamResolution());
  let fps = $state(streamFrameRate());
  let rates = $derived(frameRatesFor(resolution));

  async function pickResolution(id) {
    resolution = await setStreamResolution(id);
    fps = streamFrameRate();
  }

  async function pickFps(value) {
    fps = await setStreamFrameRate(value);
  }

  function fpsLabel(value) {
    return value === 'auto' ? 'Automatic' : value + ' FPS';
  }
</script>

<div class="stream-quality-pick" class:compact>
  <p>Resolution</p>
  <div class="stream-quality-row">
    {#each streamResolutions as row}
      <button type="button" class:on={resolution === row.id} onclick={() => pickResolution(row.id)}>{row.label}</button>
    {/each}
  </div>
  <p>Frame rate</p>
  <div class="stream-quality-row">
    {#each rates as rate}
      <button type="button" class:on={fps === rate} onclick={() => pickFps(rate)}>{fpsLabel(rate)}</button>
    {/each}
  </div>
</div>
