import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import { LIMITS } from './limits.js';
import { extractListenerProxies } from './clash-listeners-yaml.js';

function controllerSettings(text) {
  if (text.trimStart().startsWith('{')) return JSON.parse(text);
  return Object.fromEntries([...text.matchAll(/^(external-controller|secret):[ \t]*(?:"([^"\r\n]*)"|'([^'\r\n]*)'|([^#\r\n]*))/gm)]
    .map(([, key, doubleQuoted, singleQuoted, plain]) => [key, doubleQuoted ?? singleQuoted ?? plain.trim()]));
}

const MAX_PROXY_CHAIN_DEPTH = 16;
const NON_UPSTREAM = /^(DIRECT|REJECT(?:-DROP)?|PASS|COMPATIBLE)$/i;

function requestController(controller, requestPath, secret, signal, { method = 'GET', body, contentType } = {}) {
  const transport = controller.protocol === 'https:' ? https : http;
  const headers = {};
  if (secret) headers.Authorization = `Bearer ${secret}`;
  if (contentType) headers['Content-Type'] = contentType;
  return new Promise((resolve, reject) => {
    const request = transport.request(controller, {
      method,
      path: requestPath,
      agent: false,
      headers: Object.keys(headers).length ? headers : undefined,
      signal,
    }, async (response) => {
      try {
        const status = response.statusCode;
        if (status !== 200) {
          response.destroy();
          resolve({ status, data: null });
          return;
        }
        let text = '';
        response.setEncoding('utf8');
        for await (const chunk of response) text += chunk;
        resolve({ status, data: text ? JSON.parse(text) : null });
      } catch (error) {
        reject(error);
      }
    });
    request.on('error', reject);
    request.end(body);
  });
}

function getControllerJson(controller, requestPath, secret, signal, selection) {
  return requestController(controller, requestPath, secret, signal, {
    method: selection === undefined ? 'GET' : 'PUT',
    body: selection === undefined ? undefined : JSON.stringify({ name: selection }),
  });
}

function isUpstreamLeaf(proxy) {
  return typeof proxy.type === 'string' && proxy.type.trim() !== '' && !NON_UPSTREAM.test(proxy.type)
    && !('all' in proxy) && !('now' in proxy);
}

async function resolveProviderLeaf(controller, name, secret, signal) {
  const { data } = await getControllerJson(controller, '/providers/proxies', secret, signal);
  const matches = Object.values(data?.providers ?? {})
    .flatMap(({ proxies }) => proxies ?? [])
    .filter((proxy) => proxy.name === name);
  // The selector reports only the name, so it cannot disambiguate duplicate provider entries.
  return matches.length === 1 && isUpstreamLeaf(matches[0]) ? name : null;
}

async function resolveLeaf(controller, port, secret, startName) {
  const visited = new Set();
  const signal = AbortSignal.timeout(4000);
  const rootName = startName ?? `PX-${port}`;
  const allowDirectLeaf = startName != null && startName !== `PX-${port}`;
  let name = rootName;
  for (let depth = 0; depth < MAX_PROXY_CHAIN_DEPTH; depth += 1) {
    if (visited.has(name) || NON_UPSTREAM.test(name)) return null;
    visited.add(name);
    const { status, data: proxy } = await getControllerJson(controller, `/proxies/${encodeURIComponent(name)}`, secret, signal);
    if ((depth !== 0 || allowDirectLeaf) && status === 404) return resolveProviderLeaf(controller, name, secret, signal);
    if (proxy?.name !== name) return null;
    if ((depth !== 0 || allowDirectLeaf) && isUpstreamLeaf(proxy)) return name;
    const { now, all } = proxy;
    if (typeof now !== 'string' || !now.trim() || !Array.isArray(all) || !all.includes(now)) return null;
    name = now;
  }
  return null;
}

export function nodeAlias(leaf) {
  return `node-${createHash('sha256').update(leaf).digest('hex').slice(0, 16)}`;
}

const LIVE_PORT_GROUP_RE = /^([A-Z][A-Z0-9]*)-(\d+)$/;

export function clashController(controller, secret, ports = LIMITS.PORT_CANDIDATES, listenerProxies = null) {
  const discovered = new Map();
  const groupName = port => listenerProxies?.get(port) ?? discovered.get(port) ?? `PX-${port}`;
  function indexLiveGroups(proxies = {}) {
    for (const [name, proxy] of Object.entries(proxies)) {
      if (proxy?.type !== 'Selector') continue;
      const match = LIVE_PORT_GROUP_RE.exec(name);
      if (!match) continue;
      const port = Number(match[2]);
      if (port >= 1 && port <= 65535 && !listenerProxies?.has(port)) discovered.set(port, name);
    }
  }
  return {
    async providersReady(ids) {
      const { data } = await getControllerJson(controller, '/providers/proxies', secret, AbortSignal.timeout(4000));
      return ids.every(id => data.providers[id]?.proxies?.length > 0);
    },
    async groups() {
      const { data } = await retryClashRead(async () => {
        const response = await getControllerJson(controller, '/proxies', secret, AbortSignal.timeout(4000));
        if (response.status >= 500) throw Error('controller_unavailable');
        return response;
      });
      if (!data) throw Error('controller_access_denied');
      indexLiveGroups(data.proxies);
      const allPorts = [...new Set([...ports, ...discovered.keys()])];
      return new Map(allPorts.map(port => [port, data.proxies[groupName(port)]]));
    },
    async select(port, name) {
      const result = await getControllerJson(controller, `/proxies/${encodeURIComponent(groupName(port))}`, secret, AbortSignal.timeout(4000), name);
      if (result.status !== 204) throw new Error('Clash selection failed');
    },
    async readNode(port) {
      const leaf = await resolveLeaf(controller, port, secret, listenerProxies?.get(port) ?? discovered.get(port));
      return leaf == null ? null : nodeAlias(leaf);
    },
    async reloadConfig({ path: configPath = '', payload = '' } = {}, externalSignal) {
      const timeout = AbortSignal.timeout(4000);
      const signal = externalSignal ? AbortSignal.any([timeout, externalSignal]) : timeout;
      const result = await requestController(controller, '/configs?force=true', secret, signal, {
        method: 'PUT',
        contentType: 'application/json',
        body: JSON.stringify({ path: configPath, payload }),
      });
      if (result.status !== 204 && result.status !== 200) {
        throw new Error(`Clash reload failed (HTTP ${result.status})`);
      }
    },
  };
}

export async function clashRuntime({ runtimeFile = process.env.R275_CLASH_RUNTIME_FILE ??
  (process.env.APPDATA && path.join(process.env.APPDATA, 'io.github.clash-verge-rev.clash-verge-rev', 'clash-verge.yaml')) } = {}) {
  if (!runtimeFile) return null;
  const text = (await readFile(runtimeFile, 'utf8')).replace(/^\uFEFF/, '');
  const settings = controllerSettings(text);
  const address = settings['external-controller']?.trim();
  if (!address) return null;
  const controller = new URL(address.includes('://') ? address : `http://${address}`);
  if (!['http:', 'https:'].includes(controller.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(controller.hostname) ||
      controller.username || controller.password) return null;
  const listenerProxies = extractListenerProxies(text);
  const allPorts = [...new Set([...LIMITS.PORT_CANDIDATES, ...listenerProxies.keys()])];
  return { controller: clashController(controller, settings.secret, allPorts, listenerProxies), text, directory: path.dirname(runtimeFile) };
}

export async function retryClashRead(read) {
  try {
    return await read();
  } catch {
    return read();
  }
}

export function createClashNodeReader(options) {
  return async function readNode(port) {
    try {
      // A listener reload can interrupt the controller GET after the
      // configuration was read. Re-resolve the listener for the retry.
      return await retryClashRead(async () => {
        const runtime = await clashRuntime(options);
        return runtime ? runtime.controller.readNode(port) : null;
      });
    } catch (error) {
      console.warn('Clash node read failed', port, error.code ?? error.name);
      return null;
    }
  };
}
