// Does a business label fit the words that a visitor typed? Used on Home and Explore.
export function fitsWords(label: HTMLElement, text: string): boolean {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  // "cakes" should also find "cake", so we drop the last s of longer words
  return words.every((w) => label.dataset.search!.includes(w.length > 4 ? w.replace(/s$/, '') : w));
}
