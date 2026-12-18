import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decodeFileProbe } from '../../src/server/image/format.js';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dbg-'));
const file = path.join(dir, 'a.jxl');
fs.writeFileSync(file, Buffer.from('ff0a00000102', 'hex'));

const open = fs.openSync;
const read = fs.readSync;
const opens = [];
fs.openSync = (t, ...rest) => { opens.push(String(t)); return open.call(fs, t, ...rest); };
try {
  try { await decodeFileProbe(file); } catch (e) { console.log('ERR', e.code, e.message); }
} finally { fs.openSync = open; }
console.log(opens);
console.log('sharp jxl?', Boolean((await import('sharp')).default.format.jxl?.input?.buffer));

