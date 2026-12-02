<script>
  import { onMount } from 'svelte';
  import { prefs, setPref, savePrefs } from '../prefs.svelte.js';
  import { ui, toast, friendAct, logout } from '../state.svelte.js';
  import { api } from '../api.js';
  import { setNotifySounds, notifySounds } from '../sounds.js';
  import { look, setLook } from '../look.svelte.js';
  import { createPasskey } from '../webauthn.js';

  let { page = 'notify' } = $props();

  let security = $state(null);
  let password = $state('');
  let mfaCode = $state('');
  let mfaSecret = $state('');
  let storage = $state('');
  let busy = $state(false);

  const messageChoices = [
    ['everyone', 'Everyone'],
    ['servers', 'People in my servers and friends'],
    ['friends', 'Friends'],
  ];
  const requestChoices = [
    ['everyone', 'Everyone'],
    ['servers', 'People in my servers'],
    ['nobody', 'Nobody'],
  ];

  onMount(() => {
    if (notifySounds() !== prefs.notificationSounds) prefs.notificationSounds = notifySounds();
  });

  $effect(() => {
    if (page === 'security') loadSecurity();
    if (page === 'data') loadStorage();
  });

  async function loadSecurity() {
    try { security = await api('/api/me/security'); } catch (err) { toast(err.message); }
  }

  async function loadStorage() {
    try {
      if (!navigator.storage?.estimate) { storage = 'This browser does not report storage.'; return; }
      const estimate = await navigator.storage.estimate();
      const used = Math.round((estimate.usage || 0) / 1024 / 1024);
      const quota = Math.round((estimate.quota || 0) / 1024 / 1024);
      storage = quota ? `${used} MB used of about ${quota} MB` : `${used} MB used on this device`;
    } catch (_) {
      storage = 'Storage use is unavailable.';
    }
  }

  async function setPrivacy(body, ok) {
    try {
      const data = await api('/api/me', { method: 'PATCH', body });
      ui.me = { ...ui.me, ...(data.user || {}), ...body };
      toast(ok);
    } catch (err) { toast(err.message); }
  }

  function toggleSound() {
    const next = !prefs.notificationSounds;
    setPref('notificationSounds', next);
    setNotifySounds(next);
  }

  function toggleMotion() {
    const next = !(prefs.reduceMotion || look.motion === false);
    setPref('reduceMotion', next);
    setLook({ motion: !next });
    if (next) document.documentElement.classList.add('no-motion');
  }

  function toggleText(size) {
    setPref('textScale', size);
    setLook({ textSize: size });
  }

  async function setupMfa() {
    busy = true;
    try {
      const data = await api('/api/me/mfa/setup', { method: 'POST', body: { password } });
      mfaSecret = data.secret || data.otpauth || 'Secret ready';
      toast('Enter the 6-digit code from your authenticator.');
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  async function enableMfa() {
    busy = true;
    try {
      const data = await api('/api/me/mfa/enable', { method: 'POST', body: { code: mfaCode } });
      ui.me = { ...ui.me, ...(data.user || {}), mfa: true };
      mfaSecret = '';
      mfaCode = '';
      await loadSecurity();
      toast('Two-factor authentication is on');
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  async function disableMfa() {
    busy = true;
    try {
      const data = await api('/api/me/mfa/disable', { method: 'POST', body: { password, code: mfaCode } });
      ui.me = { ...ui.me, ...(data.user || {}), mfa: false };
      mfaCode = '';
      await loadSecurity();
      toast('Two-factor authentication is off');
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  async function endSession(row) {
    busy = true;
    try {
      const data = await api('/api/me/sessions/' + row.id, { method: 'DELETE' });
      if (data.current) { logout(); return; }
      security = data;
      toast('Logged that session out');
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  function trust(row) {
    const id = String(row.id);
    prefs.trusted = prefs.trusted.includes(id) ? prefs.trusted.filter((item) => item !== id) : [...prefs.trusted, id];
    savePrefs();
  }

  async function addPasskey() {
    busy = true;
    try {
      const options = await api('/api/me/passkeys/options', { method: 'POST', body: { password } });
      const credential = await createPasskey(options.publicKey);
      const data = await api('/api/me/passkeys', { method: 'POST', body: { challengeId: options.challengeId, credential } });
      security = data;
      toast('Passkey saved');
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  async function removePasskey(row) {
    busy = true;
    try {
      security = await api('/api/me/passkeys/' + encodeURIComponent(row.id), { method: 'DELETE' });
      toast('Passkey removed');
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  function ignore(person) {
    const id = String(person.id);
    if (prefs.ignored.includes(id)) prefs.ignored = prefs.ignored.filter((item) => item !== id);
    else prefs.ignored = [...prefs.ignored, id];
    savePrefs();
  }

  async function unblock(person) {
    try {
      await friendAct('unblock', { userId: person.id });
      toast('Unblocked ' + (person.displayName || person.username || 'that person'));
    } catch (err) { toast(err.message); }
  }

  async function downloadData() {
    try {
      const [me, friends] = await Promise.all([
        api('/api/me'),
        api('/api/friends'),
      ]);
      const blob = new Blob([JSON.stringify({ user: me.user, friends: friends.friends, blocked: friends.blocked, savedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'nebula-data.json';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (err) { toast(err.message); }
  }

  function exportChat() {
    const rows = (ui.messages || []).filter((msg) => msg && !msg.pending).map((msg) => ({
      id: msg.id,
      at: msg.createdAt,
      author: msg.author?.username || msg.author?.displayName || '',
      content: msg.content || '',
    }));
    const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'nebula-chat.json';
    link.click();
    URL.revokeObjectURL(link.href);
    toast(rows.length ? 'Downloaded the chat you have open' : 'This chat has no messages to export');
  }

  async function clearCache() {
    try {
      if (window.caches) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      toast('Cleared cached files on this device');
      loadStorage();
    } catch (err) { toast(err.message); }
  }

  function ago(value) {
    const t = Number(value);
    if (!t) return 'Active now';
    const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
    if (mins < 1) return 'Active now';
    if (mins < 60) return mins + 'm ago';
    const hours = Math.round(mins / 60);
    if (hours < 36) return hours + 'h ago';
    return new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
</script>

<div class="prefs">
  {#if page === 'notify'}
    <p class="lead">Choose what can interrupt you.</p>
    {#each [
      ['desktopNotifications', 'Desktop notifications', 'Show a system notification when Nebula is in the background.'],
      ['messageNotifications', 'Message notifications', 'Notify you about new messages and mentions.'],
      ['friendActivityNotes', 'Friend activity', 'Play a sound when a friend request arrives.'],
      ['serverNotifications', 'Server notifications', 'Notify you about messages in servers.'],
      ['notificationPreviews', 'Notification previews', 'Include the message text. Off shows “New message” only.'],
    ] as [id, title, text]}
      <div class="row">
        <div><strong>{title}</strong><em>{text}</em></div>
        <button type="button" class="switch" class:on={!!prefs[id]} aria-pressed={!!prefs[id]} onclick={() => setPref(id, !prefs[id])}><i></i></button>
      </div>
    {/each}
    <div class="row">
      <div><strong>Notification sounds</strong><em>Play a sound with notifications. The Sounds page picks which sound.</em></div>
      <button type="button" class="switch" class:on={!!prefs.notificationSounds} aria-pressed={!!prefs.notificationSounds} onclick={toggleSound}><i></i></button>
    </div>
    <div class="row stack">
      <div><strong>Do Not Disturb schedule</strong><em>Silence notifications between these hours. A schedule that wraps past midnight is fine.</em></div>
      <div class="inline">
        <button type="button" class="switch" class:on={!!prefs.dnd} aria-pressed={!!prefs.dnd} onclick={() => setPref('dnd', !prefs.dnd)}><i></i></button>
        <label>From <input type="time" value={prefs.dndStart} onchange={(event) => setPref('dndStart', event.currentTarget.value)} /></label>
        <label>To <input type="time" value={prefs.dndEnd} onchange={(event) => setPref('dndEnd', event.currentTarget.value)} /></label>
      </div>
    </div>
  {:else if page === 'messages'}
    <p class="lead">How messages are written and shown.</p>
    {#each [
      ['enterToSend', 'Enter to send messages', 'Off: Ctrl or Command and Enter sends. Shift and Enter always adds a line.'],
      ['linkPreviews', 'Link previews', 'Show the card under a link when a message has one.'],
      ['autoplayGifs', 'Autoplay GIFs', 'Off: a GIF stays as a button until you play it.'],
      ['emojiSuggestions', 'Emoji suggestions', 'Show the emoji, sticker, and GIF button in the message box.'],
      ['spellcheck', 'Spell check', 'Let the browser underline misspellings while you type.'],
      ['messageFormatting', 'Message formatting', 'Render mentions, emoji, and links. Off shows the plain text.'],
      ['mediaAutoplay', 'Media autoplay', 'Start videos you attach as soon as they are staged.'],
    ] as [id, title, text]}
      <div class="row">
        <div><strong>{title}</strong><em>{text}</em></div>
        <button type="button" class="switch" class:on={!!prefs[id]} aria-pressed={!!prefs[id]} onclick={() => setPref(id, !prefs[id])}><i></i></button>
      </div>
    {/each}
    <div class="row stack">
      <div><strong>Message font size</strong><em>The size of message text in chat.</em></div>
      <div class="picks">
        {#each [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']] as [id, label]}
          <button type="button" class="btn" class:brand={prefs.messageFont === id} onclick={() => setPref('messageFont', id)}>{label}</button>
        {/each}
      </div>
    </div>
  {:else if page === 'security'}
    <p class="lead">Sign-in, devices, and passkeys. Password changes stay on Account.</p>
    <div class="row">
      <div>
        <strong>Two-factor authentication</strong>
        <em>{security?.mfa || ui.me?.mfa ? 'An authenticator code is required at sign-in.' : 'Add an authenticator so a password is not enough.'}</em>
      </div>
    </div>
    <div class="field">
      <label>Password</label>
      <input type="password" bind:value={password} autocomplete="current-password" />
    </div>
    {#if mfaSecret}<p class="secret">{mfaSecret}</p>{/if}
    <div class="field">
      <label>Authenticator code</label>
      <input bind:value={mfaCode} maxlength="6" inputmode="numeric" autocomplete="one-time-code" />
    </div>
    <div class="picks">
      {#if !(security?.mfa || ui.me?.mfa)}
        <button type="button" class="btn" disabled={busy} onclick={setupMfa}>Start setup</button>
        <button type="button" class="btn brand" disabled={busy || mfaCode.length < 6} onclick={enableMfa}>Turn on</button>
      {:else}
        <button type="button" class="btn" disabled={busy} onclick={disableMfa}>Turn off</button>
      {/if}
      <button type="button" class="btn" onclick={() => (ui.userPage = 'account')}>Password management</button>
    </div>
    <div class="row">
      <div><strong>Login notifications</strong><em>Tell you on this device when a new session appears.</em></div>
      <button type="button" class="switch" class:on={!!prefs.loginNotifications} aria-pressed={!!prefs.loginNotifications} onclick={() => setPref('loginNotifications', !prefs.loginNotifications)}><i></i></button>
    </div>
    <h3>Active sessions</h3>
    <p class="hint">This list is also the login history Nebula keeps: when the session started and when it was last used.</p>
    {#each security?.sessions || [] as row (row.id)}
      <div class="person">
        <div>
          <strong>{row.current ? 'This device' : 'Signed-in session'}</strong>
          <em>Started {ago(row.createdAt)} · {ago(row.lastSeen)}{prefs.trusted.includes(String(row.id)) ? ' · Trusted' : ''}</em>
        </div>
        <button type="button" class="btn sm" onclick={() => trust(row)}>{prefs.trusted.includes(String(row.id)) ? 'Untrust' : 'Trust'}</button>
        <button type="button" class="btn sm" disabled={busy} onclick={() => endSession(row)}>Log out</button>
      </div>
    {/each}
    <h3>Passkeys</h3>
    {#each security?.passkeys || [] as row (row.id)}
      <div class="person">
        <div><strong>{row.name || 'Passkey'}</strong><em>Last used {ago(row.lastUsed)}</em></div>
        <button type="button" class="btn sm" disabled={busy} onclick={() => removePasskey(row)}>Remove</button>
      </div>
    {:else}
      <p class="hint">No passkeys yet. Enter your password, then add one.</p>
    {/each}
    <button type="button" class="btn" disabled={busy || !password} onclick={addPasskey}>Add a passkey</button>
  {:else if page === 'social'}
    <p class="lead">Who can reach you, and who you have set aside.</p>
    <div class="row stack">
      <div><strong>Who can send friend requests</strong><em>Nobody stops new requests. People in your servers can still request when you pick that.</em></div>
      <div class="picks">
        {#each requestChoices as [id, label]}
          <button type="button" class="btn" class:brand={(ui.me?.friendPrivacy || 'everyone') === id} onclick={() => setPrivacy({ friendPrivacy: id }, 'Friend requests updated')}>{label}</button>
        {/each}
      </div>
    </div>
    <div class="row stack">
      <div><strong>Who can message you</strong><em>Friends can always message you. Blocked people never can.</em></div>
      <div class="picks">
        {#each messageChoices as [id, label]}
          <button type="button" class="btn" class:brand={(ui.me?.dmPrivacy || 'servers') === id} onclick={() => setPrivacy({ dmPrivacy: id }, 'Message privacy updated')}>{label}</button>
        {/each}
      </div>
    </div>
    <div class="row">
      <div><strong>Friend activity visibility</strong><em>Show “Playing …” next to people in the member list.</em></div>
      <button type="button" class="switch" class:on={!!prefs.showFriendActivity} aria-pressed={!!prefs.showFriendActivity} onclick={() => setPref('showFriendActivity', !prefs.showFriendActivity)}><i></i></button>
    </div>
    <div class="row">
      <div><strong>Mutual friends visibility</strong><em>Saved for profile details that list friends you share.</em></div>
      <button type="button" class="switch" class:on={prefs.showMutual !== false} aria-pressed={prefs.showMutual !== false} onclick={() => setPref('showMutual', !(prefs.showMutual !== false))}><i></i></button>
    </div>
    <h3>Blocked users</h3>
    {#each ui.blocked || [] as person (person.id)}
      <div class="person">
        <div><strong>{person.displayName || person.username}</strong><em>@{person.username}</em></div>
        <button type="button" class="btn sm" onclick={() => unblock(person)}>Unblock</button>
      </div>
    {:else}
      <p class="hint">You have not blocked anyone.</p>
    {/each}
    <h3>Ignored users</h3>
    <p class="hint">Ignored friends do not send you a notification. They can still message you.</p>
    {#each ui.friends || [] as person (person.id)}
      <div class="person">
        <div><strong>{person.displayName || person.username}</strong><em>{prefs.ignored.includes(String(person.id)) ? 'Ignored' : 'Not ignored'}</em></div>
        <button type="button" class="btn sm" onclick={() => ignore(person)}>{prefs.ignored.includes(String(person.id)) ? 'Stop ignoring' : 'Ignore'}</button>
      </div>
    {:else}
      <p class="hint">No friends to ignore yet.</p>
    {/each}
  {:else if page === 'access'}
    <p class="lead">Make Nebula easier to see and operate.</p>
    <div class="row">
      <div><strong>Reduce animations</strong><em>Turns off motion in the app theme as well.</em></div>
      <button type="button" class="switch" class:on={!!prefs.reduceMotion || look.motion === false} aria-pressed={!!prefs.reduceMotion || look.motion === false} onclick={toggleMotion}><i></i></button>
    </div>
    <div class="row">
      <div><strong>Reduce transparency</strong><em>Uses solid panels instead of see-through ones.</em></div>
      <button type="button" class="switch" class:on={!!prefs.reduceTransparency} aria-pressed={!!prefs.reduceTransparency} onclick={() => setPref('reduceTransparency', !prefs.reduceTransparency)}><i></i></button>
    </div>
    <div class="row">
      <div><strong>High contrast</strong><em>Stronger borders and text.</em></div>
      <button type="button" class="switch" class:on={!!prefs.highContrast} aria-pressed={!!prefs.highContrast} onclick={() => setPref('highContrast', !prefs.highContrast)}><i></i></button>
    </div>
    <div class="row stack">
      <div><strong>Text scaling</strong><em>The size of menus and labels.</em></div>
      <div class="picks">
        {#each [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']] as [id, label]}
          <button type="button" class="btn" class:brand={(prefs.textScale || look.textSize || 'normal') === id} onclick={() => toggleText(id)}>{label}</button>
        {/each}
      </div>
    </div>
    <div class="row">
      <div><strong>Screen reader support</strong><em>Keeps extra names available to assistive technology.</em></div>
      <button type="button" class="switch" class:on={!!prefs.screenReader} aria-pressed={!!prefs.screenReader} onclick={() => setPref('screenReader', !prefs.screenReader)}><i></i></button>
    </div>
    <div class="row stack">
      <div><strong>Colorblind-friendly options</strong><em>Shifts success and danger colors so they are not only red and green.</em></div>
      <div class="picks">
        {#each [['off', 'Off'], ['deuter', 'Deuteranopia'], ['protan', 'Protanopia'], ['tritan', 'Tritanopia']] as [id, label]}
          <button type="button" class="btn" class:brand={(prefs.colorblind || 'off') === id} onclick={() => setPref('colorblind', id)}>{label}</button>
        {/each}
      </div>
    </div>
    <div class="row">
      <div><strong>Keyboard navigation</strong><em>Draws a clear outline on the control you have focused.</em></div>
      <button type="button" class="switch" class:on={prefs.keyboardNav !== false} aria-pressed={prefs.keyboardNav !== false} onclick={() => setPref('keyboardNav', !(prefs.keyboardNav !== false))}><i></i></button>
    </div>
  {:else if page === 'data'}
    <p class="lead">Copies of your data stay on this device until you download them.</p>
    <div class="row">
      <div><strong>Download your data</strong><em>A JSON file with your profile, friends, and blocked list. It does not include your password.</em></div>
      <button type="button" class="btn" onclick={downloadData}>Download</button>
    </div>
    <div class="row">
      <div><strong>Export chat history</strong><em>Downloads the messages currently open in this chat.</em></div>
      <button type="button" class="btn" onclick={exportChat}>Export</button>
    </div>
    <div class="row">
      <div><strong>Clear cached files</strong><em>Removes files the browser kept for Nebula. You stay signed in.</em></div>
      <button type="button" class="btn" onclick={clearCache}>Clear</button>
    </div>
    <div class="row">
      <div><strong>Automatic media downloads</strong><em>When off, staged videos do not start by themselves.</em></div>
      <button type="button" class="switch" class:on={prefs.autoMedia !== false} aria-pressed={prefs.autoMedia !== false} onclick={() => setPref('autoMedia', !(prefs.autoMedia !== false))}><i></i></button>
    </div>
    <div class="row">
      <div><strong>Storage usage</strong><em>{storage || 'Checking this device…'}</em></div>
      <button type="button" class="btn" onclick={loadStorage}>Refresh</button>
    </div>
    <div class="row">
      <div><strong>Manage uploaded files</strong><em>Opens your Media library.</em></div>
      <button type="button" class="btn" onclick={() => (ui.userPage = 'media')}>Open</button>
    </div>
  {/if}
</div>

<style>
  .prefs { display: flex; flex-direction: column; gap: 12px; max-width: 760px; }
  .lead, .hint { margin: 0; color: var(--muted); font-size: 14px; }
  h3 { margin: 8px 0 0; font-size: 15px; }
  .row, .person {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    background: rgba(255,255,255,0.03); border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px;
  }
  .row.stack { align-items: flex-start; flex-direction: column; }
  .row strong, .person strong { display: block; font-size: 15px; }
  .row em, .person em { display: block; margin-top: 4px; color: var(--muted); font-style: normal; font-size: 13px; }
  .inline, .picks { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .inline label { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 13px; }
  .inline input, .field input { background: var(--bg-elev, #21222b); color: var(--text); border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; font: inherit; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field label { color: var(--muted); font-size: 13px; }
  .secret { margin: 0; padding: 10px 12px; border-radius: 10px; background: rgba(0,0,0,0.25); word-break: break-all; font-family: ui-monospace, monospace; font-size: 13px; }
  .btn.sm { padding: 6px 10px; }
  .btn.brand { background: var(--brand); color: white; }
</style>
