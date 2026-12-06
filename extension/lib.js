// Pure helpers with no browser extension APIs.

const EXTENSIONS = {
  c: 'c', cpp: 'cpp', csharp: 'cs', java: 'java', python: 'py', python3: 'py',
  pythondata: 'py', javascript: 'js', typescript: 'ts', php: 'php', swift: 'swift',
  kotlin: 'kt', dart: 'dart', golang: 'go', ruby: 'rb', scala: 'scala', rust: 'rs',
  racket: 'rkt', erlang: 'erl', elixir: 'ex', bash: 'sh', mysql: 'sql',
  mssql: 'sql', oraclesql: 'sql', postgresql: 'sql',
};

export const extensionFor = (lang) => EXTENSIONS[lang] ?? 'txt';

export function solutionPath(slug, number, lang) {
  const folder = number ? `${String(number).padStart(4, '0')}-${slug}` : slug;
  return `${folder}/solution.${extensionFor(lang)}`;
}

/** Accepts "owner/name" or a GitHub URL and returns "owner/name", or null. */
export function parseRepo(input) {
  const match = String(input)
    .trim()
    .replace(/^https?:\/\/github\.com\//i, '')
    .replace(/\/+$/, '')
    .replace(/\.git$/i, '')
    .match(/^([\w.-]+)\/([\w.-]+)$/);
  return match ? `${match[1]}/${match[2]}` : null;
}

/**
 * Formats a Unix time (seconds) as ISO 8601 in this computer's time zone, for
 * example 2026-11-30T05:36:30+05:30.
 *
 * GitHub may place a commit on the contribution graph by its local day or by its
 * UTC day. To be right either way, a time that falls on different days in the two
 * (for example 00:30 in India is still the previous day in UTC) is moved to the
 * nearest moment that is on the same day in both.
 */
export function toLocalIso(seconds) {
  const DAY = 86400000;
  const MINUTE = 60000;
  let ms = seconds * 1000;
  const offset = -new Date(ms).getTimezoneOffset(); // minutes ahead of UTC
  const shift = offset * MINUTE;

  // Midnight of the local day, written as if it were UTC.
  const wallMidnight = Math.floor((ms + shift) / DAY) * DAY;
  // The stretch of that local day whose UTC date is the same date.
  const earliest = wallMidnight + Math.max(0, -shift);
  const latest = wallMidnight + DAY - Math.max(0, shift) - 1000;
  ms = Math.min(Math.max(ms, earliest), latest);

  const pad = (n) => String(n).padStart(2, '0');
  const wallClock = new Date(ms + shift).toISOString().slice(0, 19);
  const zone = `${pad(Math.floor(Math.abs(offset) / 60))}:${pad(Math.abs(offset) % 60)}`;
  return `${wallClock}${offset < 0 ? '-' : '+'}${zone}`;
}
