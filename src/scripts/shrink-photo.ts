// Makes a photo small on the phone, before it is sent. Drawing it new also removes hidden data,
// like the place where it was taken.
import { photoType } from '../data/photo-type';

export interface Shot { big: Blob; small: Blob }

const sizes = {
  big: { side: 1200, bytes: 200_000 },
  small: { side: 480, bytes: 40_000 },
};

/** Gives a big and a small copy. Throws a message for the founder when the file is not usable. */
export async function shrinkPhoto(file: File): Promise<Shot> {
  const start = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!photoType(start)) throw new Error(`“${shortName(file)}” is not a photo I can use. Please choose a JPG, PNG or WebP photo.`);

  const address = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = address;
    await photo.decode().catch(() => {
      throw new Error(`“${shortName(file)}” does not open. Please choose another photo.`);
    });
    if (Math.min(photo.naturalWidth, photo.naturalHeight) < 100) throw new Error(`“${shortName(file)}” is too small and would look blurry. Please choose a bigger one.`);
    return { big: await copy(photo, sizes.big), small: await copy(photo, sizes.small) };
  } finally {
    URL.revokeObjectURL(address);
  }
}

const shortName = (file: File) => (file.name.length > 28 ? file.name.slice(0, 25) + '…' : file.name);

async function copy(photo: HTMLImageElement, { side, bytes }: { side: number; bytes: number }): Promise<Blob> {
  let best: Blob | null = null;
  // Try with good quality first. Still too heavy? Lower the quality, then the size.
  for (const [quality, shrink] of [[0.82, 1], [0.72, 1], [0.62, 1], [0.5, 1], [0.5, 0.8], [0.45, 0.65]]) {
    const scale = Math.min(1, side / Math.max(photo.naturalWidth, photo.naturalHeight)) * shrink;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
    const pen = canvas.getContext('2d')!;
    pen.fillStyle = '#fff'; // a logo without background gets a white one
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
    best = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
    if (!best) throw new Error('This phone could not open the photo. Please try a smaller one.');
    if (best.size <= bytes) break;
  }
  return best!;
}
