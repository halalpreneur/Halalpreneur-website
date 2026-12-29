// Helps with spelling mistakes. Used by the search and by the City box.

/** How a word sounds. "byriani", "biriyani" and "biryani" sound the same, so they get the same letters. */
export const sound = (w: string) =>
  w.replace(/ph/g, 'f').replace(/([bdgjkpt])h/g, '$1').replace(/c(?!h)|q/g, 'k').replace(/w/g, 'v').replace(/z/g, 'j')
    .replace(/y/g, 'i').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/(.)\1+/gu, '$1').replace(/(.)h$/, '$1');

/** How many letters are wrong between two words. Two letters in the wrong order count as one mistake. */
export function mistakes(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    [before, last] = [last, row];
  }
  return last[b.length];
}
