import { randomBytes, randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function readKey(file) {
  const key = fs.readFileSync(file, 'utf8');
  if (!/^[\da-f]{64}$/.test(key)) throw new Error(`invalid local credential key: ${file}`);
  return key;
}

export function loadLocalCredentialKey(dataDir) {
  const file = path.join(dataDir, 'credential.key');
  try {
    return readKey(file);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  const key = randomBytes(32).toString('hex');
  const temporary = `${file}.${randomUUID()}.tmp`;
  // Publish a complete file without replacing a key created by another startup.
  const fd = fs.openSync(temporary, 'wx', 0o600);
  try {
    try {
      fs.writeFileSync(fd, key, { flush: true });
    } finally {
      fs.closeSync(fd);
    }
    try {
      fs.linkSync(temporary, file);
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
      return readKey(file);
    }
    return key;
  } finally {
    fs.rmSync(temporary);
  }
}
