// One address for each photo, so we do not make a new one at every letter
const addresses = new WeakMap<Blob, string>();
export function addressOf(blob: Blob): string {
  if (!addresses.has(blob)) addresses.set(blob, URL.createObjectURL(blob));
  return addresses.get(blob)!;
}
