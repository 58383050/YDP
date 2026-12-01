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
    // 822：仅回环绑定——host 恒定 127.0.0.1，不提供环境变量/配置文件覆盖入口（无局域网暴露开关）。
    host: '127.0.0.1',
    port: Number(env.R275_PORT ?? file.port ?? 3001),
    dataDir,
    dbFile: path.join(dataDir, 'r275.db'),
    // R-07：生产主页探活/反解的 baseUrl 唯一来源；缺省取真实 Pixiv 站点。
    platformBaseUrl: env.R275_PLATFORM_BASE_URL ?? file.platformBaseUrl ?? 'https://www.pixiv.net',
    libraryRoot: env.R275_LIBRARY_ROOT ?? file.libraryRoot ?? path.join(dataDir, 'library'),
    staticRoot: path.join(projectRoot, 'dist', 'web'),
    // B02 §2.4（SR-B05）：凭据加密密钥——读取/覆盖职责唯一在此（env 覆盖文件键，与 port 同款次序）；
    // 经 main.js 注入 accounts/login.js，login.js 以参数接收、不自读配置。
    credentialKey: env.R275_CREDENTIAL_KEY ?? file.credentialKey,
  };
}
