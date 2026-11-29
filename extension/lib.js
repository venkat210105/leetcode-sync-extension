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
