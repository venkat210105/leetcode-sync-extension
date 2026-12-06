import { sync } from './sync.js';
import { checkRepo } from './github.js';

const store = chrome.storage.local;
const AUTO_ALARM = 'auto-sync';

let running = false;
let queued = null; // 'full' or 'new' if a request arrived during a run

const setStatus = (status) => store.set({ status });

async function run(full) {
  if (running) {
    queued = full || queued === 'full' ? 'full' : 'new';
    return;
  }
  running = true;
  // Calling an extension API regularly keeps the service worker alive during long syncs.
  const keepAlive = setInterval(() => chrome.runtime.getPlatformInfo(), 20000);
  try {
    const { config } = await store.get('config');
    if (!config) return;
    await setStatus('Syncing...');
    await checkRepo(config);
    const result = await sync({
      config,
      store,
      full,
      onProgress: ({ scanned, committed, total }) =>
        setStatus(
          total
            ? `Syncing... committed ${committed} of ${total}`
            : `Syncing... read ${scanned} submissions`,
        ),
    });
    await setStatus(
      `Done at ${new Date().toLocaleString()}: checked ${result.scanned}, committed ${result.committed}`,
    );
  } catch (error) {
    await setStatus(`Sync failed: ${error.message}`);
  } finally {
    clearInterval(keepAlive);
    running = false;
    if (queued) {
      const next = queued;
      queued = null;
      run(next === 'full');
    }
  }
}

async function ensureAlarm() {
  if (!(await chrome.alarms.get(AUTO_ALARM))) {
    chrome.alarms.create(AUTO_ALARM, { periodInMinutes: 15 });
  }
}
ensureAlarm();

// Periodic check: also picks up submissions made on other devices.
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === AUTO_ALARM) run(false);
});

// LeetCode polls this URL after you press Submit. Sync shortly after the polling stops.
let timer;
chrome.webRequest.onCompleted.addListener(
  ({ url }) => {
    if (url.includes('runcode')) return; // "Run" button, not a submission
    clearTimeout(timer);
    timer = setTimeout(() => run(false), 5000);
  },
  { urls: ['https://leetcode.com/submissions/detail/*/check/*'] },
);

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === 'sync') run(message.full);
});
