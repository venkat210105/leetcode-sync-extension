// LeetCode has no official API. These endpoints are the ones its own site has used
// and they can change without notice. Requests rely on your logged-in session.

const BASE = 'https://leetcode.com';
const PAGE_SIZE = 20;

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getJson(url, pause) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { credentials: 'include' });
    if (res.ok) return res.json();
    const retryable = res.status === 403 || res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= 4) {
      throw new Error(
        `LeetCode returned ${res.status}. Check that you are logged in to leetcode.com in this browser, then try again.`,
      );
    }
    await pause(3000 * 2 ** attempt);
  }
}

/** Yields submissions from newest to oldest. */
export async function* submissions(pause = sleep) {
  let offset = 0;
  let lastKey = '';
  while (true) {
    const query = new URLSearchParams({ offset, limit: PAGE_SIZE, lastkey: lastKey });
    const page = await getJson(`${BASE}/api/submissions/?${query}`, pause);
    if (!Array.isArray(page.submissions_dump)) {
      throw new Error('Unexpected response from LeetCode. Are you logged in?');
    }
    yield* page.submissions_dump;
    if (!page.has_next) return;
    offset += PAGE_SIZE;
    lastKey = page.last_key ?? '';
    await pause(2000); // LeetCode rate-limits this endpoint
  }
}

/** Map of problem slug to { number, difficulty }. */
export async function problemIndex(pause = sleep) {
  const data = await getJson(`${BASE}/api/problems/all/`, pause);
  const levels = ['', 'Easy', 'Medium', 'Hard'];
  return new Map(
    data.stat_status_pairs.map((p) => [
      p.stat.question__title_slug,
      { number: p.stat.frontend_question_id, difficulty: levels[p.difficulty.level] },
    ]),
  );
}
