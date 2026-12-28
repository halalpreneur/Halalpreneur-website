// Looks at the first bytes of a file to see if it is really a photo.
// A name like "photo.jpg" proves nothing. The phone and the server both use this.
export function photoType(bytes: Uint8Array): string {
  const starts = (...signs: number[]) => signs.every((sign, i) => bytes[i] === sign);
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (starts(0x52, 0x49, 0x46, 0x46) && [0x57, 0x45, 0x42, 0x50].every((sign, i) => bytes[8 + i] === sign)) return 'image/webp';
  return '';
}
