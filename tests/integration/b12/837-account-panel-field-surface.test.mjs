import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { listenFree } from '../_listen.js';
import { createHandler } from '../../../src/server/http.js';
import { createPlatformRoutes } from '../../../src/server/platform/routes.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { openDatabase, migrate } from '../../../src/server/db.js';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

test('837 账号面板字段面只公开昵称与 UID，不展示敏感配置（不依赖浏览器）', async (t) => {
  const dir = fs.mkdtempSync('/tmp/r275-b12-837-');
  const db = openDatabase(`${dir}/test.db`);
  migrate(db);
  const repo = createAccountRepository(db);
  const accountId = repo.upsertAccount({
    platform: 'p',
    accountUid: 'u-837',
    platformUsername: '昵称837',
    now: '2026-11-29T00:00:00.000Z',
  });
  repo.saveCredential(accountId, {
    cipher: 'PHPSESSID=secret-value',
    iv: 'never-displayed',
    now: '2026-11-29T00:00:00.000Z',
  });
  const dbDir = dir;
  t.after(() => {
    db.close();
    fs.rmSync(dbDir, { recursive: true, force: true });
  });
  const server = http.createServer(createHandler({
    routes: createPlatformRoutes({ db, repo, login: { hasVerifiedAccount: () => false }, connection: null }),
    staticRoot: null,
  }));
  const port = await listenFree(server);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  const res = await fetch(`http://127.0.0.1:${port}/api/platform/accounts`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body.map(({ platform, accountUid, platformUsername }) => ({ platform, accountUid, platformUsername })), [
    { platform: 'p', accountUid: 'u-837', platformUsername: '昵称837' },
  ]);
  const serialized = JSON.stringify(body);
  assert.equal(/secret-value|PHPSESSID|never-displayed|cipher|iv|browser|port/i.test(serialized), false);

  const panel = fs.readFileSync(`${ROOT}/src/web/platform/AccountPanel.vue`, 'utf8');
  assert.match(panel, /platformUsername/);
  assert.match(panel, /accountUid/);
  const template = panel.slice(0, panel.indexOf('</template>'));
  // 账号展示允许传递端口号，仍不得读取或渲染凭据。
  const rendered = [...template.matchAll(/\{\{([^}]+)\}\}|:([\w-]+)=|data-testid="([^"]+)"/g)]
    .map((match) => match[0])
    .filter((part) => part !== ':submit-cookie=')
    .join('\n');
  assert.equal(/(cookie|password|token|secret|browser)/i.test(rendered), false);
  assert.match(panel, /PLATFORMS = Object\.freeze\(\[\s*\{ platform: 'P'.*\{ platform: 'D'/s);
  assert.equal(/platform: 'Y'/.test(panel), false);
});
