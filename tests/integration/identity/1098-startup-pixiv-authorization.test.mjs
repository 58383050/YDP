import assert from 'node:assert/strict';
import test from 'node:test';
import { createAuthorization } from '../../../src/server/platform/authorization.js';
import { createAccountRepository } from '../../../src/server/platform/accounts/repository.js';
import { createPortPool } from '../../../src/server/platform/port-pool.js';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

function illust(url) {
  const id = url.split('/').at(-1);
  return [200, { error: false, body: { id, userId: '610' } }];
}

const files = { artist: { '61 p0 artist.jpg': A, '62 p0 artist.jpg': B } };

test('1098 server rate limit still pauses all Pixiv works until retry', async t => {
  let waited = false;
  let offset = 0;
  const pool = createPortPool({ now: () => Date.now() + offset });
  pool.setQualification(7911, {
    listener: true, cookieAccountUid: 'fixture', resourceAccess: true, exitHealth: true,
    isolation: true, nodeIsolation: true, cooldownClear: true,
  });
  const f = await fixture(t, url => waited ? illust(url) : [429, {}], {
    pool,
    wait: async ms => {
      assert.equal(f.requests.length, 1);
      assert.equal(f.candidates().length, 0);
      assert.ok(ms >= 59000 && ms <= 60000);
      offset += ms;
      waited = true;
    },
  });
  await f.seed(files);
  await f.run();
  assert.equal(waited, true);
  assert.equal(f.requests.length, 3);
});

for (const initial of [null, { accountUid: 'unqualified' }]) {
  test('1098 startup sees restored Pixiv access within the pass after ' +
    (initial ? 'no eligible port' : 'missing login'), async t => {
    let reads = 0;
    let retries = 0;
    const f = await fixture(t, illust, {
      pixivAuthorization: () => ++reads === 1 ? initial : { accountUid: 'fixture' },
      wait: async () => {
        assert.equal(++retries, 1);
        assert.equal(f.requests.length, 1, 'a later work should reach Pixiv before round backoff');
        const pending = f.repo.listArtistCandidates(artist).filter(row => row.status === 'pending');
        assert.deepEqual(pending.map(row => [row.platform, row.account_uid]), [['P', '610']]);
        assert.ok(pending[0].evidence.some(item => item.kind === 'local_work_candidate'));
        assert.deepEqual(f.candidates(), [], '查证未结束不提前通知');
      },
    });
    const { artist } = await f.seed(files);
    await f.run();
    assert.equal(retries, 1);
    assert.deepEqual(f.candidates(), [], '自动确认后没有遗留通知');
    assert.deepEqual(f.requests.sort(), ['/ajax/illust/61', '/ajax/illust/62']);
    assert.deepEqual(f.repo.listAccounts(artist).map(a => a.accountUid), ['610']);
  });
}

test('1098 active Pixiv login with a qualified port takes precedence without mixing accounts', async t => {
  const pool = createPortPool();
  const f = await fixture(t, illust, {
    pool, pixivAuthorization: () => auth.pixivAuthorization(),
    wait: async () => assert.fail('qualified second login was skipped'),
  });
  const accounts = createAccountRepository(f.db);
  for (const uid of ['101', '102']) {
    accounts.upsertAccount({ platform: 'P', accountUid: uid, platformUsername: uid, now: 1 });
  }
  const login = { cookiesFor: (_, uid) => 'settings-' + uid };
  const auth = createAuthorization({ db: f.db, login, ports: pool });
  assert.equal(auth.pixivAuthorization().accountUid, '101');
  pool.setQualification(7912, {
    listener: true, cookieAccountUid: '102', cookies: 'port-102', resourceAccess: true,
    exitHealth: true, isolation: true, nodeIsolation: true, cooldownClear: true,
  });
  const { artist } = await f.seed(files);
  await f.run();
  assert.deepEqual(f.egress, [['P', 7912], ['P', 7912]]);
  assert.deepEqual(f.repo.listAccounts(artist).map(a => a.accountUid), ['610']);
});
