// The requests of this visitor, kept only on this phone: the secret end of the link and the first words.
export interface Kept { code: string; what: string }

export function keptAsks(): Kept[] {
  try {
    const list = JSON.parse(localStorage.getItem('asks') || '[]');
    return Array.isArray(list) ? list.filter((a) => /^[\da-f]{24}$/.test(a?.code)) : [];
  } catch {
    return [];
  }
}
const save = (list: Kept[]) => {
  try { localStorage.setItem('asks', JSON.stringify(list.slice(0, 5))); } catch {}
};
export const keepAsk = (code: string, what: string) => save([{ code, what: what.slice(0, 80) }, ...keptAsks().filter((a) => a.code !== code)]);
export const forgetAsk = (code: string) => save(keptAsks().filter((a) => a.code !== code));
