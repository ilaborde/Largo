import type { Annotation, Lesson } from "./domain";

const DB_NAME = "largo-notebook";
const DB_VERSION = 1;
const stores = ["annotations", "lessons", "audio"] as const;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => stores.forEach(store => {
      if (!request.result.objectStoreNames.contains(store)) request.result.createObjectStore(store, { keyPath: "id" });
    });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact<T>(store: string, mode: IDBTransactionMode, action: (target: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = action(transaction.objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    transaction.oncomplete = () => db.close();
  });
}

export const repository = {
  allAnnotations: () => transact<Annotation[]>("annotations", "readonly", store => store.getAll()),
  saveAnnotation: (value: Annotation) => transact<IDBValidKey>("annotations", "readwrite", store => store.put(value)),
  deleteAnnotation: (id: string) => transact<undefined>("annotations", "readwrite", store => store.delete(id) as IDBRequest<undefined>),
  allLessons: () => transact<Lesson[]>("lessons", "readonly", store => store.getAll()),
  saveLesson: (value: Lesson) => transact<IDBValidKey>("lessons", "readwrite", store => store.put(value)),
};
