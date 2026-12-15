import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { access, copyFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { clashController } from './clash-node.js';
import { LIMITS } from './limits.js';

async function binary() {
  const explicit = process.env.R275_MIHOMO_BINARY;
  if (explicit) return explicit;
  const file = path.join(process.env.ProgramFiles, 'Clash Verge', 'verge-mihomo.exe');
  await access(file);
  return file;
}

async function localPort(requested = 0) {
  const socket = createServer();
  await new Promise((resolve, reject) => socket.once('error', reject).listen(requested, '127.0.0.1', resolve));
  const { port } = socket.address();
  await new Promise(resolve => socket.close(resolve));
  return port;
}

// Clash Verge's generated block YAML. Copy only local provider caches and routing overrides.
// Never load the live configuration into a second core (TUN, subscription refresh, controller).
async function localProviders({ directory, text }, work) {
  const lines = text.split(/\r?\n/);
  const providers = new Set();
  const result = ['proxy-providers:'];
  for (const port of LIMITS.PORT_CANDIDATES.slice(1)) {
    const start = lines.indexOf('- name: PX-' + port);
    if (start < 0) continue;
    const use = lines.indexOf('  use:', start);
    if (use < 0 || lines.slice(start + 1, use).some(line => /^\S/.test(line))) continue;
    for (let i = use + 1; /^  - [\w-]+$/.test(lines[i]); i++) providers.add(lines[i].slice(4));
  }
  for (const id of providers) {
    const start = lines.indexOf('  ' + id + ':');
    if (start < 0) throw new Error('Missing provider');
    const block = [];
    for (let i = start + 1; /^    /.test(lines[i]); i++) block.push(lines[i]);
    const file = block.find(line => line.startsWith('    path: '))?.slice(10);
    if (!/^\.\/providers\/[\w.-]+\.ya?ml$/.test(file)) throw new Error('Unsupported provider cache');
    await copyFile(path.resolve(directory, file), path.join(work, id + '.yaml'));
    result.push('  ' + id + ':', '    type: file', '    path: ./' + id + '.yaml');
    let override = false;
    for (const line of block) {
      if (/^    \S/.test(line)) override = line === '    override:';
      if (override || /^    (?:filter|exclude-filter|exclude-type):/.test(line)) result.push(line);
    }
  }
  if (!providers.size) throw new Error('Missing selector providers');
  return { yaml: result.join('\n'), use: [...providers] };
}

// Keep the runtime resolver and outbound interface, without opening a DNS listener.
function resolverSettings(text) {
  const lines = text.split(/\r?\n/);
  const result = lines.filter(line => /^(?:ipv6|interface-name): /.test(line));
  const start = lines.indexOf('dns:');
  if (start < 0) return result;
  result.push('dns:');
  let copy = false;
  for (let i = start + 1; /^  /.test(lines[i]); i++) {
    const line = lines[i];
    if (!line.startsWith('  - ')) copy = /^  (?:enable|ipv6|default-nameserver|proxy-server-nameserver|nameserver):/.test(line);
    if (copy) result.push(line);
  }
  return result;
}

export async function withProbeKernel(runtime, run, { port: businessPort, signal } = {}) {
  const exe = await binary();
  const work = await mkdtemp(path.join(tmpdir(), 'r275-pixiv-'));
  let child, closed;
  try {
    const { yaml, use } = await localProviders(runtime, work);
    const address = '127.0.0.1:' + await localPort();
    const secret = randomUUID();
    const lanes = [];
    const ports = businessPort ? [businessPort] : LIMITS.PORT_CANDIDATES.slice(1);
    for (const port of ports) lanes.push({ port, listener: await localPort(businessPort) });
    const listeners = lanes.map(({ port, listener }) => ({
      name: 'probe-' + port, type: 'mixed', listen: '127.0.0.1', port: listener, proxy: 'PX-' + port,
    }));
    const groups = listeners.map(listener => ({ name: listener.proxy, type: 'select', use }));
    const config = [
      ...resolverSettings(runtime.text),
      'external-controller: ' + address, 'secret: ' + secret, 'allow-lan: false', 'tun: {enable: false}',
      'profile: {store-selected: false}', yaml, 'proxy-groups: ' + JSON.stringify(groups),
      'listeners: ' + JSON.stringify(listeners), 'rules: ["MATCH,REJECT"]',
    ];
    await writeFile(path.join(work, 'config.yaml'), config.join('\n'), { mode: 0o600 });
    signal?.throwIfAborted();
    child = spawn(exe, ['-d', work], { windowsHide: true, stdio: 'ignore', timeout: businessPort ? 0 : 180000 });
    const terminate = () => child.kill();
    process.once('exit', terminate);
    signal?.addEventListener('abort', terminate, { once: true });
    child.once('close', () => {
      process.off('exit', terminate);
      signal?.removeEventListener('abort', terminate);
    });
    closed = new Promise(resolve => {
      child.once('error', resolve);
      child.once('close', resolve);
    });
    const controller = clashController(new URL('http://' + address), secret, ports);
    for (let attempt = 0; attempt < 100 && child.exitCode == null; attempt++) {
      signal?.throwIfAborted();
      const ready = await controller.providersReady(use).catch(() => false);
      const active = ready && await controller.groups();
      if (active && lanes.every(({ port }) => active.get(port)?.type === 'Selector')) {
        return await run(controller, lanes, closed);
      }
      await wait(100);
    }
    throw new Error('Probe core unavailable');
  } finally {
    if (child?.pid && child.exitCode == null) child.kill();
    await closed;
    await rm(work, { recursive: true, force: true, maxRetries: 3 });
  }
}
