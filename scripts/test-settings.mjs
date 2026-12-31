// Makes .dev.vars, the settings for test mode, and puts a new random admin key and push key in it.
// The file stays out of git. The live keys are others: MAS makes them himself.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { generateKeyPairSync, randomBytes } from 'node:crypto';

const { x, y, d } = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
const open = Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]).toString('base64url');
let settings = readFileSync(existsSync('.dev.vars') ? '.dev.vars' : '.dev.vars.example', 'utf8');
if (!/^PUSH_KEY=/m.test(settings)) settings = `${settings.trimEnd()}\nPUSH_KEY=\n`; // a file from before we had this key
writeFileSync('.dev.vars', settings
  .replace(/^ADMIN_KEY=[ \t]*$/m, `ADMIN_KEY=${randomBytes(24).toString('hex')}`)
  .replace(/^PUSH_KEY=[ \t]*$/m, `PUSH_KEY=${open}.${d}`));
