import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const UNUSED = new Proxy(() => {}, {
  get: (_, key) => {
    if (key === 'then') return undefined;
    if (key === Symbol.iterator) return () => [][Symbol.iterator]();
    if (key === Symbol.toPrimitive) return () => '';
    return UNUSED;
  },
  apply: () => UNUSED,
});

export function createSurfaceScan(root) {
  const rel = (value) => path.join(root, value);
  const read = (value) => fs.readFileSync(rel(value), 'utf8');
  const exists = (value) => fs.existsSync(rel(value));

  function sourceFiles(relDir) {
    const dir = rel(relDir);
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return sourceFiles(path.join(relDir, entry.name));
      return /\.(js|mjs|vue)$/.test(entry.name)
        ? [path.join(relDir, entry.name).split(path.sep).join('/')]
        : [];
    });
  }

  function stripComments(text) {
    return text
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|[^:])\/\/.*$/gm, '$1');
  }

  function routePathsIn(text) {
    const constants = new Map();
    for (const match of text.matchAll(/\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*['"`]([^'"`]+)['"`]/g)) {
      constants.set(match[1], match[2]);
    }
    const paths = [];
    for (const match of text.matchAll(/path:\s*(['"`])([^'"`]+)\1/g)) {
      const template = match[2];
      const expanded = template.replace(/\$\{([A-Za-z_$][\w$]*)\}/g, (_, name) => constants.get(name) ?? '');
      paths.push(expanded);
    }
    for (const match of text.matchAll(/path:\s*([A-Za-z_$][\w$]*)\s*,/g)) {
      const constant = constants.get(match[1]);
      if (constant) paths.push(constant);
    }
    return paths;
  }

  function pathHits(pattern) {
    const re = new RegExp(pattern, 'i');
    const hits = [];
    for (const file of sourceFiles('src/server')) {
      const code = stripComments(read(file));
      for (const routePath of routePathsIn(code)) {
        if (re.test(routePath)) hits.push(`${file}:${routePath}`);
      }
    }
    return hits;
  }

  function codeHits(files, pattern) {
    const re = new RegExp(pattern, 'i');
    return files.flatMap((file) => {
      const lines = stripComments(read(file)).split(/\r?\n/);
      return lines.flatMap((line, index) => (re.test(line) ? [`${file}:${index + 1}`] : []));
    });
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function writeRouteNearPath(file, routePath) {
    const code = stripComments(read(file));
    const quoted = `['"\`]${escapeRegExp(routePath)}['"\`]`;
    const method = `['"\`](?:POST|PUT|PATCH|DELETE)['"\`]`;
    return new RegExp(`path:\\s*${quoted}[\\s\\S]{0,120}?method:\\s*${method}`, 'i').test(code)
      || new RegExp(`method:\\s*${method}[\\s\\S]{0,120}?path:\\s*${quoted}`, 'i').test(code);
  }

  function adapterKeys(file) {
    assertFactory(file);
    const text = read(file);
    // 工厂返回对象位于两空格缩进的 `return {`；模块级纯函数也可能有同缩进返回，取最后一处。
    const marker = text.lastIndexOf('\n  return {');
    const body = text.slice(marker === -1 ? text.indexOf('return {') : marker);
    return [...body.matchAll(/^\s{4}(?:async\s+)?([A-Za-z_$][\w$]*)\s*\(/gm)].map((m) => m[1]);
  }

  function assertFactory(file) {
    if (!/create(?:Moebooroo|Moebooru|Danbooru|Pixiv)Client/.test(read(file))) {
      throw new Error(`${file} 应含适配器工厂`);
    }
  }

  function actionIds(file) {
    return [...read(file).matchAll(/\{\s*id:\s*'([^']+)'/g)].map((m) => m[1]);
  }

  function routePaths() {
    const out = [];
    for (const file of fs.readdirSync(path.join(root, 'src/server'), { recursive: true, withFileTypes: true })) {
      if (!file.isFile() || !/\.js$/.test(file.name)) continue;
      const abs = path.join(file.parentPath ?? file.path, file.name);
      const relPath = path.relative(root, abs).split(path.sep).join('/');
      const code = read(relPath);
      for (const routePath of routePathsIn(code)) out.push({ file: relPath, path: routePath });
    }
    return out;
  }

  function webFiles(relDir = 'src/web') {
    const dir = rel(relDir);
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const relPath = `${relDir}/${entry.name}`;
      if (entry.isDirectory()) out.push(...webFiles(relPath));
      else if (/\.(js|mjs|vue)$/.test(entry.name)) out.push(relPath);
    }
    return out;
  }

  async function jsonRouteBodies({ createRoutes, createHandler, db, listenFree, overrides = {} }) {
    const services = Object.fromEntries([
      'repo', 'library', 'health', 'societies', 'logJournal', 'logQuery', 'logDiagnostics',
      'crawlQueue', 'portObserver', 'crawlRepo', 'crawlVersions', 'clock', 'review', 'ai',
      'platformRepo', 'platformClient', 'dpyComputation', 'dpyRepository', 'waterfallDomain',
      'similarityDrive', 'miscSearch', 'download',
    ].map((name) => [name, UNUSED]));
    const routes = createRoutes({
      ...services,
      db,
      logQuery: { search: () => ({ entries: [], total: 0 }) },
      stream: { close: () => {}, publish: () => {} },
      platformLogin: UNUSED,
      backupDomain: { routes: [], daily: { stop: () => {} } },
      importDomain: { routes: [], registerWorker: () => {}, shutdown: () => {} },
      ...overrides,
    }, { getServer: () => null, getInflight: () => 0 });
    const handler = createHandler({ routes, staticRoot: null });
    const server = http.createServer((req, res) => {
      res.setHeader = () => {};
      handler(req, res);
    });
    const placeholders = {
      workId: '1', artistId: '1', id: '1', imageId: '1', key: 'source-priorities',
      platform: 'Y', accountUid: 'probe', flowId: 'probe', issue: 'probe',
    };
    let port;
    const seen = [];
    try {
      port = await listenFree(server);
      for (const route of routes) {
        if (route.method !== 'GET' || route.raw) continue;
        const requestPath = route.path.replace(/:([^/]+)/g, (_, name) => encodeURIComponent(placeholders[name] ?? '1'));
        const response = await fetch(`http://127.0.0.1:${port}${requestPath}`);
        const contentType = response.headers.get('content-type') ?? '';
        if (!contentType.includes('application/json')) continue;
        let body;
        try {
          body = await response.json();
        } catch {
          continue;
        }
        seen.push({ path: route.path, status: response.status, body });
      }
    } finally {
      server.closeAllConnections();
      server.close();
    }
    return { routes, seen };
  }

  return {
    read,
    exists,
    sourceFiles,
    stripComments,
    pathHits,
    codeHits,
    writeRouteNearPath,
    adapterKeys,
    actionIds,
    routePaths,
    webFiles,
    jsonRouteBodies,
  };
}
