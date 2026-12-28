// Makes .dev.vars, the settings for test mode, and puts a new random admin key in it.
// The file stays out of git. The live key is another one: MAS makes it himself.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

const settings = readFileSync(existsSync('.dev.vars') ? '.dev.vars' : '.dev.vars.example', 'utf8');
writeFileSync('.dev.vars', settings.replace(/^ADMIN_KEY=[ \t]*$/m, `ADMIN_KEY=${randomBytes(24).toString('hex')}`));
