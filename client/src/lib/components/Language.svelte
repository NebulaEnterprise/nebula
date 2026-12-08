<script>
  import { Check } from '@lucide/svelte';
  import { languages, locale, applyLanguage, languageByCode, setRightToLeft, t } from '../i18n.svelte.js';

  let q = $state('');
  const rtlLanguage = $derived(languageByCode(locale.code).dir === 'rtl');
  const rows = $derived.by(() => {
    const query = q.trim().toLowerCase();
    if (!query) return languages;
    return languages.filter((row) => {
      const blob = (row.native + ' ' + row.english + ' ' + row.code).toLowerCase();
      return blob.includes(query);
    });
  });
</script>

<section class="lang-page">
  <h2>{t('App language')}</h2>
  <p>{t('Pick a language. Menus, buttons, and the rest of Nebula follow it.')}</p>
  {#if rtlLanguage}
    <div class="lang-rtl">
      <div>
        <strong>{t('Right to left')}</strong>
        <em>{t('Turn this on to show menus and settings from right to left.')}</em>
      </div>
      <button type="button" class="switch" class:on={locale.rtl} aria-pressed={locale.rtl} onclick={() => setRightToLeft(!locale.rtl)}><i></i></button>
    </div>
  {/if}
  <input class="lang-search" placeholder={t('Search languages')} bind:value={q} />
  <div class="lang-list">
    {#each rows as row (row.code)}
      <button type="button" class="lang-row" class:on={locale.code === row.code} onclick={() => applyLanguage(row.code)}>
        <span>
          <strong>{row.native}</strong>
          <em>{row.english}{row.dir === 'rtl' ? ' · ' + t('Right to left') : ''}</em>
        </span>
        {#if locale.code === row.code}<Check size={16} />{/if}
      </button>
    {/each}
  </div>
</section>
