export const SOCIALS = [
  { id: 'epic', name: 'Epic Games' },
  { id: 'anilist', name: 'AniList' },
  { id: 'spotify', name: 'Spotify' },
  { id: 'steam', name: 'Steam' },
  { id: 'xbox', name: 'Xbox' },
  { id: 'playstation', name: 'PlayStation' },
  { id: 'twitch', name: 'Twitch' },
  { id: 'youtube', name: 'YouTube' },
  { id: 'github', name: 'GitHub' },
  { id: 'x', name: 'X' },
  { id: 'instagram', name: 'Instagram' },
  { id: 'tiktok', name: 'TikTok' },
  { id: 'reddit', name: 'Reddit' },
  { id: 'roblox', name: 'Roblox' },
  { id: 'soundcloud', name: 'SoundCloud' },
];

const ids = new Set(SOCIALS.map((row) => row.id));

export function socialName(id) {
  return SOCIALS.find((row) => row.id === id)?.name || 'Social';
}

export function cleanConnections(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const row of list) {
    if (!row || typeof row !== 'object') continue;
    const service = String(row.service || '').toLowerCase();
    if (!ids.has(service) || seen.has(service)) continue;
    const name = String(row.name || '').replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!name) continue;
    seen.add(service);
    out.push({ service, name });
    if (out.length >= 12) break;
  }
  return out;
}
