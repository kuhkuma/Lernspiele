/** Minimaler IndexedDB-Schlüssel-Wert-Speicher (ohne Zusatzbibliothek). Fällt auf Arbeitsspeicher zurück. */
const DB_NAME = "lerniversum";
const STORE = "kv";

let dbPromise: Promise<IDBDatabase> | null = null;
const memory = new Map<string, unknown>();

function hasIdb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  if (!hasIdb()) return memory.get(key) as T | undefined;
  try {
    return (await tx<T>("readonly", (s) => s.get(key) as IDBRequest<T>)) ?? undefined;
  } catch {
    return memory.get(key) as T | undefined;
  }
}

export async function idbSet(key: string, value: unknown): Promise<void> {
  memory.set(key, value);
  if (!hasIdb()) return;
  try {
    await tx("readwrite", (s) => s.put(value, key));
  } catch {
    /* Speichern nicht möglich (z. B. privater Modus) – Daten bleiben bis zum Schließen erhalten */
  }
}

export async function idbClear(): Promise<void> {
  memory.clear();
  if (!hasIdb()) return;
  try {
    await tx("readwrite", (s) => s.clear());
  } catch {
    /* ignorieren */
  }
}
