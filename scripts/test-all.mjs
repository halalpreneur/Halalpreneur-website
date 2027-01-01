// Runs all tests at the same time. Each one gets its own copy of the project, so they do not disturb each other.
// Run it with: npm test   (after npm run setup)
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';

const here = process.cwd();
const folder = mkdtempSync(join(tmpdir(), 'tests-'));
const leaveOut = ['node_modules', '.git', 'preview', 'design'];
const names = process.argv.length > 2 ? process.argv.slice(2) : ['test-website', 'test-asks', 'test-bazaar', 'test-live', 'test-app', 'test-news', 'test-people', 'test-shops', 'test-founder', 'test-admin', 'test-form', 'check-links', 'test-ratings', 'test-search', 'test-domain']; // the slowest first

let bad = 0;
async function run(name) {
  const copy = join(folder, name);
  cpSync(here, copy, { recursive: true, filter: (from) => resolve(from) === here || !leaveOut.includes(basename(from)) });
  symlinkSync(join(here, 'node_modules'), join(copy, 'node_modules'));
  const start = Date.now();
  let text = '';
  const test = spawn('node', ['--no-warnings', `scripts/${name}.mjs`], { cwd: copy });
  for (const out of [test.stdout, test.stderr]) out.on('data', (part) => (text += part));
  const code = await new Promise((done) => test.on('close', done));
  if (code) bad++;
  const good = (text.match(/^ {2}ok /gm) ?? []).length;
  console.log(`${code ? 'FAIL' : ' ok '} ${name}: ${good ? `${good} checks, ` : ''}${Math.round((Date.now() - start) / 1000)} seconds`);
  if (code) console.log(text.split('\n').filter((line) => line && !line.startsWith('  ok ')).slice(-40).join('\n'));
}
const waiting = [...names];
const together = Math.max(1, Math.min(3, cpus().length - 1)); // more at once makes the computer too slow, and tests fail for no reason
await Promise.all(Array.from({ length: together }, async () => { while (waiting.length) await run(waiting.shift()); }));
rmSync(folder, { recursive: true, force: true });
console.log(bad ? `\n${bad} test(s) found a problem.` : '\nEverything passed.');
process.exit(bad ? 1 : 0);
