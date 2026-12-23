import assert from 'node:assert/strict';
import test from 'node:test';
import http from 'node:http';
import net from 'node:net';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { withProbeKernel } from '../../../src/server/platform/clash-probe-kernel.js';
import { scanPixivPool } from '../../../src/server/platform/pixiv-node-probe.js';
import { httpGet } from '../../../src/server/platform/http-get.js';

const installed = process.env.R275_MIHOMO_BINARY ??
  path.join(process.env.ProgramFiles ?? '', 'Clash Verge', 'verge-mihomo.exe');

async function listen(t, server) {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  return server.address().port;
}

test('239 隔离内核复用同一监听口换节点，真实 HTTP 回显随上游变化', {
  skip: !existsSync(installed) && '需要本机 Mihomo',
}, async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'r275-local-provider-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(path.join(directory, 'providers'));
  const proxies = [];
  for (const name of ['first', 'second']) {
    const respond = (req, res) => res.end(req.url.endsWith('/ip') ? (name === 'first' ? '8.8.8.8' : '1.1.1.1') : 'pixiv');
    const endpoint = await listen(t, http.createServer(respond));
    const proxy = http.createServer(respond);
    proxy.on('connect', (_, client, head) => {
      const target = net.connect(endpoint, '127.0.0.1', () => {
        client.write('HTTP/1.1 200 OK\r\n\r\n');
        target.write(head);
        target.pipe(client).pipe(target);
      });
      client.on('error', () => target.destroy());
      target.on('error', () => client.destroy());
    });
    proxies.push({ name, type: 'http', server: '127.0.0.1', port: await listen(t, proxy) });
  }
  await writeFile(path.join(directory, 'providers/test.yaml'), JSON.stringify({ proxies }));
  const text = [
    'proxy-providers:', '  test:', '    type: http', '    path: ./providers/test.yaml',
    '    override:', '      additional-prefix: "local-"',
    'proxy-groups:', '- name: PX-7912', '  type: select', '  use:', '  - test',
  ].join('\n');
  const samples = await withProbeKernel({ directory, text }, (controller, lanes) =>
    scanPixivPool(['local-first', 'local-second'], {
      controller, lanes: lanes.slice(0, 1), probe: httpGet,
      echoUrl: 'http://127.0.0.1:30001/ip', targetUrl: 'http://127.0.0.1:30001/',
    }));
  assert.deepEqual(samples.map(s => s.ip), ['8.8.8.8', '1.1.1.1']);
});

test('239 隔离内核兼容 Clash Verge 按字母排序的 proxy-groups（exclude-filter 在 name 之前）', {
  skip: !existsSync(installed) && '需要本机 Mihomo',
}, async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'r275-local-provider-order-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(path.join(directory, 'providers'));
  const proxies = [];
  for (const name of ['alpha', 'beta']) {
    const respond = (req, res) => res.end(req.url.endsWith('/ip') ? (name === 'alpha' ? '8.8.4.4' : '9.9.9.9') : 'pixiv');
    const endpoint = await listen(t, http.createServer(respond));
    const proxy = http.createServer(respond);
    proxy.on('connect', (_, client, head) => {
      const target = net.connect(endpoint, '127.0.0.1', () => {
        client.write('HTTP/1.1 200 OK\r\n\r\n');
        target.write(head);
        target.pipe(client).pipe(target);
      });
      client.on('error', () => target.destroy());
      target.on('error', () => client.destroy());
    });
    proxies.push({ name, type: 'http', server: '127.0.0.1', port: await listen(t, proxy) });
  }
  await writeFile(path.join(directory, 'providers/test.yaml'), JSON.stringify({ proxies }));
  const text = [
    'proxy-providers:', '  test:', '    type: http', '    path: ./providers/test.yaml',
    '    override:', '      additional-prefix: "local-"',
    'proxy-groups:',
    '- exclude-filter: (?:剩余流量|套餐到期)',
    '  name: PX-7912',
    '  type: select',
    '  use:',
    '  - test',
  ].join('\n');
  const samples = await withProbeKernel({ directory, text }, (controller, lanes) =>
    scanPixivPool(['local-alpha', 'local-beta'], {
      controller, lanes: lanes.slice(0, 1), probe: httpGet,
      echoUrl: 'http://127.0.0.1:30001/ip', targetUrl: 'http://127.0.0.1:30001/',
    }));
  assert.deepEqual(samples.map(s => s.ip), ['8.8.4.4', '9.9.9.9']);
});

test('239 隔离内核按 listeners 绑定的通用组名解析 provider（不限于 PX-*）', {
  skip: !existsSync(installed) && '需要本机 Mihomo',
}, async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'r275-local-provider-generic-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(path.join(directory, 'providers'));
  const proxies = [];
  for (const name of ['node1', 'node2']) {
    const respond = (req, res) => res.end(req.url.endsWith('/ip') ? (name === 'node1' ? '2.2.2.2' : '3.3.3.3') : 'ok');
    const endpoint = await listen(t, http.createServer(respond));
    const proxy = http.createServer(respond);
    proxy.on('connect', (_, client, head) => {
      const target = net.connect(endpoint, '127.0.0.1', () => {
        client.write('HTTP/1.1 200 OK\r\n\r\n');
        target.write(head);
        target.pipe(client).pipe(target);
      });
      client.on('error', () => target.destroy());
      target.on('error', () => client.destroy());
    });
    proxies.push({ name, type: 'http', server: '127.0.0.1', port: await listen(t, proxy) });
  }
  await writeFile(path.join(directory, 'providers/test.yaml'), JSON.stringify({ proxies }));
  const text = [
    'proxy-providers:', '  test:', '    type: http', '    path: ./providers/test.yaml',
    '    override:', '      additional-prefix: "gen-"',
    'listeners:',
    '- name: yande-8389', '  type: mixed', '  port: 18389', '  proxy: YANDE-8389',
    'proxy-groups:',
    '- name: YANDE-8389', '  type: select', '  use:', '  - test',
  ].join('\n');
  const samples = await withProbeKernel({ directory, text }, (controller, lanes) =>
    scanPixivPool(['gen-node1', 'gen-node2'], {
      controller, lanes: lanes.slice(0, 1), probe: httpGet,
      echoUrl: 'http://127.0.0.1:30001/ip', targetUrl: 'http://127.0.0.1:30001/',
    }), { port: 18389 });
  assert.deepEqual(samples.map(s => s.ip), ['2.2.2.2', '3.3.3.3']);
});

