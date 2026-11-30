import { CropLossReport, PhotoCategory, SyncStatus } from '../types';

const DB_NAME = 'fasalproof_offline_v1';
const DB_VERSION = 1;
const STORE_REPORTS = 'reports';
const STORE_QUEUE = 'pending_mutations';

export interface PendingMutation {
  id: string;
  userId?: string;
  reportId: string;
  kind: 'create_report' | 'update_report' | 'upload_evidence';
  payload: Record<string, unknown>;
  fileBlob?: Blob;
  fileName?: string;
  category?: PhotoCategory;
  createdAt: string;
  baseUpdatedAt?: string;
  attempts: number;
  lastError?: string;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_REPORTS)) {
        db.createObjectStore(STORE_REPORTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        db.createObjectStore(STORE_QUEUE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function cacheReportLocally(
  report: CropLossReport,
  syncStatus: SyncStatus = 'synced'
): Promise<void> {
  try {
    const stamped: CropLossReport = {
      ...report,
      sync_status: syncStatus,
      local_updated_at: new Date().toISOString(),
    };
    await withStore(STORE_REPORTS, 'readwrite', (store) => store.put(stamped));
  } catch {
    // Graceful no-op in environments without IndexedDB
  }
}

export async function cacheReportsListLocally(reports: CropLossReport[]): Promise<void> {
  for (const r of reports) {
    await cacheReportLocally(r, r.sync_status || 'synced');
  }
}

export async function getLocalReport(reportId: string): Promise<CropLossReport | undefined> {
  try {
    return await withStore<CropLossReport | undefined>(STORE_REPORTS, 'readonly', (store) =>
      store.get(reportId)
    );
  } catch {
    return undefined;
  }
}

export async function listLocalReports(userId?: string): Promise<CropLossReport[]> {
  try {
    const all = await withStore<CropLossReport[]>(STORE_REPORTS, 'readonly', (store) =>
      store.getAll()
    );
    const filtered = userId ? all.filter((r) => r.user_id === userId) : all;
    return filtered.sort((a, b) =>
      (b.updated_at || b.local_updated_at || '').localeCompare(
        a.updated_at || a.local_updated_at || ''
      )
    );
  } catch {
    return [];
  }
}

export async function deleteLocalReport(reportId: string): Promise<void> {
  try {
    await withStore(STORE_REPORTS, 'readwrite', (store) => store.delete(reportId));
  } catch {
    // ignore
  }
}

export async function enqueueMutation(mutation: PendingMutation): Promise<void> {
  try {
    if (mutation.kind === 'update_report') {
      const existingList = await listPendingMutations();
      const existing = existingList.find(
        (m) => m.kind === 'update_report' && m.reportId === mutation.reportId
      );
      if (existing) {
        const merged: PendingMutation = {
          ...existing,
          userId: mutation.userId || existing.userId,
          payload: { ...existing.payload, ...mutation.payload },
          baseUpdatedAt: existing.baseUpdatedAt || mutation.baseUpdatedAt,
          createdAt: mutation.createdAt,
          attempts: 0,
          lastError: undefined,
        };
        await withStore(STORE_QUEUE, 'readwrite', (store) => store.put(merged));
        return;
      }
    }
    await withStore(STORE_QUEUE, 'readwrite', (store) => store.put(mutation));
  } catch {
    // ignore
  }
}

export async function listPendingMutations(): Promise<PendingMutation[]> {
  try {
    const all = await withStore<PendingMutation[]>(STORE_QUEUE, 'readonly', (store) =>
      store.getAll()
    );
    return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  } catch {
    return [];
  }
}

export async function removeMutation(id: string): Promise<void> {
  try {
    await withStore(STORE_QUEUE, 'readwrite', (store) => store.delete(id));
  } catch {
    // ignore
  }
}

export async function updateMutation(mutation: PendingMutation): Promise<void> {
  try {
    await withStore(STORE_QUEUE, 'readwrite', (store) => store.put(mutation));
  } catch {
    // ignore
  }
}
