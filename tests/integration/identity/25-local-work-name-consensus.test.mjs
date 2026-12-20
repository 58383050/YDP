import test from 'node:test';
import assert from 'node:assert/strict';
import { A, B } from '../library/_fixture.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { denyCandidate } from '../../../src/server/identity/binding.js';

async function setup(t, { name = 'beanowl🔞', extra = () => [200, []], single = false, duplicate = false,
  platform = 'Y', tags = () => 'beanowl other' } = {}) {
  const f = await fixture(t, (raw) => {
    const { pathname, searchParams } = new URL(raw, 'http://localhost');
    if (pathname === '/post.json') {
      const id = Number(searchParams.get('tags').slice(3));
      const row = tags(id);
      return [200, { posts: [{ id, tags: row }],
        tags: Object.fromEntries(row.split(' ').map(tag => [tag, 'artist'])) }];
    }
    const post = /^\/posts\/(\d+)\.json$/.exec(pathname);
    if (post) return [200, { id: Number(post[1]), tag_string_artist: tags(Number(post[1])) }];
    const tag = searchParams.get('name') ?? searchParams.get('search[name]');
    if (tag === 'beanowl') return [200, [{ id: 50519, name: tag }]];
    assert.equal(tag, 'other');
    return extra();
  });
  const prefix = platform === 'Y' ? 'yande.re ' : 'D_';
  const ids = await f.seed({ [name]: {
    [prefix + '1080187 beanowl.jpg']: A,
    ...(!single && { [prefix + '1080184 beanowl.jpg']: duplicate ? A : B }),
  } });
  return { f, id: ids[name] };
}

for (const [platform, name] of [['Y', 'beanowl🔞'], ['D', 'beanowl']]) {
  test('25 / 1098 / 539 two independent ' + platform + ' works corroborate ' + name + ' despite an empty secondary tag lookup', async (t) => {
    let failed = true;
    const { f, id } = await setup(t, { platform, name, extra: () => failed ? [404, {}] : [200, []] });
    await f.run();
    const [pending] = f.candidates();
    assert.equal(pending.account_uid, '50519');
    const local = (row, kind) => row.filter((item) => item.kind === kind).map((item) => item.workId).sort();
    assert.deepEqual(local(pending.evidence, 'local_work_candidate'), ['1080184', '1080187']);
    failed = false;
    await f.run();
    assert.equal(f.repo.getArtist(id).status, 'confirmed');
    const [account] = f.repo.listAccounts(id);
    assert.deepEqual([account.platform, account.account_uid, account.binding_origin], [platform, '50519', 'auto']);
    assert.deepEqual(local(account.bindingEvidence, 'local_work_author'), ['1080184', '1080187']);
    assert.deepEqual(local(account.bindingEvidence, 'local_work_candidate'), []);
    assert.equal(f.repo.getCandidate(pending.id).status, 'confirmed');
    assert.deepEqual(f.candidates(), []);
    assert.ok(f.repo.getFetchScope(id));
  });
}

for (const [reason, options] of Object.entries({
  single: { single: true }, duplicate: { duplicate: true }, different: { name: 'bean_owl🔞' },
  malformed: { extra: () => [200, {}] },
  invalid: { extra: () => [200, [{ id: 0, name: 'other' }]] },
  approximate: { extra: () => [200, [{ id: 8, name: 'other2' }]] },
  // 真正首位不同：1080184 首署 other、1080187 首署 beanowl。两条作品各只有一件首署，
  // 不能合并成同一账号的两件独立证据，必须保留人工确认。
  conflict: { tags: (id) => id === 1080184 ? 'other beanowl' : 'beanowl other',
    extra: () => [200, [{ id: 7, name: 'other' }]] },
})) {
  test('25 / 540 preserve manual confirmation for ' + reason, async (t) => {
    const { f, id } = await setup(t, options);
    await f.run();
    assert.deepEqual(f.repo.listAccounts(id), []);
    assert.ok(f.candidates().some((row) => row.account_uid === '50519'));
  });
}

test('25 / 549 a denial survives later corroboration of the same account', async (t) => {
  let failed = true;
  const { f, id } = await setup(t, { extra: () => failed ? [404, {}] : [200, []] });
  await f.run();
  const [pending] = f.candidates();
  denyCandidate(f.repo, pending.id);
  failed = false;
  await f.run();
  assert.equal(f.repo.getCandidate(pending.id).status, 'denied');
  assert.deepEqual(f.repo.listAccounts(id), []);
  assert.deepEqual(f.candidates(), []);
});
