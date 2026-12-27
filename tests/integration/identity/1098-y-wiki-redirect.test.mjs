import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';

test('1098 accept only the exact same-origin Y artist wiki redirect', async t => {
  let location;
  let recordId = 41950;
  const respond = raw => {
    if (raw.startsWith('/artist.json')) return [200, [{ id:recordId, name:'sarena' }]];
    if (raw.startsWith('/artist/show/')) return [302, '', { location }];
    return [200, '<a href="https://www.pixiv.net/users/9368614">P</a>', { 'content-type':'text/html' }];
  };
  const f = await fixture(t, respond, { artistLinks:true });
  const other = await fixture(t, respond);
  const fetch = () => f.clientFor('Y').fetchArtistLinks({ id:'41950', name:'sarena' });
  for (location of ['/wiki/show?title=other', '/login?title=sarena',
    other.origin + '/wiki/show?title=sarena', '/wiki/show?title=sarena&title=other']) {
    const result = await fetch();
    assert.equal(result.wikiOutcome, 'wrong_endpoint');
    assert.deepEqual(result.wikiUrls, []);
  }
  location = '/wiki/show?title=sarena';
  const result = await fetch();
  assert.equal(result.wikiOutcome, 'ok');
  assert.deepEqual(result.wikiUrls, ['https://www.pixiv.net/users/9368614']);
  recordId = 41951;
  const reassigned = await fetch();
  assert.equal(reassigned.wikiOutcome, 'wrong_endpoint');
  assert.deepEqual(reassigned.wikiUrls, []);
});
