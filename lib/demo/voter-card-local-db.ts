import type { DemoVoterCardDisplay, VoterCardFormValues } from "@/lib/demo/voter-card-types";

const DATABASE_NAME = "electoral-project-demo";
const DATABASE_VERSION = 1;
const DRAFT_STORE = "voterCardDrafts";
const PHOTO_STORE = "voterCardPhotos";
const DISPLAY_STORE = "voterCardDisplays";
export const DEFAULT_DRAFT_ID = "current-voter-card";
export const DRAFT_LIFETIME_MS = 60 * 60 * 1000;

export type VoterCardDraft = VoterCardFormValues & {
  id: string;
  photo?: Blob;
  updatedAt: number;
  expiresAt: number;
};

export type VoterCardPhoto = {
  voterId: string;
  photo: Blob;
  issuedAt: string;
  expiresAt: string;
  createdAt: number;
};

export type StoredVoterCardDisplay = DemoVoterCardDisplay & {
  createdAt: number;
};

export class LocalVoterCardStorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "LocalVoterCardStorageError";
  }
}

function ensureBrowserStorage() {
  if (typeof window === "undefined" || !window.indexedDB) {
    throw new LocalVoterCardStorageError("Local photo storage is unavailable in this browser.");
  }
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed."));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB transaction was aborted."));
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB transaction failed."));
  });
}

async function openDatabase(): Promise<IDBDatabase> {
  ensureBrowserStorage();
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(DRAFT_STORE)) {
        const store = database.createObjectStore(DRAFT_STORE, { keyPath: "id" });
        store.createIndex("expiresAt", "expiresAt");
      }
      if (!database.objectStoreNames.contains(PHOTO_STORE)) {
        const store = database.createObjectStore(PHOTO_STORE, { keyPath: "voterId" });
        store.createIndex("expiresAt", "expiresAt");
      }
      if (!database.objectStoreNames.contains(DISPLAY_STORE)) {
        const store = database.createObjectStore(DISPLAY_STORE, { keyPath: "voterId" });
        store.createIndex("expiresAt", "expiresAt");
        store.createIndex("createdAt", "createdAt");
      }
    };
    request.onblocked = () => reject(new LocalVoterCardStorageError("Local storage is being used by another tab. Close other project tabs and try again."));
    request.onerror = () => reject(new LocalVoterCardStorageError("Local voter-card storage could not be opened.", { cause: request.error }));
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
  });
}

function displayExpired(record: Pick<StoredVoterCardDisplay | VoterCardPhoto, "expiresAt">, now: number) {
  return Date.parse(record.expiresAt) <= now;
}

export async function purgeExpiredLocalVoterCardData(now = Date.now()): Promise<string[]> {
  const database = await openDatabase();
  const expiredVoterIds = new Set<string>();
  try {
    const transaction = database.transaction([DRAFT_STORE, PHOTO_STORE, DISPLAY_STORE], "readwrite");
    const draftStore = transaction.objectStore(DRAFT_STORE);
    const photoStore = transaction.objectStore(PHOTO_STORE);
    const displayStore = transaction.objectStore(DISPLAY_STORE);
    const [drafts, photos, displays] = await Promise.all([
      requestResult<VoterCardDraft[]>(draftStore.getAll()),
      requestResult<VoterCardPhoto[]>(photoStore.getAll()),
      requestResult<StoredVoterCardDisplay[]>(displayStore.getAll()),
    ]);
    for (const draft of drafts) if (draft.expiresAt <= now) draftStore.delete(draft.id);
    for (const photo of photos) {
      if (displayExpired(photo, now)) {
        expiredVoterIds.add(photo.voterId);
        photoStore.delete(photo.voterId);
      }
    }
    for (const display of displays) {
      if (displayExpired(display, now)) {
        expiredVoterIds.add(display.voterId);
        displayStore.delete(display.voterId);
      }
    }
    await transactionDone(transaction);
    return [...expiredVoterIds];
  } finally {
    database.close();
  }
}

export async function saveVoterCardDraft(
  values: VoterCardFormValues,
  photo: Blob | undefined,
  now = Date.now(),
): Promise<VoterCardDraft> {
  const record: VoterCardDraft = {
    id: DEFAULT_DRAFT_ID,
    ...values,
    ...(photo ? { photo } : {}),
    updatedAt: now,
    expiresAt: now + DRAFT_LIFETIME_MS,
  };
  const database = await openDatabase();
  try {
    const transaction = database.transaction(DRAFT_STORE, "readwrite");
    transaction.objectStore(DRAFT_STORE).put(record);
    await transactionDone(transaction);
    return record;
  } catch (error) {
    throw new LocalVoterCardStorageError("Your draft could not be saved on this device.", { cause: error });
  } finally {
    database.close();
  }
}

export async function getVoterCardDraft(now = Date.now()): Promise<VoterCardDraft | null> {
  await purgeExpiredLocalVoterCardData(now);
  const database = await openDatabase();
  try {
    const record = await requestResult<VoterCardDraft | undefined>(
      database.transaction(DRAFT_STORE, "readonly").objectStore(DRAFT_STORE).get(DEFAULT_DRAFT_ID),
    );
    return record && record.expiresAt > now ? record : null;
  } finally {
    database.close();
  }
}

export async function removeVoterCardDraft(): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(DRAFT_STORE, "readwrite");
    transaction.objectStore(DRAFT_STORE).delete(DEFAULT_DRAFT_ID);
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function saveIssuedVoterCardLocally(
  card: DemoVoterCardDisplay,
  photo?: Blob,
): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction([DRAFT_STORE, PHOTO_STORE, DISPLAY_STORE], "readwrite");
    transaction.objectStore(DISPLAY_STORE).put({ ...card, createdAt: Date.now() } satisfies StoredVoterCardDisplay);
    if (photo) {
      transaction.objectStore(PHOTO_STORE).put({
        voterId: card.voterId,
        photo,
        issuedAt: card.issuedAt,
        expiresAt: card.expiresAt,
        createdAt: Date.now(),
      } satisfies VoterCardPhoto);
    }
    transaction.objectStore(DRAFT_STORE).delete(DEFAULT_DRAFT_ID);
    await transactionDone(transaction);
  } catch (error) {
    throw new LocalVoterCardStorageError("The issued card could not be saved for browser restoration.", { cause: error });
  } finally {
    database.close();
  }
}

export async function getIssuedVoterCardPhoto(voterId: string, now = Date.now()): Promise<Blob | null> {
  await purgeExpiredLocalVoterCardData(now);
  const database = await openDatabase();
  try {
    const record = await requestResult<VoterCardPhoto | undefined>(
      database.transaction(PHOTO_STORE, "readonly").objectStore(PHOTO_STORE).get(voterId),
    );
    return record && !displayExpired(record, now) ? record.photo : null;
  } finally {
    database.close();
  }
}

export async function getLatestIssuedVoterCardDisplay(now = Date.now()): Promise<StoredVoterCardDisplay | null> {
  await purgeExpiredLocalVoterCardData(now);
  const database = await openDatabase();
  try {
    const records = await requestResult<StoredVoterCardDisplay[]>(
      database.transaction(DISPLAY_STORE, "readonly").objectStore(DISPLAY_STORE).getAll(),
    );
    return records
      .filter((record) => !displayExpired(record, now))
      .sort((left, right) => right.createdAt - left.createdAt)[0] ?? null;
  } finally {
    database.close();
  }
}

export async function removeIssuedVoterCardPhoto(voterId: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(PHOTO_STORE, "readwrite");
    transaction.objectStore(PHOTO_STORE).delete(voterId);
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function clearIssuedVoterCardLocalData(voterId: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction([PHOTO_STORE, DISPLAY_STORE], "readwrite");
    transaction.objectStore(PHOTO_STORE).delete(voterId);
    transaction.objectStore(DISPLAY_STORE).delete(voterId);
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function clearAllLocalVoterCardData(): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction([DRAFT_STORE, PHOTO_STORE, DISPLAY_STORE], "readwrite");
    transaction.objectStore(DRAFT_STORE).clear();
    transaction.objectStore(PHOTO_STORE).clear();
    transaction.objectStore(DISPLAY_STORE).clear();
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}
