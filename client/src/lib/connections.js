export const SOCIALS = [
  { id: 'epic', name: 'Epic Games', open: 'https://www.epicgames.com/account/personal' },
  { id: 'anilist', name: 'AniList', open: 'https://anilist.co/' },
  { id: 'spotify', name: 'Spotify', open: 'https://open.spotify.com/' },
  { id: 'steam', name: 'Steam', open: 'https://steamcommunity.com/my/profile' },
  { id: 'xbox', name: 'Xbox', open: 'https://www.xbox.com/play' },
  { id: 'playstation', name: 'PlayStation', open: 'https://psnprofiles.com/' },
  { id: 'twitch', name: 'Twitch', open: 'https://www.twitch.tv/' },
  { id: 'youtube', name: 'YouTube', open: 'https://www.youtube.com/' },
  { id: 'github', name: 'GitHub', open: 'https://github.com/' },
  { id: 'x', name: 'X', open: 'https://x.com/home' },
  { id: 'instagram', name: 'Instagram', open: 'https://www.instagram.com/' },
  { id: 'tiktok', name: 'TikTok', open: 'https://www.tiktok.com/' },
  { id: 'reddit', name: 'Reddit', open: 'https://www.reddit.com/' },
  { id: 'roblox', name: 'Roblox', open: 'https://www.roblox.com/home' },
  { id: 'soundcloud', name: 'SoundCloud', open: 'https://soundcloud.com/you' },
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
    const url = String(row.url || '').trim();
    if (!name || !/^https:\/\//i.test(url)) continue;
    seen.add(service);
    out.push({ service, name, url: url.slice(0, 300) });
    if (out.length >= 12) break;
  }
  return out;
}
