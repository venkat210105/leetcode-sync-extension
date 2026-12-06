import { sleep } from './leetcode.js';
import { toLocalIso } from './lib.js';

// Every commit this tool makes ends with these lines, so the repo itself records
// what has been uploaded. That holds across browsers and reinstalls.
const TRAILERS = /^LeetCode-Submission: (\d+)\nLeetCode-Path: (.+)$/m;
const MAX_RATE_LIMIT_WAITS = 70;

async function request(token, path, options = {}, pause = sleep) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://api.github.com${path}`, {
      ...options,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    if (res.status !== 403 && res.status !== 429) return res;

    const retryAfter = Number(res.headers.get('retry-after'));
    const text = await res.clone().text();
    const limited =
      res.status === 429 ||
      retryAfter > 0 ||
      res.headers.get('x-ratelimit-remaining') === '0' ||
      /rate limit/i.test(text);
    if (!limited || attempt >= MAX_RATE_LIMIT_WAITS) return res;
    await pause((retryAfter || 60) * 1000);
  }
}

async function fail(res) {
  const body = await res.json().catch(() => ({}));
  throw new Error(`GitHub returned ${res.status}: ${body.message ?? res.statusText}`);
}

async function api(config, path, options, pause) {
  const res = await request(config.token, path, options, pause);
  if (!res.ok) await fail(res);
  return res.json();
}

export const checkRepo = (config) => api(config, `/repos/${config.repo}`);

/**
 * Reads what is already in the repo: the uploaded submission ids, and for each
 * solution file the time of the newest submission committed to it.
 */
async function readHistory(config, pause) {
  const ids = new Set();
  const latest = new Map();
  for (let page = 1; ; page++) {
    const url = `/repos/${config.repo}/commits?per_page=100&page=${page}`;
    const res = await request(config.token, url, {}, pause);
    if (res.status === 409) return { empty: true, ids, latest };
    if (!res.ok) await fail(res);
    const commits = await res.json();
    for (const { commit } of commits) {
      const match = commit.message.replace(/\r/g, '').match(TRAILERS);
      if (!match) continue;
      const [, id, path] = match;
      const time = Date.parse(commit.author.date) / 1000;
      ids.add(id);
      latest.set(path, Math.max(time, latest.get(path) ?? 0));
    }
    if (commits.length < 100) return { empty: false, ids, latest };
  }
}

/** Opens the repo's default branch for adding backdated commits. */
export async function openRepo(config, pause = sleep) {
  const base = `/repos/${config.repo}`;
  const call = (path, method, body) =>
    api(config, path, { method, body: body && JSON.stringify(body) }, pause);

  const { default_branch: branch } = await call(base);
  const user = await call('/user');
  // The no-reply address links commits to your account without exposing your email.
  const identity = {
    name: user.name || user.login,
    email: `${user.id}+${user.login}@users.noreply.github.com`,
  };

  const history = await readHistory(config, pause);
  if (history.empty) {
    // The Git data API needs at least one commit to build on.
    await call(`${base}/contents/README.md`, 'PUT', {
      message: 'Initial commit',
      content: btoa('# LeetCode solutions\n'),
    });
  }

  let head = (await call(`${base}/git/ref/heads/${branch}`)).object.sha;
  let tree = (await call(`${base}/git/commits/${head}`)).tree.sha;

  return {
    has: (id) => history.ids.has(String(id)),

    /** Adds one commit for a submission, dated when it was submitted. */
    async commit({ id, path, code, time, subject }) {
      // An older submission is recorded without replacing newer code in the file.
      const isNewest = time >= (history.latest.get(path) ?? 0);
      let nextTree = tree;
      if (isNewest) {
        const created = await call(`${base}/git/trees`, 'POST', {
          base_tree: tree,
          tree: [{ path, mode: '100644', type: 'blob', content: code }],
        });
        nextTree = created.sha;
      }
      const signature = { ...identity, date: toLocalIso(time) };
      const created = await call(`${base}/git/commits`, 'POST', {
        message: `${subject}\n\nLeetCode-Submission: ${id}\nLeetCode-Path: ${path}`,
        tree: nextTree,
        parents: [head],
        author: signature,
        committer: signature,
      });
      await call(`${base}/git/refs/heads/${branch}`, 'PATCH', { sha: created.sha });
      head = created.sha;
      tree = nextTree;
      history.ids.add(String(id));
      if (isNewest) history.latest.set(path, time);
    },
  };
}
