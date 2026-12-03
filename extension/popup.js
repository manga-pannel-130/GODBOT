const toggle = document.querySelector('#toggle');
const status = document.querySelector('#status');
const modeSafe = document.querySelector('#modeSafe');
const modePredator = document.querySelector('#modePredator');
const notice = document.querySelector('#notice');
const openButton = document.querySelector('#open');

async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

function isSupported(tab) {
  return /paperio\.site|paper-io\.com|paper-io2\.com/i.test(tab?.url || '');
}

function render(enabled) {
  status.textContent = enabled ? 'Running' : 'Paused';
  toggle.textContent = enabled ? 'Pause' : 'Start';
  toggle.setAttribute('aria-pressed', String(enabled));
}

function renderMode(mode) {
  if (mode === 'predator') {
    modePredator.classList.add('active');
    modeSafe.classList.remove('active');
  } else {
    modeSafe.classList.add('active');
    modePredator.classList.remove('active');
  }
}

async function init() {
  const settings = await chrome.storage.local.get({ enabled: false, mode: 'safe' });
  render(settings.enabled);
  renderMode(settings.mode);

  const tab = await activeTab();
  if (!isSupported(tab)) {
    notice.textContent = 'Open paperio.site, then reload the page after installing.';
    toggle.disabled = true;
  } else {
    notice.textContent = 'Ready on this tab. Keep the game focused while running.';
  }
}

toggle.addEventListener('click', async () => {
  const tab = await activeTab();
  if (!isSupported(tab)) return;
  const enabled = toggle.getAttribute('aria-pressed') !== 'true';
  await chrome.storage.local.set({ enabled });
  render(enabled);
  notice.textContent = enabled ? 'Running. Press B or Pause to stop.' : 'Paused.';
  sendMessageToContent({ type: 'PILOT_SET_ENABLED', enabled });
});

modeSafe.addEventListener('click', async () => {
  renderMode('safe');
  await chrome.storage.local.set({ mode: 'safe' });
  sendMessageToContent({ type: 'PILOT_SET_MODE', mode: 'safe' });
});

modePredator.addEventListener('click', async () => {
  renderMode('predator');
  await chrome.storage.local.set({ mode: 'predator' });
  sendMessageToContent({ type: 'PILOT_SET_MODE', mode: 'predator' });
});

function sendMessageToContent(msg) {
  activeTab().then((tab) => {
    if (tab?.id) chrome.tabs.sendMessage(tab.id, msg).catch(() => {});
  });
}

openButton.addEventListener('click', () => chrome.tabs.create({ url: 'https://paperio.site/' }));

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    if (changes.enabled) render(changes.enabled.newValue);
    if (changes.mode) renderMode(changes.mode.newValue);
  }
});

init().catch(() => {
  notice.textContent = 'Could not read settings. Try reloading the extension.';
});
