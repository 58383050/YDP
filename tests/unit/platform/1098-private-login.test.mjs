import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { openSystemBrowser } from '../../../src/server/platform/accounts/system-browser.js';

const url = 'https://example.test/login?return=%2Fhome&lang=zh';

function launcher(available) {
  const calls = [];
  function spawn(file, args, options) {
    calls.push({ file, args, options });
    const child = new EventEmitter();
    child.unref = () => {};
    queueMicrotask(() => {
      if (available.test(file)) child.emit('spawn');
      else child.emit('error', Object.assign(new Error('missing'), { code: 'ENOENT' }));
    });
    return child;
  }
  return { spawn, calls };
}

for (const [platform, binary, flag] of [
  ['win32', /chrome\.exe$/i, '--incognito'],
  ['win32', /msedge\.exe$/i, '--inprivate'],
  ['darwin', /Google Chrome$/, '--incognito'],
  ['linux', /^chromium$/, '--incognito'],
]) {
  test(`1098 ${platform} ${binary} 登录 URL 作为无痕窗口的独立参数`, async () => {
    const { calls, spawn } = launcher(binary);
    await openSystemBrowser(url, { platform, spawn, env: { ProgramFiles: 'C:\\Program Files' } });
    assert.match(calls.at(-1).file, binary);
    for (const call of calls) {
      assert.equal(call.options.shell, false);
      assert.deepEqual(call.args, [/msedge|microsoft.edge/i.test(call.file) ? '--inprivate' : '--incognito', url]);
    }
    assert.equal(calls.at(-1).args[0], flag);
  });
}

test('1098 无可用浏览器时报告失败，不打开普通窗口，非法协议不启动进程', async () => {
  const { calls, spawn } = launcher(/never-match/);
  await assert.rejects(openSystemBrowser('file:///login', { spawn }), /invalid_login_url/);
  assert.equal(calls.length, 0);
  await assert.rejects(openSystemBrowser(url, { platform: 'linux', spawn }), /missing/);
  assert.ok(calls.length > 0);
  assert.ok(calls.every(({ args }) => ['--incognito', '--inprivate'].includes(args[0])));
});
