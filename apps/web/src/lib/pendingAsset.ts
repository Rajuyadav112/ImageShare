const DB_NAME = "imageshare_studio_db";
const STORE_NAME = "pending_assets";
const KEY_NAME = "latest";

export type PendingStudioAsset = {
  blob: Blob;
  filename: string;
  mimeType: string;
  toolMode: string;
  originalSize: number;
  processedSize: number;
  savedAt: number;
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePendingStudioAsset(asset: Omit<PendingStudioAsset, "savedAt">): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put({ ...asset, savedAt: Date.now() }, KEY_NAME);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Best-effort storage
  }
}

export async function loadPendingStudioAsset(maxAgeMs = 30 * 60 * 1000): Promise<PendingStudioAsset | null> {
  try {
    const db = await openDb();
    const record = await new Promise<PendingStudioAsset | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(KEY_NAME);
      req.onsuccess = () => resolve((req.result as PendingStudioAsset) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (!record || !record.blob) return null;
    if (Date.now() - record.savedAt > maxAgeMs) {
      await clearPendingStudioAsset();
      return null;
    }
    return record;
  } catch {
    return null;
  }
}

export async function clearPendingStudioAsset(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(KEY_NAME);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {}
}

export function setPostAuthRedirect(path: string): void {
  if (typeof window === "undefined") return;
  if (!path.startsWith("/") || path.startsWith("//")) return;
  try {
    sessionStorage.setItem("post_auth_redirect", path);
  } catch {}
}

export function consumePostAuthRedirect(fallback = "/dashboard"): string {
  if (typeof window === "undefined") return fallback;
  try {
    const target = sessionStorage.getItem("post_auth_redirect");
    sessionStorage.removeItem("post_auth_redirect");
    if (target && target.startsWith("/") && !target.startsWith("//")) {
      return target;
    }
  } catch {}
  return fallback;
}
