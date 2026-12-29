// Makes the database tables by itself, so nobody needs a computer or a terminal when the website goes online.
// It reads the files in "migrations" and runs the ones this database has not seen yet.
// (Rule for new files there: no ";" and no "--" inside a text, because we cut the file at these signs.)
import { env } from 'cloudflare:workers';
import { inTime } from './live';

const files = import.meta.glob<string>('../../migrations/*.sql', { query: '?raw', import: 'default', eager: true });
const steps = Object.entries(files)
  .map(([path, text]) => ({
    name: path.split('/').pop()!,
    commands: text.replace(/--.*$/gm, '').split(';').map((command) => command.trim()).filter(Boolean),
  }))
  .sort((a, b) => (a.name < b.name ? -1 : 1));

// The same list that Cloudflare's own tool ("cf d1 migrations apply") uses, so both can work on one database.
const list = 'CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL)';

async function missing() {
  try {
    const { results } = await env.DB.prepare('SELECT name FROM d1_migrations').all<{ name: string }>();
    return steps.filter((step) => !results.some((done) => done.name === step.name));
  } catch (error) {
    if (/no such table/i.test(String(error))) return steps; // a brand new database
    throw error;
  }
}

async function makeMissing() {
  for (const step of await missing()) {
    try {
      // One batch: everything in the file works, or nothing changes
      await env.DB.batch([list, ...step.commands].map((command) => env.DB.prepare(command))
        .concat(env.DB.prepare('INSERT INTO d1_migrations (name) VALUES (?)').bind(step.name)));
      console.log(`Database: ${step.name} is done.`);
    } catch (error) {
      // Two visitors at the same moment? Then the other one made it already, and we go on with the next file.
      if ((await missing()).includes(step)) throw error;
    }
  }
}

let ready = false; // true for as long as this copy of the server lives, so we ask only once
let waitUntil = 0;

export async function tablesReady() {
  if (ready || Date.now() < waitUntil) return;
  try {
    await inTime(makeMissing());
    ready = true;
  } catch (error) {
    waitUntil = Date.now() + 10_000; // do not let every visitor wait. The pages show their kind message
    console.error('The database tables could not be checked.', error);
  }
}
