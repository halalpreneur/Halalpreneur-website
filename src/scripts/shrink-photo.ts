// Makes a photo small on the phone, before it is sent. Drawing it new also removes hidden data,
// like the place where it was taken.
import { photoType } from '../data/photo-type';

interface Copies { big: Blob; small: Blob }
export interface Shot extends Copies {
  light: number; // how bright the photo is, 0 = black, 255 = white
  before?: Copies; // the photo before "Make it brighter"
}

const sizes = {
  big: { side: 1200, bytes: 200_000 },
  small: { side: 480, bytes: 40_000 },
};

/** Gives a big and a small copy. Throws a message for the founder when the file is not usable. */
export async function shrinkPhoto(file: File): Promise<Shot> {
  const start = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!photoType(start)) throw new Error(`“${shortName(file)}” is not a photo we can use. Please choose a JPG, PNG or WebP photo.`);

  const address = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = address;
    await photo.decode().catch(() => {
      throw new Error(`“${shortName(file)}” does not open. Please choose another photo.`);
    });
    if (Math.min(photo.naturalWidth, photo.naturalHeight) < 100) throw new Error(`“${shortName(file)}” is too small and would look blurry. Please choose a bigger one.`);
    const small = await copy(photo, sizes.small);
    return { big: await copy(photo, sizes.big), small, light: middle(brightness(pixels(await open(small)))) };
  } finally {
    URL.revokeObjectURL(address);
  }
}

const shortName = (file: File) => (file.name.length > 28 ? file.name.slice(0, 25) + '…' : file.name);

async function copy(photo: HTMLImageElement | HTMLCanvasElement, { side, bytes }: { side: number; bytes: number }): Promise<Blob> {
  let best: Blob | null = null;
  const width = photo instanceof HTMLImageElement ? photo.naturalWidth : photo.width;
  const height = photo instanceof HTMLImageElement ? photo.naturalHeight : photo.height;
  // Try with good quality first. Still too heavy? Lower the quality, then the size.
  for (const [quality, shrink] of [[0.82, 1], [0.72, 1], [0.62, 1], [0.5, 1], [0.5, 0.8], [0.45, 0.65]]) {
    const scale = Math.min(1, side / Math.max(width, height)) * shrink;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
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

// ---------- A dark photo ----------

async function open(photo: Blob): Promise<HTMLCanvasElement> {
  const address = URL.createObjectURL(photo);
  try {
    const image = new Image();
    image.src = address;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    return canvas;
  } finally {
    URL.revokeObjectURL(address);
  }
}

const pixels = (canvas: HTMLCanvasElement) => canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);

/** Counts how many points of the photo have each brightness, from 0 (black) to 255 (white). */
function brightness({ data }: ImageData): number[] {
  const count = new Array<number>(256).fill(0);
  for (let i = 0; i < data.length; i += 4) count[Math.round(data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11)]++;
  return count;
}
const middle = (count: number[]) => count.reduce((sum, n, light) => sum + n * light, 0) / count.reduce((sum, n) => sum + n, 0);

/** A brighter copy. Dark places get more light than bright ones, so white stays white and does not burn out. */
export async function brighten(shot: Shot): Promise<Shot> {
  const count = brightness(pixels(await open(shot.small)));
  // The brightest places (without the last 1%) become almost white
  let top = 255;
  for (let left = count.reduce((sum, n) => sum + n, 0) * 0.01; top > 60 && left > 0; top--) left -= count[top];
  const stretch = 250 / top;
  const now = Math.min(0.9, Math.max(0.05, (middle(count) * stretch) / 255));
  const curve = Math.min(0.9, Math.max(0.45, Math.log(0.52) / Math.log(now))); // smaller = more light
  const table = Uint8ClampedArray.from({ length: 256 }, (_, v) => 255 * Math.min(1, (v * stretch) / 255) ** curve);

  const canvas = await open(shot.big);
  const picture = pixels(canvas);
  for (let i = 0; i < picture.data.length; i++) if (i % 4 !== 3) picture.data[i] = table[picture.data[i]];
  canvas.getContext('2d')!.putImageData(picture, 0, 0);
  return { big: await copy(canvas, sizes.big), small: await copy(canvas, sizes.small), light: shot.light, before: { big: shot.big, small: shot.small } };
}
