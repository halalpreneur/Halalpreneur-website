// Reads and changes what visitors sent: reports and investor requests. PRIVATE, only for admin.
import { env } from 'cloudflare:workers';

export interface Report { id: number; message: string; status: string; created_at: string; business: string | null; ref: string | null }
export interface Intro extends Omit<Report, 'message'> { name: string; email: string; linkedin: string; category: string; note: string }

const tables = { report: 'reports', intro: 'intro_requests' } as const;
export type MessageType = keyof typeof tables;
export const isMessageType = (text: string): text is MessageType => Object.hasOwn(tables, text);

export async function readMessages() {
  const list = (table: string) =>
    env.DB.prepare(`SELECT m.*, b.name AS business, b.ref FROM ${table} m LEFT JOIN businesses b ON b.id = m.business_id ORDER BY m.status = 'done', m.id DESC LIMIT 200`);
  const [reports, intros] = await env.DB.batch([list('reports'), list('intro_requests')]);
  return { reports: reports.results as unknown as Report[], intros: intros.results as unknown as Intro[] };
}

export const countNewMessages = async () =>
  (await env.DB.prepare("SELECT (SELECT COUNT(*) FROM reports WHERE status = 'new') + (SELECT COUNT(*) FROM intro_requests WHERE status = 'new') AS n").first<number>('n')) ?? 0;

export const setMessage = (type: MessageType, id: number, status: 'new' | 'done') =>
  env.DB.prepare(`UPDATE ${tables[type]} SET status = ? WHERE id = ?`).bind(status, id).run();
export const deleteMessage = (type: MessageType, id: number) => env.DB.prepare(`DELETE FROM ${tables[type]} WHERE id = ?`).bind(id).run();
