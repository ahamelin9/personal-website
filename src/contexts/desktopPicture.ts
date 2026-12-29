// The visitor's own pictures, for the desktop and for Computer's piano: checking the file, shrinking it, and
// keeping it in IndexedDB (localStorage holds a few MB of text at most). They
// never leave the browser.

/** Larger files are turned away before they're read */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
/** The saved picture's longer side, at most */
export const MAX_SIDE = 2560;
export const JPEG_QUALITY = 0.85;

/** Why a file can't be used, or null when it can */
export const pictureProblem = (file: { type: string; size: number }): string | null => {
  if (!file.type.startsWith('image/')) return "That file isn't a picture. Choose a JPEG, PNG, GIF or WebP.";
  if (file.size > MAX_FILE_BYTES) return `That picture is ${Math.round(file.size / 1024 / 1024)} MB. Choose one under 25 MB.`;
  return null;
};

/** The size to draw a picture at so its longer side is at most `max`, keeping its shape; never enlarged */
export const fitWithin = (width: number, height: number, max = MAX_SIDE) => {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
};

/** Decode a picture file, shrink it with a canvas and return it as a JPEG. JPEG has no
 *  see-through parts: they are filled with `behind`, or the desktop's colour */
export const shrinkPicture = async (file: Blob, behind?: string): Promise<Blob> => {
  const url = URL.createObjectURL(file);
  try {
    // An <img> decodes everything the browser can show (SVG too) and turns
    // a phone photo the right way up from its EXIF orientation
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('no size');
    const { width, height } = fitWithin(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no canvas');
    ctx.fillStyle = behind ?? getComputedStyle(document.documentElement).getPropertyValue('--color-desktop').trim();
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
    if (!blob) throw new Error('no blob');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
};

// ---- IndexedDB: one database, one store, a record for each picture
const DB_NAME = 'site';
const OLD_DB_NAME = 'macos-1999'; // its name until 2026-12-28
const STORE = 'desktop';
const RECORD = 'picture';
/** The visitor's own sheet music, on Computer's piano */
const SHEET = 'sheet';

const openDb = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    // indexedDB itself can be missing, or throw, in a private window
    const request = window.indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB is blocked'));
  });

/** The database under its old name, or null when this browser never had one */
const openOldDb = () =>
  new Promise<IDBDatabase | null>(resolve => {
    const request = window.indexedDB.open(OLD_DB_NAME);
    // Only runs when there was none: abort, so opening doesn't create it
    request.onupgradeneeded = () => request.transaction?.abort();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });

/** Run one request against a database's store, then close the database */
const runOn = async <T>(db: IDBDatabase, mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = run(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error ?? request.error);
      tx.onabort = () => reject(tx.error ?? new Error('aborted'));
    });
  } finally {
    db.close();
  }
};

const withStore = async <T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> =>
  runOn(await openDb(), mode, run);

/** The picture from the database's old name, moved to the new one; null when there is none */
const moveOldPicture = async (): Promise<Blob | null> => {
  const old = await openOldDb();
  if (!old) return null;
  const value = await runOn<unknown>(old, 'readonly', store => store.get(RECORD));
  const picture = value instanceof Blob ? value : null;
  if (picture) {
    try {
      // add, not put: never over a picture chosen since
      await withStore('readwrite', store => store.add(picture, RECORD));
    } catch (error) {
      // Couldn't be saved (full, say): leave the old one for the next visit
      if (!(error instanceof DOMException && error.name === 'ConstraintError')) return picture;
    }
  }
  window.indexedDB.deleteDatabase(OLD_DB_NAME);
  return picture;
};

/** The saved picture, or null. Throws when IndexedDB can't be used here. */
export const loadPicture = async (): Promise<Blob | null> => {
  const value = await withStore<unknown>('readonly', store => store.get(RECORD));
  return value instanceof Blob ? value : moveOldPicture();
};

/** Throws when IndexedDB can't be used here (the picture then lasts only this visit) */
export const savePicture = (blob: Blob) => withStore('readwrite', store => store.put(blob, RECORD)).then(() => undefined);

export const deletePicture = () =>
  withStore('readwrite', store => store.delete(RECORD)).then(() => {
    window.indexedDB.deleteDatabase(OLD_DB_NAME);
  });

/** The saved sheet music, or null. These three throw when IndexedDB can't be used here */
export const loadSheet = async (): Promise<Blob | null> => {
  const value = await withStore<unknown>('readonly', store => store.get(SHEET));
  return value instanceof Blob ? value : null;
};
export const saveSheet = (blob: Blob) => withStore('readwrite', store => store.put(blob, SHEET)).then(() => undefined);
export const deleteSheet = () => withStore('readwrite', store => store.delete(SHEET)).then(() => undefined);
