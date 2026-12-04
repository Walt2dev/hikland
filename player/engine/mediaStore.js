// mediaStore.js - Guarda fotos y audios en IndexedDB (con respaldo en memoria).
const DB_NAME = 'hikland_media';
const DB_VERSION = 1;
const STORES = ['photos', 'audio'];
const memory = { photos: new Map(), audio: new Map() };
let dbPromise = null;

function hasIndexedDB() {
  return typeof indexedDB !== 'undefined';
}

function openDB() {
  if (!hasIndexedDB()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });
  return dbPromise;
}

function withStore(type, mode, fn) {
  return openDB().then((db) => {
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(type, mode);
        const store = tx.objectStore(type);
        const out = fn(store);
        tx.oncomplete = () => resolve(out && out.result !== undefined ? out.result : out);
        tx.onerror = () => resolve(null);
        tx.onabort = () => resolve(null);
      } catch (e) {
        resolve(null);
      }
    });
  });
}

export const mediaStore = {
  async put(type, item) {
    if (!item || !item.id || !STORES.includes(type)) return false;
    if (!hasIndexedDB()) {
      memory[type].set(item.id, item);
      return true;
    }
    const db = await openDB();
    if (!db) { memory[type].set(item.id, item); return true; }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(type, 'readwrite');
        tx.objectStore(type).put(item);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  },

  async list(type) {
    if (!STORES.includes(type)) return [];
    if (!hasIndexedDB()) {
      return [...memory[type].values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    }
    const db = await openDB();
    if (!db) return [...memory[type].values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(type, 'readonly');
        const req = tx.objectStore(type).getAll();
        req.onsuccess = () => {
          const rows = Array.isArray(req.result) ? req.result : [];
          resolve(rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
        };
        req.onerror = () => resolve([]);
      } catch (e) { resolve([]); }
    });
  },

  async get(type, id) {
    if (!STORES.includes(type) || !id) return null;
    if (!hasIndexedDB()) return memory[type].get(id) || null;
    const db = await openDB();
    if (!db) return memory[type].get(id) || null;
    return new Promise((resolve) => {
      try {
        const req = db.transaction(type, 'readonly').objectStore(type).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
  },

  async remove(type, id) {
    if (!STORES.includes(type) || !id) return false;
    memory[type].delete(id);
    if (!hasIndexedDB()) return true;
    const db = await openDB();
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(type, 'readwrite');
        tx.objectStore(type).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (e) { resolve(false); }
    });
  },

  async count(type) {
    const rows = await this.list(type);
    return rows.length;
  }
};

export function newMediaId(prefix = 'm') {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
}
