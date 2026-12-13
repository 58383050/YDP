import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from './_startup-source-discovery-fixture.mjs';
import { A } from '../library/_fixture.js';

test('1098 AgAin reaches eighth PID with /en/ without expanding Pixiv or IQDB sampling', async t => {
  const indexed = { direct: [], ready: Promise.resolve(true) };
  const ids = [133614452,111602800,117403641,119199821,120319408,120757783,121685212,122800199,124198053];
  const tag = 'again_(depr4447)';
  const uploads = [];
  const f = await fixture(t, raw => {
    if (raw.startsWith('/ajax/')) return [200, { error:false, body:{ id:Number(raw.split('/').at(-1)), userId:610 } }];
    if (raw.startsWith('/artist.json')) return [200, [{ id: 52128, name: tag }]];
    const query = new URL(raw, f.origin).searchParams.get('tags');
    const n = Number(query.match(/\d+/)[0]);
    const pid = query.startsWith('source:') ? n : n === 1240297 ? ids[0] : ids[7];
    if (![ids[0], ids[7]].includes(pid)) return [200, []];
    return [200, { posts: [{ id: pid === ids[0] ? 1240297 : 1196685, tags: tag,
      source: 'https://www.pixiv.net/en/artworks/' + pid }], tags: { [tag]: 'artist' } }];
  }, { indexed, crossSource: true, searchYandeImages: async w => { uploads.push(w.id); return []; } });
  const { AgAin } = await f.seed({ AgAin: { '133614452 p0 AgAin.png': A } });
  ids.slice(1).forEach((pid, i) => f.services.repo.upsertFile({ artistId: AgAin,
    relPath: 'AgAin/old/' + pid + ' p0 AgAin.png', contentKey: i === 6 ? 'unique' : String(i) }));
  const candidate = f.repo.addCandidate({ artistId: AgAin, platform: 'Y', accountUid: '52128',
    displayName: tag, evidence: [{kind:'local_work_candidate', source:'P', workId:String(ids[0]),
      url:f.origin + '/post/show/1240297'}] });
  await f.run();
  assert.equal(f.repo.getCandidate(candidate).status, 'confirmed');
  assert.deepEqual(f.repo.listAccounts(AgAin).find(a => a.platform === 'Y').bindingEvidence.filter(e => e.kind === 'local_work_author')
    .map(e => e.workId), [String(ids[0]), String(ids[7])]);
  assert.deepEqual(uploads, ids.slice(1,3).map(String));
  assert.equal(f.requests.some(raw => raw.includes(String(ids[8]))), false);
});
