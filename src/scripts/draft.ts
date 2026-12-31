// Keeps the unfinished form on the founder's own phone. Nothing here is sent to us.
// Texts go to localStorage. Photos are bigger, so they go to IndexedDB, a small database in the browser.
import { maxProducts } from '../data/listing';
import type { Shot } from './shrink-photo';

export interface Draft {
  sendId: string; // the server uses it to save the same form only once
  startedAt: number;
  step: number;
  tried: boolean; // Send was tapped, but no answer came back
  answers: Record<string, string>;
}
export type PhotoField = 'founderPhoto' | 'logo' | 'photos' | `productPhoto${number}`;
export type Shots = Record<PhotoField, Shot[]>;

const key = 'hp-listing';
export const newDraft = (): Draft => ({ sendId: crypto.randomUUID(), startedAt: Date.now(), step: 0, tried: false, answers: {} });
export const noShots = (): Shots => ({
  founderPhoto: [], logo: [], photos: [],
  ...Object.fromEntries(Array.from({ length: maxProducts }, (_, i) => [`productPhoto${i + 1}`, []])),
});

export function loadDraft(): Draft | null {
  try {
    const draft = JSON.parse(localStorage.getItem(key) ?? 'null');
    return draft?.answers && draft.sendId ? { ...newDraft(), ...draft } : null;
  } catch {
    return null;
  }
}

/** False = this browser does not let us save. */
export function saveDraft(draft: Draft): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

function store(mode: IDBTransactionMode, work: (photos: IDBObjectStore) => IDBRequest): Promise<any> {
  return new Promise((done, fail) => {
    const open = indexedDB.open('hp-listing', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('photos');
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const change = open.result.transaction('photos', mode);
      const request = work(change.objectStore('photos'));
      change.oncomplete = () => { open.result.close(); done(request.result); };
      change.onerror = change.onabort = () => { open.result.close(); fail(change.error); };
    };
  });
}

interface SavedCopies { big: ArrayBuffer; small: ArrayBuffer }
interface SavedShot extends SavedCopies { light: number; before?: SavedCopies }

// Saved as plain bytes, because iPhones sometimes can't send a photo that comes straight from here.
export async function saveShots(shots: Shots): Promise<boolean> {
  try {
    const plain: Record<string, SavedShot[]> = {};
    const bytes = async (s: { big: Blob; small: Blob }) => ({ big: await s.big.arrayBuffer(), small: await s.small.arrayBuffer() });
    for (const [field, list] of Object.entries(shots)) {
      plain[field] = await Promise.all(list.map(async (s: Shot) => ({ ...(await bytes(s)), light: s.light, before: s.before && (await bytes(s.before)) })));
    }
    await store('readwrite', (photos) => photos.put(plain, 'all'));
    return true;
  } catch {
    return false;
  }
}

export async function loadShots(): Promise<Shots> {
  const shots = noShots();
  try {
    const plain = await store('readonly', (photos) => photos.get('all'));
    const photo = (bytes: ArrayBuffer) => new Blob([bytes], { type: 'image/jpeg' });
    const both = (s: SavedCopies) => ({ big: photo(s.big), small: photo(s.small) });
    for (const field of Object.keys(shots) as PhotoField[]) {
      shots[field] = (plain?.[field] ?? []).map((s: SavedShot) => ({ ...both(s), light: s.light ?? 255, before: s.before && both(s.before) }));
    }
  } catch {
    // This browser has no such memory. The founder adds the photos again.
  }
  return shots;
}

export async function clearDraft(): Promise<void> {
  try {
    localStorage.removeItem(key);
    await store('readwrite', (photos) => photos.clear());
  } catch {
    // Nothing was saved, so there is nothing to delete.
  }
}
