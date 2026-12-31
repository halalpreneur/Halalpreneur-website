// Checks and saves the photos of a founder in Cloudflare KV.
// The phone already made each photo small. Here we check again, because we can't trust what is sent.
import { env } from 'cloudflare:workers';
import { photoType } from '../data/photo-type';

export const maxBytes = { big: 600_000, small: 150_000 };
const sizes = ['big', 'small'] as const;

export interface Photo { big: ArrayBuffer; small: ArrayBuffer; type: string }

/** Takes one photo out of the form. "none" = not sent, "wrong" = not a photo or too big. */
export async function readPhoto(form: FormData, field: string): Promise<Photo | 'none' | 'wrong'> {
  const files = sizes.map((size) => form.get(`${field}-${size}`));
  if (files.every((file) => file === null)) return 'none';
  const read: ArrayBuffer[] = [];
  let type = '';
  for (const [i, file] of files.entries()) {
    if (!(file instanceof File) || file.size > maxBytes[sizes[i]]) return 'wrong';
    const bytes = await file.arrayBuffer();
    const found = photoType(new Uint8Array(bytes, 0, Math.min(12, bytes.byteLength)));
    if (!found || (type && found !== type)) return 'wrong';
    type = found;
    read.push(bytes);
  }
  return { big: read[0], small: read[1], type };
}

/** Takes all these photos out of the form. "wrong" = what to tell the founder, for each field. */
export async function readPhotos(form: FormData, fields: string[]) {
  const photos = new Map<string, Photo>();
  const wrong: Record<string, string> = {};
  for (const field of fields) {
    const photo = await readPhoto(form, field);
    if (photo === 'wrong') wrong[field] = 'This file is not a photo we can use. Please choose another one.';
    else if (photo !== 'none') photos.set(field, photo);
  }
  return { photos, wrong };
}

/** Saves both sizes. Gives the name of the photo, or nothing when the storage is full for today. */
export async function savePhoto(ref: string, photo: Photo): Promise<string> {
  const name = `${ref}/${crypto.randomUUID()}`;
  try {
    await Promise.all(sizes.map((size) => env.PHOTOS.put(`${name}-${size}`, photo[size], { metadata: { type: photo.type } })));
    return name;
  } catch (error) {
    console.error('A photo could not be saved.', error);
    return '';
  }
}

export const deletePhotos = (names: string[]) =>
  Promise.allSettled(names.flatMap((name) => sizes.map((size) => env.PHOTOS.delete(`${name}-${size}`))));
