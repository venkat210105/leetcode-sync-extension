import { solutionPath } from './lib.js';
import { submissions, problemIndex, sleep } from './leetcode.js';
import { openRepo } from './github.js';

// Incremental runs look this far past the last seen submission, as a safety margin.
const OVERLAP_SECONDS = 3600;

/**
 * Commits every accepted submission that the repo does not have yet, oldest first,
 * each dated when it was submitted.
 *
 * full = true walks the whole history. Otherwise it stops at submissions handled by
 * an earlier run, or after the first 20 if there has been no earlier run.
 *
 * `store` has get(keys) and set(values), like chrome.storage.local.
 */
export async function sync({ config, store, full, onProgress = () => {}, pause = sleep }) {
  // Kept per repo, so switching repos starts fresh.
  const watermarks = (await store.get('watermarks')).watermarks ?? {};
  const watermark = watermarks[config.repo];

  const accepted = [];
  let newest = watermark ?? 0;
  let scanned = 0;
  let committed = 0;

  for await (const s of submissions(pause)) {
    const time = Number(s.timestamp);
    if (!full) {
      if (watermark === undefined ? scanned >= 20 : time < watermark - OVERLAP_SECONDS) break;
    }
    scanned++;
    newest = Math.max(newest, time);
    if (s.status_display === 'Accepted' && typeof s.code === 'string') accepted.push(s);
    await onProgress({ scanned, committed });
  }

  if (accepted.length > 0) {
    const repo = await openRepo(config, pause);
    // LeetCode lists newest first.
    const pending = accepted.reverse().filter((s) => !repo.has(s.id));
    const problems = pending.length > 0 ? await problemIndex(pause) : new Map();

    for (const s of pending) {
      const info = problems.get(s.title_slug) ?? {};
      const label = [info.number, s.title].filter(Boolean).join('. ');
      const suffix = info.difficulty ? ` [${info.difficulty}]` : '';
      await repo.commit({
        id: s.id,
        path: solutionPath(s.title_slug, info.number, s.lang),
        code: s.code,
        time: Number(s.timestamp),
        subject: `Solve ${label} (${s.lang})${suffix}`,
      });
      committed++;
      await onProgress({ scanned, committed, total: pending.length });
      await pause(2000); // stay under GitHub's limits on rapid writes
    }
  }

  // Only reached if nothing threw, so a failed run is retried from the same point.
  watermarks[config.repo] = newest;
  await store.set({ watermarks });
  return { scanned, committed };
}
