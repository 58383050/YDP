import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '..', '..');

function readConfigFile(configFile) {
  let raw;
  try {
    raw = fs.readFileSync(configFile, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return {};
    throw new Error(`cannot read config file ${configFile}: ${err.code}`);
  }
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (err) {
    throw new Error(`config file is not valid JSON: ${configFile}: ${err.message}`);
  }
}

export function loadConfig(env = process.env, { configFile = path.join(projectRoot, 'config.json') } = {}) {
  const file = readConfigFile(configFile);
  const dataDir = env.R275_DATA_DIR ?? file.dataDir ?? path.join(projectRoot, '.data');
  return {
    host: '127.0.0.1',
    port: Number(env.R275_PORT ?? file.port ?? 3001),
    dataDir,
    dbFile: path.join(dataDir, 'r275.db'),
    libraryRoot: env.R275_LIBRARY_ROOT ?? file.libraryRoot ?? path.join(dataDir, 'library'),
    staticRoot: path.join(projectRoot, 'dist', 'web'),
  };
}
