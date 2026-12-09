import { DEFAULT_CONFIG } from './config.js';
import { createStarterItems } from './constants.js';
import { uid, blobToDataUrl, dataUrlToBlob } from './utils.js';

const STORAGE_KEY = 'our_seasons_state_v1';
const IDB_NAME = 'our_seasons_files_v1';
const IDB_STORE = 'files';

let idbPromise = null;
const objectUrlCache = new Map();

function openFilesDb() {
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return idbPromise;
}

export async function saveLocalFile(blob, { id = uid('file'), name = 'file', mimeType = blob.type } = {}) {
  const db = await openFilesDb();
  const record = { id, name, mimeType: mimeType || blob.type || 'application/octet-stream', blob, updatedAt: new Date().toISOString() };
  await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  if (objectUrlCache.has(id)) {
    URL.revokeObjectURL(objectUrlCache.get(id));
    objectUrlCache.delete(id);
  }
  return record;
}

export async function getLocalFile(id) {
  if (!id) return null;
  const db = await openFilesDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllLocalFiles() {
  const db = await openFilesDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteLocalFile(id) {
  if (!id) return;
  const db = await openFilesDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  if (objectUrlCache.has(id)) {
    URL.revokeObjectURL(objectUrlCache.get(id));
    objectUrlCache.delete(id);
  }
}

export async function getFileObjectUrl(id) {
  if (!id) return null;
  if (objectUrlCache.has(id)) return objectUrlCache.get(id);
  const record = await getLocalFile(id);
  if (!record || !record.blob) return null;
  const url = URL.createObjectURL(record.blob);
  objectUrlCache.set(id, url);
  return url;
}

/* ---------- Main Reactive Store ---------- */

function defaultState() {
  return {
    settings: {
      familyName: DEFAULT_CONFIG.defaultFamilyName,
      subtitle: DEFAULT_CONFIG.defaultSubtitle,
      supabaseUrl: DEFAULT_CONFIG.supabaseUrl,
      supabaseAnonKey: DEFAULT_CONFIG.supabaseAnonKey
    },
    items: createStarterItems(),
    deletedIds: []
  };
}

class Store {
  constructor() {
    this.state = this.load();
    this.listeners = new Set();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const defaults = defaultState().settings;
      const savedSettings = parsed.settings || {};
      const mergedSettings = {
        ...defaults,
        ...savedSettings,
        familyName:
          !savedSettings.familyName || savedSettings.familyName === 'Our Seasons'
            ? defaults.familyName
            : savedSettings.familyName,
        subtitle:
          !savedSettings.subtitle || savedSettings.subtitle === 'Family Traditions & Activities'
            ? defaults.subtitle
            : savedSettings.subtitle,
        supabaseUrl: savedSettings.supabaseUrl || defaults.supabaseUrl,
        supabaseAnonKey: savedSettings.supabaseAnonKey || defaults.supabaseAnonKey
      };
      return {
        settings: mergedSettings,
        items: Array.isArray(parsed.items) ? parsed.items : [],
        deletedIds: Array.isArray(parsed.deletedIds) ? parsed.deletedIds : []
      };
    } catch {
      return defaultState();
    }
  }

  persist(changeMeta = { type: 'local' }) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    this.listeners.forEach((fn) => fn(this.state, changeMeta));
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getSettings() {
    return this.state.settings;
  }

  updateSettings(patch) {
    this.state.settings = { ...this.state.settings, ...patch };
    this.persist({ type: 'settings' });
  }

  getItems() {
    return this.state.items;
  }

  getItem(id) {
    return this.state.items.find((i) => i.id === id) || null;
  }

  addItem(itemData) {
    const now = new Date().toISOString();
    const item = {
      id: itemData.id || uid('item'),
      month: Number(itemData.month),
      category: itemData.category || 'activity',
      title: String(itemData.title || '').trim(),
      price: String(itemData.price || '').trim(),
      summary: String(itemData.summary || '').trim(),
      website: String(itemData.website || '').trim(),
      mapsUrl: String(itemData.mapsUrl || '').trim(),
      eventDate: String(itemData.eventDate || '').trim(),
      eventTime: String(itemData.eventTime || '').trim(),
      prepAheadNote: String(itemData.prepAheadNote || '').trim(),
      checklist: Array.isArray(itemData.checklist) ? itemData.checklist : [],
      coverFileId: itemData.coverFileId || null,
      pdfFileId: itemData.pdfFileId || null,
      pdfFileName: itemData.pdfFileName || '',
      completions: itemData.completions || {},
      createdAt: itemData.createdAt || now,
      updatedAt: now
    };
    this.state.items.unshift(item);
    this.persist({ type: 'upsert', item });
    return item;
  }

  updateItem(id, patch) {
    const idx = this.state.items.findIndex((i) => i.id === id);
    if (idx === -1) return null;
    const updated = {
      ...this.state.items[idx],
      ...patch,
      updatedAt: new Date().toISOString()
    };
    this.state.items[idx] = updated;
    this.persist({ type: 'upsert', item: updated });
    return updated;
  }

  deleteItem(id) {
    const existing = this.getItem(id);
    if (!existing) return;
    this.state.items = this.state.items.filter((i) => i.id !== id);
    if (!this.state.deletedIds.includes(id)) {
      this.state.deletedIds.push(id);
    }
    this.persist({ type: 'delete', id });
  }

  isDoneForYear(item, year) {
    return Boolean(item?.completions?.[String(year)]?.done);
  }

  toggleCompletion(itemId, year) {
    const item = this.getItem(itemId);
    if (!item) return false;
    const key = String(year);
    const completions = { ...(item.completions || {}) };
    const existing = completions[key];
    if (existing && existing.done) {
      // Preserve note/photo if they had one, or remove clean empty completion
      if (existing.note || existing.photoFileId) {
        completions[key] = { ...existing, done: false };
      } else {
        delete completions[key];
      }
      this.updateItem(itemId, { completions });
      return false;
    }
    completions[key] = {
      ...(existing || {}),
      done: true,
      completedAt: new Date().toISOString()
    };
    this.updateItem(itemId, { completions });
    return true;
  }

  updateMemory(itemId, year, { note, photoFileId }) {
    const item = this.getItem(itemId);
    if (!item) return;
    const key = String(year);
    const completions = { ...(item.completions || {}) };
    const prev = completions[key] || { done: true, completedAt: new Date().toISOString() };
    completions[key] = {
      ...prev,
      done: true,
      note: note !== undefined ? note : prev.note || '',
      photoFileId: photoFileId !== undefined ? photoFileId : prev.photoFileId || null
    };
    this.updateItem(itemId, { completions });
  }

  resetMonth(monthIndex, year) {
    const key = String(year);
    let count = 0;
    const now = new Date().toISOString();
    const touched = [];
    this.state.items = this.state.items.map((item) => {
      if (item.month !== monthIndex) return item;
      if (!item.completions?.[key]?.done) return item;
      const completions = { ...item.completions };
      if (completions[key].note || completions[key].photoFileId) {
        completions[key] = { ...completions[key], done: false };
      } else {
        delete completions[key];
      }
      count += 1;
      const next = { ...item, completions, updatedAt: now };
      touched.push(next);
      return next;
    });
    if (count > 0) {
      this.persist({ type: 'bulk_upsert', items: touched });
    }
    return count;
  }

  importItems(newItems) {
    const added = [];
    const existingKeys = new Set(
      this.state.items.map((i) => `${i.month}::${i.category}::${i.title.toLowerCase()}`)
    );
    for (const item of newItems) {
      const k = `${item.month}::${item.category}::${item.title.toLowerCase()}`;
      if (existingKeys.has(k)) continue;
      existingKeys.add(k);
      this.state.items.push(item);
      added.push(item);
    }
    if (added.length > 0) {
      this.persist({ type: 'bulk_upsert', items: added });
    }
    return { addedCount: added.length, skippedCount: newItems.length - added.length };
  }

  mergeRemoteItems(remoteItems, remoteSettings = null) {
    const localMap = new Map(this.state.items.map((i) => [i.id, i]));
    const deletedSet = new Set(this.state.deletedIds);

    for (const rItem of remoteItems) {
      if (deletedSet.has(rItem.id)) continue;
      const local = localMap.get(rItem.id);
      if (!local || new Date(rItem.updatedAt).getTime() >= new Date(local.updatedAt).getTime()) {
        localMap.set(rItem.id, rItem);
      }
    }

    this.state.items = Array.from(localMap.values());
    if (remoteSettings) {
      this.state.settings = {
        ...this.state.settings,
        familyName: remoteSettings.familyName || this.state.settings.familyName,
        subtitle: remoteSettings.subtitle || this.state.settings.subtitle
      };
    }
    this.persist({ type: 'remote_merge' });
  }

  clearAllItems() {
    const ids = this.state.items.map((i) => i.id);
    this.state.items = [];
    this.state.deletedIds = Array.from(new Set([...this.state.deletedIds, ...ids]));
    this.persist({ type: 'clear_all', ids });
  }

  clearLocalOnly() {
    this.state.items = [];
    this.state.deletedIds = [];
    this.persist({ type: 'local_reset' });
  }

  restoreStarterItems() {
    const starters = createStarterItems();
    this.importItems(starters);
  }

  async exportFullBackup() {
    const files = await getAllLocalFiles();
    const serializedFiles = [];
    for (const f of files) {
      if (!f.blob) continue;
      serializedFiles.push({
        id: f.id,
        name: f.name,
        mimeType: f.mimeType,
        dataUrl: await blobToDataUrl(f.blob)
      });
    }
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: {
        familyName: this.state.settings.familyName,
        subtitle: this.state.settings.subtitle
      },
      items: this.state.items,
      files: serializedFiles
    };
  }

  async importFullBackup(backupObj) {
    if (!backupObj || !Array.isArray(backupObj.items)) {
      throw new Error('Invalid backup file format.');
    }
    if (Array.isArray(backupObj.files)) {
      for (const f of backupObj.files) {
        if (!f.id || !f.dataUrl) continue;
        const blob = await dataUrlToBlob(f.dataUrl);
        await saveLocalFile(blob, { id: f.id, name: f.name || 'file', mimeType: f.mimeType || blob.type });
      }
    }
    if (backupObj.settings) {
      this.state.settings = {
        ...this.state.settings,
        familyName: backupObj.settings.familyName || this.state.settings.familyName,
        subtitle: backupObj.settings.subtitle || this.state.settings.subtitle
      };
    }
    this.state.items = backupObj.items;
    this.state.deletedIds = [];
    this.persist({ type: 'bulk_upsert', items: this.state.items });
  }
}

export const store = new Store();
