import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const getServer = createSharedServer(before, after);

for (const [platform, accountUid, url] of [
  ['Y', '37633', 'https://yande.re/artist/show/37633'],
  ['D', '237869', 'https://danbooru.donmai.us/artists/237869'],
]) {
  test(`25 ${platform} 自动绑定按画师 ID 跳转，作品回链和候选不充当主页或绑定`, async () => {
    const srv = getServer();
    const db = srv.openDb();
    const artistId = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
    db.prepare(
      "INSERT INTO binding_candidate (artist_id, platform, account_uid, status) VALUES (?, 'P', '123', 'pending')",
    ).run(artistId);
    const id = Number(
      db.prepare(
        "INSERT INTO account (artist_id, platform, account_uid, binding_origin, binding_evidence) VALUES (?, ?, ?, 'auto', ?)",
      ).run(
        artistId,
        platform,
        accountUid,
        JSON.stringify([{ kind: 'catalog_tag', tag: 'sample' }, { kind: 'local_work_author', workId: '321' }]),
      ).lastInsertRowid,
    );

    const res = await srv.request('GET', '/api/artist-panel');
    assert.equal(res.status, 200);
    const { accounts } = res.body.artists.find((row) => row.artistId === artistId);
    assert.deepEqual(accounts.map((a) => a.id), [id]);
    assert.equal(accounts[0].homepageUrl, url);
  });
}
