export const STUDIO_KEY = 'couture-studio:v1';

export function readLocal<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    if (!value) return fallback;
    const parsed = JSON.parse(value);
    if (parsed === null || typeof parsed !== typeof fallback || Array.isArray(parsed) !== Array.isArray(fallback)) return fallback;
    return parsed as T;
  } catch {
    return fallback;
  }
}

let database: Promise<IDBDatabase> | undefined;
function openMediaStore() {
  if (!database) {
    database = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('couture-studio-media', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('files');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    }).catch(error => { database = undefined; throw error; });
  }
  return database;
}

export async function storeMedia(file: Blob): Promise<string> {
  const db = await openMediaStore();
  const id = crypto.randomUUID();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').put(file, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  return `media:${id}`;
}

const mediaUrls = new Map<string, Promise<string>>();
export async function deleteMedia(url: string): Promise<void> {
  if (!url.startsWith('media:')) return;
  const db = await openMediaStore();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').delete(url.slice(6));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  const cached = mediaUrls.get(url);
  mediaUrls.delete(url);
  if (cached) void cached.then(objectUrl => URL.revokeObjectURL(objectUrl)).catch(() => {});
}

export function resolveMedia(url: string): Promise<string> {
  if (!url.startsWith('media:')) return Promise.resolve(url);
  const cached = mediaUrls.get(url);
  if (cached) return cached;
  const result = openMediaStore().then(db => new Promise<string>((resolve, reject) => {
    const request = db.transaction('files').objectStore('files').get(url.slice(6));
    request.onsuccess = () => request.result instanceof Blob
      ? resolve(URL.createObjectURL(request.result))
      : reject(new Error('This media file is no longer available in this browser.'));
    request.onerror = () => reject(request.error);
  })).catch(error => { mediaUrls.delete(url); throw error; });
  mediaUrls.set(url, result);
  return result;
}
