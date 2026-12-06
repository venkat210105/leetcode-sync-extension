import { parseRepo } from './lib.js';
import { checkRepo } from './github.js';

const $ = (id) => document.getElementById(id);
const store = chrome.storage.local;
const show = (text) => { $('status').textContent = text; };

const { config, status } = await store.get(['config', 'status']);
$('repo').value = config?.repo ?? '';
$('token').value = config?.token ?? '';
show(status ?? (config ? 'Ready.' : 'Enter your repository and token, then press Save.'));

chrome.storage.onChanged.addListener((changes) => {
  if (changes.status) show(changes.status.newValue);
});

$('settings').addEventListener('submit', async (event) => {
  event.preventDefault();
  const repo = parseRepo($('repo').value);
  if (!repo) return show('Enter the repository as owner/name.');
  const next = { repo, token: $('token').value.trim() };
  show('Checking repository...');
  try {
    await checkRepo(next);
    await store.set({ config: next });
    show('Saved. Press "Sync all" to upload your old solutions.');
  } catch (error) {
    show(error.message);
  }
});

for (const id of ['full', 'new']) {
  $(id).addEventListener('click', async () => {
    if (!(await store.get('config')).config) return show('Save your settings first.');
    chrome.runtime.sendMessage({ type: 'sync', full: id === 'full' });
  });
}
