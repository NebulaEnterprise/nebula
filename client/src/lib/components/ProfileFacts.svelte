<script>
  import { Cake, MapPin, Languages, Link, Briefcase, Heart } from '@lucide/svelte';
  import { birthdayLabel, languageLabel, relationshipLabel, websiteHref, websiteLabel } from '../format.js';

  let { user = null } = $props();

  const rows = $derived.by(() => {
    if (!user) return [];
    const site = websiteHref(user.website);
    return [
      { icon: Cake, label: 'Birthday', value: birthdayLabel(user.birthday) },
      { icon: MapPin, label: 'Location', value: String(user.location || '').trim() },
      { icon: Languages, label: 'Languages', value: languageLabel(user.languages) },
      { icon: Link, label: 'Website', value: websiteLabel(user.website), href: site },
      { icon: Briefcase, label: 'Occupation', value: String(user.occupation || '').trim() },
      { icon: Heart, label: 'Relationship', value: relationshipLabel(user.relationship) },
    ].filter((row) => row.value);
  });
</script>

{#if rows.length}
  <section class="profile-panel profile-facts">
    {#each rows as row (row.label)}
      {@const Icon = row.icon}
      <div class="fact">
        <h4>{row.label}</h4>
        <div class="profile-row">
          <span><Icon size={14} /> {row.label}</span>
          <strong>
            {#if row.href}
              <a href={row.href} target="_blank" rel="noopener noreferrer">{row.value}</a>
            {:else}
              {row.value}
            {/if}
          </strong>
        </div>
      </div>
    {/each}
  </section>
{/if}
