// At the end of every build: writes /sw.js from src/app/service-worker.js, with the list of our own scripts and fonts.
// Another list = another file, so every phone notices a new version by itself. astro.config.mjs starts this.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Only needed in the founder form and the founder kit, and they need the internet anyway
const without = /\/(form\.|form-parts|draw-kit|kit\.|listing|shrink-photo|suggest|thanks|_code_|_page_|LabelMaker|investors)/;

export default {
  name: 'service-worker',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const folder = fileURLToPath(dir);
      const scripts = readdirSync(`${folder}/_astro`).filter((name) => name.endsWith('.js')).map((name) => `/_astro/${name}`);
      const needs = (name) => [...readFileSync(folder + name, 'utf8').matchAll(/["']\.\/([^"']+\.js)["']/g)].map((m) => `/_astro/${m[1]}`);
      // A script that a kept script needs must be there too
      const list = new Set(scripts.filter((name) => !without.test(name)));
      for (const name of list) for (const other of needs(name)) list.add(other);
      const files = [...list].sort().concat('/fonts/rozha.woff2', '/fonts/anek.woff2', '/fonts/anek-rupee.woff2');
      const code = readFileSync('src/app/service-worker.js', 'utf8');
      if (!code.includes('/*FILES*/ []')) throw new Error('The place for the list is missing in service-worker.js');
      writeFileSync(`${folder}/sw.js`, code.replace('/*FILES*/ []', JSON.stringify(files)));
    },
  },
};
