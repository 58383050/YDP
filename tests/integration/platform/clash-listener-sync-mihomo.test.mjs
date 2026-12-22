import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createClashListenerSync } from '../../../src/server/platform/clash-listener-sync.js';

const MIHOMO_BIN = process.env.R275_MIHOMO_BINARY
  ?? path.join(process.env.ProgramFiles ?? '', 'Clash Verge', 'verge-mihomo.exe');

async function freeLoopbackPort() {
  const server = net.createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise(resolve => server.close(resolve));
  return port;
}

function canConnectTcp(port, timeout = 300) {
  return new Promise(resolve => {
    const socket = net.connect({ host: '127.0.0.1', port, timeout });
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    const fail = () => { socket.destroy(); resolve(false); };
    socket.once('error', fail);
    socket.once('timeout', fail);
  });
}

test('clash-sync 真实 Mihomo 隔离热重载冒烟：补齐缺失端口后 127.0.0.1:<port> 立即开放监听', {
  skip: !existsSync(MIHOMO_BIN) && '需要本机 Mihomo',
}, async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'r275-mihomo-sync-'));
  t.after(() => rm(dir, { recursive: true, force: true, maxRetries: 3 }));
  const ctrlPort = await freeLoopbackPort();
  const basePort = await freeLoopbackPort();
  const newPort = await freeLoopbackPort();
  const runtimeFile = path.join(dir, 'config.yaml');
  const yaml = [
    `external-controller: 127.0.0.1:${ctrlPort}`,
    'secret: "smoke-secret"',
    'allow-lan: false',
    'tun: {enable: false}',
    'profile: {store-selected: false}',
    'listeners:',
    '- listen: 127.0.0.1',
    `  name: base-${basePort}`,
    `  port: ${basePort}`,
    '  type: mixed',
    '  udp: false',
    'rules: ["MATCH,DIRECT"]',
    '',
  ].join('\n');
  await writeFile(runtimeFile, yaml, 'utf8');

  const child = spawn(MIHOMO_BIN, ['-d', dir], { windowsHide: true, stdio: 'ignore' });
  t.after(async () => {
    if (child.exitCode == null) child.kill();
    await new Promise(resolve => setTimeout(resolve, 150));
  });
  for (let i = 0; i < 50 && child.exitCode == null; i++) {
    if (await canConnectTcp(ctrlPort, 150)) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(await canConnectTcp(basePort), true);
  assert.equal(await canConnectTcp(newPort), false);

  const db = openDatabase(':memory:');
  migrate(db);
  t.after(() => db.close());
  db.prepare('INSERT INTO site_port(source, port, enabled) VALUES(?, ?, ?)').run('Y', newPort, 1);

  const syncer = createClashListenerSync({ db, runtimeFile });
  const result = await syncer.sync();
  assert.equal(result.ok, true);
  assert.equal(result.synced, true);
  assert.deepEqual(result.added, [newPort]);
  await new Promise(resolve => setTimeout(resolve, 150));
  assert.equal(await canConnectTcp(basePort), true);
  assert.equal(await canConnectTcp(newPort), true);

  // Calling sync again when already listening is a no-op
  const again = await syncer.sync();
  assert.equal(again.ok, true);
  assert.equal(again.synced, false);
});
