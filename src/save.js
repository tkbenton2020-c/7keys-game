// 7 Keys: The Broken Crown — Save / Load Persistence (localStorage)
const STORAGE_KEY = '7keys_arpg_saves_v1';
export const SAVE_SLOTS = ['autosave', 'slot1', 'slot2', 'slot3'];

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function listSaves() {
  const store = readStore();
  const out = {};
  for (const id of SAVE_SLOTS) out[id] = store[id] || null;
  return out;
}

export function hasAnySave() {
  const store = readStore();
  return SAVE_SLOTS.some(id => !!store[id]);
}

export function getLatestSaveSlot() {
  const store = readStore();
  let bestId = null;
  let bestTs = -1;
  for (const id of SAVE_SLOTS) {
    const s = store[id];
    if (s && (s.savedAt || 0) > bestTs) {
      bestTs = s.savedAt || 0;
      bestId = id;
    }
  }
  return bestId;
}

export function writeSave(slotId, payload) {
  const store = readStore();
  store[slotId] = {
    ...payload,
    slotId,
    savedAt: Date.now()
  };
  return writeStore(store);
}

export function readSave(slotId) {
  const store = readStore();
  return store[slotId] || null;
}

export function deleteSave(slotId) {
  const store = readStore();
  delete store[slotId];
  return writeStore(store);
}

export function formatSaveDate(ts) {
  if (!ts) return '';
  try {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' · ' +
      d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}
