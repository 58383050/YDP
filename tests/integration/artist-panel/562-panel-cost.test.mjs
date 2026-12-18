import test from 'node:test';
import assert from 'node:assert/strict';
import { createWaterfallEnv } from '../waterfall/_waterfall-fixture.js';
import { createAccountHealthRepository } from '../../../src/server/account-health/repository.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';
import { createSociety, createSocietyServices } from '../../../src/server/identity/societies.js';
import { createArtistCrawlRead } from '../../../src/server/crawl/artist-panel-read.js';

test('562 panel SQL count stays constant across artists, aliases, accounts and search hits', t => {
  const { db, identityRepo: repo } = createWaterfallEnv(t);
  const health = createAccountHealthRepository(db);
  db.exec("INSERT INTO source_adapter(source, state) VALUES ('Q', 'active')");
  const societies = createSocietyServices(repo);
  const originOf = platform => db.prepare('SELECT target_domain FROM source_adapter WHERE source=?').get(platform).target_domain;
  const prepare = db.prepare.bind(db);
  let calls = 0;
  db.prepare = sql => {
    const statement = prepare(sql);
    for (const method of ['all', 'get']) {
      const execute = statement[method].bind(statement);
      statement[method] = (...args) => { calls++; return execute(...args); };
    }
    return statement;
  };
  const add = () => {
    const artistId = repo.createArtist({ selected: true });
    repo.setSourceName(artistId, 'Y', 'artist' + artistId);
    createSociety(repo, { name: 'artist' + artistId, evidence: [{ kind: 'homepage_link', url: 'https://example.test/org' }] });
    repo.addAccount({ artistId, platform: 'Q', accountUid: String(artistId) });
    repo.addAccount({ artistId, platform: 'Y', accountUid: String(artistId) });
  };
  function read(q) {
    calls = 0;
    const panel = listArtistPanel(repo, { health, q, societies, originOf, crawlOf: createArtistCrawlRead(db) });
    const { artists } = panel;
    assert.equal(panel.societies.length, artists.length);
    assert.ok(artists.every(a => a.selected && a.name === 'artist' + a.artistId &&
      a.accounts[0].health.state === 'active' && a.lastSuccessAt === null));
    return [artists.length, calls];
  }
  add();
  const counts = ['', 'artist'].map(q => read(q)[1]);
  for (let i = 0; i < 20; i++) add();
  assert.deepEqual(['', 'artist'].map(read), counts.map(count => [21, count]));
});
