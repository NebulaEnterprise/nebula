<script>
  import { Cake, MapPin, Languages, Link, Briefcase, Heart } from '@lucide/svelte';
  import { birthdayAge, birthdayParts, languageLabel, parseBirthday, relationshipLabel, websiteHref, websiteLabel } from '../format.js';
  import { locale, t } from '../i18n.svelte.js';

  let {
    birthday = '',
    showZodiac = true,
    location = '',
    languages = '',
    website = '',
    occupation = '',
    relationship = '',
  } = $props();

  const birth = $derived(birthdayParts(birthday));
  const birthText = $derived.by(() => {
    const parsed = parseBirthday(birthday);
    if (!parsed) return '';
    const monthName = new Date(Date.UTC(parsed.year || 2000, parsed.month - 1, parsed.day)).toLocaleString(locale.code, { month: 'short', timeZone: 'UTC' });
    let line = monthName + ' ' + parsed.day;
    if (parsed.year) {
      const age = birthdayAge(birthday);
      const years = age === 1 ? t('1 year old') : (age + ' ' + t('years old'));
      line += ', ' + parsed.year + ' - ' + years;
    }
    return line;
  });
  const rows = $derived.by(() => {
    const site = websiteHref(website);
    const relation = relationshipLabel(relationship);
    return [
      { icon: Cake, label: 'Birthday', value: birthText, sign: showZodiac ? (birth?.sign || '') : '' },
      { icon: MapPin, label: 'Location', value: String(location || '').trim() },
      { icon: Languages, label: 'Languages', value: languageLabel(languages) },
      { icon: Link, label: 'Website', value: websiteLabel(website), href: site },
      { icon: Briefcase, label: 'Occupation', value: String(occupation || '').trim() },
      { icon: Heart, label: 'Relationship', value: relation ? t(relation) : '' },
    ].filter((row) => row.value);
  });
</script>

{#if rows.length}
  <section class="profile-panel profile-facts">
    {#each rows as row (row.label)}
      {@const Icon = row.icon}
      <div class="profile-row">
        <span><Icon size={14} /> {t(row.label)}</span>
        <strong class:birth-value={!!row.sign}>
          {#if row.href}
            <a class="msg-link" href={row.href} target="_blank" rel="noopener noreferrer">{row.value}</a>
          {:else}
            <span>{row.value}</span>
          {/if}
          {#if row.sign}<em>{t(row.sign)}</em>{/if}
        </strong>
      </div>
    {/each}
  </section>
{/if}
