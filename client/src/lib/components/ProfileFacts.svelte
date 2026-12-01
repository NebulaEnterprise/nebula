<script>
  import { Cake, MapPin, Languages, Link, Briefcase, Heart } from '@lucide/svelte';
  import { birthdayParts, languageLabel, relationshipLabel, websiteHref, websiteLabel } from '../format.js';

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
  const rows = $derived.by(() => {
    const site = websiteHref(website);
    return [
      { icon: Cake, label: 'Birthday', value: birth?.line || '', sign: showZodiac ? (birth?.sign || '') : '' },
      { icon: MapPin, label: 'Location', value: String(location || '').trim() },
      { icon: Languages, label: 'Languages', value: languageLabel(languages) },
      { icon: Link, label: 'Website', value: websiteLabel(website), href: site },
      { icon: Briefcase, label: 'Occupation', value: String(occupation || '').trim() },
      { icon: Heart, label: 'Relationship', value: relationshipLabel(relationship) },
    ].filter((row) => row.value);
  });
</script>

{#if rows.length}
  <section class="profile-panel profile-facts">
    {#each rows as row (row.label)}
      {@const Icon = row.icon}
      <div class="profile-row">
        <span><Icon size={14} /> {row.label}</span>
        <strong class:birth-value={!!row.sign}>
          {#if row.href}
            <a class="msg-link" href={row.href} target="_blank" rel="noopener noreferrer">{row.value}</a>
          {:else}
            <span>{row.value}</span>
          {/if}
          {#if row.sign}<em>{row.sign}</em>{/if}
        </strong>
      </div>
    {/each}
  </section>
{/if}
