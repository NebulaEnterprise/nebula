<script>
  import { prefs, setPref, savePrefs } from '../prefs.svelte.js';
  import { ui, toast, friendAct, saveRecovery, revealRecovery } from '../state.svelte.js';
  import { api } from '../api.js';
  import { look, setLook } from '../look.svelte.js';
  import { recoveryCode } from '../vault.js';
  import { t } from '../i18n.svelte.js';

  let { page = 'access' } = $props();

  let password = $state('');
  let phrase = $state('');
  let shownCode = $state('');
  let askMode = $state('');
  let revealPassword = $state('');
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

  async function setPrivacy(body, ok) {
    try {
      const data = await api('/api/me', { method: 'PATCH', body });
      ui.me = { ...ui.me, ...(data.user || {}), ...body };
      toast(t(ok));
    } catch (err) { toast(err.message); }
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

  async function savePhrase() {
    const next = phrase.trim();
    if (!password) return toast(t('Enter your password'));
    if (next.length < 8) return toast(t('Use a passphrase of at least 8 characters'));
    busy = true;
    try {
      await saveRecovery(next, 'pass', password);
      phrase = '';
      password = '';
      toast(t('Passphrase saved'));
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  function openAdd() {
    revealPassword = '';
    askMode = 'add';
  }

  async function addPasskey() {
    const typed = revealPassword;
    if (!typed) return toast(t('Enter your password'));
    const code = recoveryCode();
    busy = true;
    try {
      await saveRecovery(code, 'code', typed);
      shownCode = code;
      askMode = '';
      revealPassword = '';
      toast(t('Passkey saved. Copy it, then hide it.'));
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  function openReveal() {
    revealPassword = '';
    askMode = 'reveal';
  }

  async function revealCode() {
    const typed = revealPassword;
    if (!typed) return toast(t('Enter your password'));
    busy = true;
    try {
      const opened = await revealRecovery(typed);
      shownCode = opened.secret;
      askMode = '';
      revealPassword = '';
    } catch (err) { toast(err.message); }
    finally { busy = false; }
  }

  function hideCode() {
    shownCode = '';
  }

  async function copyCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      toast(t('Code copied'));
    } catch (_) { toast(t('Copy the code above')); }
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

</script>

<div class="prefs">
  {#if page === 'security'}
    <p class="lead">{t('Who can reach you, and who you have set aside.')}</p>
    <div class="row stack">
      <div><strong>{t('Who can send friend requests')}</strong><em>{t('Nobody stops new requests. People in your servers can still request when you pick that.')}</em></div>
      <div class="picks">
        {#each requestChoices as [id, label]}
          <button type="button" class="btn" class:brand={(ui.me?.friendPrivacy || 'everyone') === id} onclick={() => setPrivacy({ friendPrivacy: id }, 'Friend requests updated')}>{t(label)}</button>
        {/each}
      </div>
    </div>
    <div class="row stack">
      <div><strong>{t('Who can message you')}</strong><em>{t('Friends can always message you. Blocked people never can.')} {t('If you message someone first, they can reply.')}</em></div>
      <div class="picks">
        {#each messageChoices as [id, label]}
          <button type="button" class="btn" class:brand={(ui.me?.dmPrivacy || 'servers') === id} onclick={() => setPrivacy({ dmPrivacy: id }, 'Message privacy updated')}>{t(label)}</button>
        {/each}
      </div>
    </div>
    <div class="row">
      <div><strong>{t('Friend activity visibility')}</strong><em>{t('Show “Playing …” next to people in the member list.')}</em></div>
      <button type="button" class="switch" class:on={!!prefs.showFriendActivity} aria-pressed={!!prefs.showFriendActivity} onclick={() => setPref('showFriendActivity', !prefs.showFriendActivity)}><i></i></button>
    </div>
    <div class="row">
      <div><strong>{t('Mutual friends visibility')}</strong><em>{t('Saved for profile details that list friends you share.')}</em></div>
      <button type="button" class="switch" class:on={prefs.showMutual !== false} aria-pressed={prefs.showMutual !== false} onclick={() => setPref('showMutual', !(prefs.showMutual !== false))}><i></i></button>
    </div>
    <h3>{t('Blocked users')}</h3>
    {#each ui.blocked || [] as person (person.id)}
      <div class="person">
        <div><strong>{person.displayName || person.username}</strong><em>@{person.username}</em></div>
        <button type="button" class="btn sm" onclick={() => unblock(person)}>{t('Unblock')}</button>
      </div>
    {:else}
      <p class="hint">{t('You have not blocked anyone.')}</p>
    {/each}
    <h3>{t('Ignored users')}</h3>
    <p class="hint">{t('Ignored friends do not send you a notification. They can still message you.')}</p>
    {#each ui.friends || [] as person (person.id)}
      <div class="person">
        <div><strong>{person.displayName || person.username}</strong><em>{prefs.ignored.includes(String(person.id)) ? t('Ignored') : t('Not ignored')}</em></div>
        <button type="button" class="btn sm" onclick={() => ignore(person)}>{prefs.ignored.includes(String(person.id)) ? t('Stop ignoring') : t('Ignore')}</button>
      </div>
    {:else}
      <p class="hint">{t('No friends to ignore yet.')}</p>
    {/each}
    <h3>{t('Passphrase')}</h3>
    <p class="hint">{t('A passphrase is words you choose. A passkey is a code like XXXX-XXXX-XXXX-XXXX. The code stays hidden until you enter your password.')}</p>
    <div class="row">
      <div>
        <strong>{ui.me?.recovery === 'pass' ? t('Passphrase saved') : t('No passphrase yet')}</strong>
        <em>{ui.me?.recovery === 'pass' ? t('You enter it with your email and password. Saving a new one replaces it.') : t('At least 8 characters. You enter it with your email and password.')}</em>
      </div>
    </div>
    <div class="field">
      <label>{t('Password')}</label>
      <input type="password" bind:value={password} autocomplete="current-password" />
    </div>
    <div class="field">
      <label>{t('New passphrase')}</label>
      <input type="password" bind:value={phrase} autocomplete="new-password" />
    </div>
    <button type="button" class="btn brand" disabled={busy} onclick={savePhrase}>{t('Save passphrase')}</button>
    <h3>{t('Passkeys')}</h3>
    <p class="hint">{t('Reveal asks for your password before the code is shown.')}</p>
    <div class="person">
      <div>
        <strong>{ui.me?.recovery === 'code' || shownCode ? t('Passkey saved') : t('No passkey yet')}</strong>
        <em class="secret">{shownCode || '••••-••••-••••-••••'}</em>
      </div>
      {#if shownCode}
        <span class="pair">
          <button type="button" class="btn sm" onclick={() => copyCode(shownCode)}>{t('Copy')}</button>
          <button type="button" class="btn sm" onclick={hideCode}>{t('Hide')}</button>
        </span>
      {:else}
        <button type="button" class="btn sm" disabled={busy} onclick={openReveal}>{t('Reveal')}</button>
      {/if}
    </div>
    <button type="button" class="btn brand" disabled={busy} onclick={openAdd}>{t('Add a passkey')}</button>
  {:else if page === 'access'}
    <p class="lead">{t('Make Nebula easier to see and operate.')}</p>
    <div class="row">
      <div><strong>{t('Reduce animations')}</strong><em>{t('Turns off motion in the app theme as well.')}</em></div>
      <button type="button" class="switch" class:on={!!prefs.reduceMotion || look.motion === false} aria-pressed={!!prefs.reduceMotion || look.motion === false} onclick={toggleMotion}><i></i></button>
    </div>
    <div class="row">
      <div><strong>{t('Reduce transparency')}</strong><em>{t('Uses solid panels instead of see-through ones.')}</em></div>
      <button type="button" class="switch" class:on={!!prefs.reduceTransparency} aria-pressed={!!prefs.reduceTransparency} onclick={() => setPref('reduceTransparency', !prefs.reduceTransparency)}><i></i></button>
    </div>
    <div class="row">
      <div><strong>{t('High contrast')}</strong><em>{t('Stronger borders and text.')}</em></div>
      <button type="button" class="switch" class:on={!!prefs.highContrast} aria-pressed={!!prefs.highContrast} onclick={() => setPref('highContrast', !prefs.highContrast)}><i></i></button>
    </div>
    <div class="row stack">
      <div><strong>{t('Text scaling')}</strong><em>{t('The size of menus and labels.')}</em></div>
      <div class="picks">
        {#each [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']] as [id, label]}
          <button type="button" class="btn" class:brand={(prefs.textScale || look.textSize || 'normal') === id} onclick={() => toggleText(id)}>{t(label)}</button>
        {/each}
      </div>
    </div>
    <div class="row">
      <div><strong>{t('Screen reader support')}</strong><em>{t('Keeps extra names available to assistive technology.')}</em></div>
      <button type="button" class="switch" class:on={!!prefs.screenReader} aria-pressed={!!prefs.screenReader} onclick={() => setPref('screenReader', !prefs.screenReader)}><i></i></button>
    </div>
    <div class="row stack">
      <div><strong>{t('Colorblind-friendly options')}</strong><em>{t('Shifts success and danger colors so they are not only red and green.')}</em></div>
      <div class="picks">
        {#each [['off', 'Off'], ['deuter', 'Deuteranopia'], ['protan', 'Protanopia'], ['tritan', 'Tritanopia']] as [id, label]}
          <button type="button" class="btn" class:brand={(prefs.colorblind || 'off') === id} onclick={() => setPref('colorblind', id)}>{t(label)}</button>
        {/each}
      </div>
    </div>
    <div class="row">
      <div><strong>{t('Keyboard navigation')}</strong><em>{t('Draws a clear outline on the control you have focused.')}</em></div>
      <button type="button" class="switch" class:on={!!prefs.keyboardNav} aria-pressed={!!prefs.keyboardNav} onclick={() => setPref('keyboardNav', !prefs.keyboardNav)}><i></i></button>
    </div>
    <div class="row">
      <div><strong>{t('Mini message box')}</strong><em>{t('The floating Messages button. Turn this off to hide it.')}</em></div>
      <button type="button" class="switch" class:on={prefs.miniMessages !== false} aria-pressed={prefs.miniMessages !== false} onclick={() => setPref('miniMessages', prefs.miniMessages === false)}><i></i></button>
    </div>
    <h3>{t('Chat & Messages')}</h3>
    <p class="lead">{t('How messages are written and shown.')}</p>
    {#each [
      ['enterToSend', 'Enter to send messages', 'Off: Ctrl or Command and Enter sends. Shift and Enter always adds a line.'],
      ['linkPreviews', 'Link previews', 'Show the card under a link when a message has one.'],
      ['autoplayGifs', 'Autoplay GIFs', 'Off: a GIF stays as a button until you play it.'],
      ['emojiSuggestions', 'Emoji suggestions', 'Show the emoji, sticker, and GIF button in the message box.'],
      ['spellcheck', 'Spell check', 'Let the browser underline misspellings while you type.'],
      ['messageFormatting', 'Message formatting', 'Render markdown, mentions, emoji, and links. Off shows the plain text.'],
      ['mediaAutoplay', 'Media autoplay', 'Start videos you attach as soon as they are staged.'],
    ] as [id, title, text]}
      <div class="row">
        <div><strong>{t(title)}</strong><em>{t(text)}</em></div>
        <button type="button" class="switch" class:on={!!prefs[id]} aria-pressed={!!prefs[id]} onclick={() => setPref(id, !prefs[id])}><i></i></button>
      </div>
    {/each}
    <div class="row stack">
      <div><strong>{t('Message font size')}</strong><em>{t('The size of message text in chat.')}</em></div>
      <div class="picks">
        {#each [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']] as [id, label]}
          <button type="button" class="btn" class:brand={prefs.messageFont === id} onclick={() => setPref('messageFont', id)}>{t(label)}</button>
        {/each}
      </div>
    </div>
  {/if}
</div>

{#if askMode}
  <div class="poll-overlay" role="presentation" onclick={() => (askMode = '')}>
    <form class="poll-sheet acct-dialog" role="dialog" aria-label={askMode === 'add' ? t('Add a passkey') : t('View passkey')} onclick={(e) => e.stopPropagation()} onsubmit={(e) => { e.preventDefault(); askMode === 'add' ? addPasskey() : revealCode(); }}>
      <h3>{askMode === 'add' ? t('Add a passkey') : t('Enter your password')}</h3>
      <p class="hint">{askMode === 'add' ? t('Enter your password. Nebula will make a code like XXXX-XXXX-XXXX-XXXX.') : t('Your password is required to view this passkey.')}</p>
      <div class="field">
        <label for="passkey-password">{t('Password')}</label>
        <input id="passkey-password" type="password" bind:value={revealPassword} autocomplete="current-password" autofocus />
      </div>
      <div class="picks">
        <button type="submit" class="btn brand" disabled={busy}>{askMode === 'add' ? t('Add') : t('Reveal')}</button>
        <button type="button" class="btn" onclick={() => (askMode = '')}>{t('Cancel')}</button>
      </div>
    </form>
  </div>
{/if}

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
  .inline, .pair { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .picks {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(148px, 1fr));
    gap: 8px;
    width: 100%;
  }
  .picks .btn, .picks .btn.brand {
    width: auto;
    min-width: 0;
    min-height: 40px;
    padding: 8px 12px;
    white-space: normal;
    line-height: 1.25;
    text-align: center;
  }
  .inline label { display: flex; align-items: center; gap: 6px; color: var(--muted); font-size: 13px; }
  .inline input, .field input { background: var(--bg-elev, #21222b); color: var(--text); border: 1px solid var(--line); border-radius: 10px; padding: 8px 10px; font: inherit; }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field label { color: var(--muted); font-size: 13px; }
  .secret { margin: 0; padding: 10px 12px; border-radius: 10px; background: rgba(0,0,0,0.25); word-break: break-all; font-family: ui-monospace, monospace; font-size: 13px; }
  .btn.sm { padding: 6px 10px; }
  .btn.brand { background: var(--brand); color: white; }
</style>
