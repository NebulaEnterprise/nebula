export const DESKTOP_VERSION = '1.0.12';

export function versionBehind(current, latest = DESKTOP_VERSION) {
  const parts = (value) => String(value || '').replace(/^v/i, '').split('.').map((part) => parseInt(part, 10) || 0);
  const have = parts(current);
  const want = parts(latest);
  for (let i = 0; i < 3; i += 1) {
    if ((have[i] || 0) < (want[i] || 0)) return true;
    if ((have[i] || 0) > (want[i] || 0)) return false;
  }
  return false;
}
