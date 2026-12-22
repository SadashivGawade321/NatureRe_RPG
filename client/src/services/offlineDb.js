/**
 * IndexedDB offline persistence & synchronisation engine for Nature:re Urban.
 * Stores cached snapshots, local field entries, photograph data + GPS/timestamp metadata,
 * and upload acknowledgements with retry & conflict support.
 */
const DB_NAME = 'naturere-urban-offline';
const DB_VERSION = 1;

function openDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('cache')) {
        db.createObjectStore('cache', { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains('syncQueue')) {
        db.createObjectStore('syncQueue', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('localPhotos')) {
        db.createObjectStore('localPhotos', { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveOfflineCache(key, value) {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('cache', 'readwrite');
      tx.objectStore('cache').put({ key, value, updatedAt: new Date().toISOString() });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return false;
  }
}

export async function getOfflineCache(key) {
  try {
    const db = await openDb();
    return new Promise((resolve) => {
      const tx = db.transaction('cache', 'readonly');
      const req = tx.objectStore('cache').get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function listSyncQueue() {
  try {
    const db = await openDb();
    return new Promise((resolve) => {
      const tx = db.transaction('syncQueue', 'readonly');
      const req = tx.objectStore('syncQueue').getAll();
      req.onsuccess = () => resolve((req.result || []).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')));
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function getPendingSyncCount() {
  const items = await listSyncQueue();
  return items.filter((i) => i.syncStatus !== 'Synced').length;
}

export async function upsertOfflineRecord(record) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('syncQueue', 'readwrite');
    tx.objectStore('syncQueue').put(record);
    tx.oncomplete = () => resolve(record);
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeOfflineRecord(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('syncQueue', 'readwrite');
    tx.objectStore('syncQueue').delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Attempts to synchronize all Pending Sync / Failed / Saved Locally items to the backend.
 */
export async function syncPendingQueue(apiFetch) {
  const items = await listSyncQueue();
  const pending = items.filter((i) => ['Pending Sync', 'Failed', 'Saved Locally'].includes(i.syncStatus));
  const results = { synced: 0, failed: 0, conflicts: [] };

  for (const item of pending) {
    try {
      await upsertOfflineRecord({ ...item, syncStatus: 'Syncing' });
      const res = await apiFetch('/field/reports', {
        method: 'POST',
        body: JSON.stringify(item.payload),
      });
      await upsertOfflineRecord({
        ...item,
        syncStatus: 'Synced',
        acknowledgement: res.acknowledgement || { syncedAt: new Date().toISOString() },
        lastError: null,
      });
      results.synced += 1;
    } catch (err) {
      if (err.status === 409) {
        results.conflicts.push({ localItem: item, error: err.message });
      }
      await upsertOfflineRecord({
        ...item,
        syncStatus: 'Failed',
        retryCount: (item.retryCount || 0) + 1,
        lastError: err.message || 'Upload failed',
      });
      results.failed += 1;
    }
  }

  return results;
}
