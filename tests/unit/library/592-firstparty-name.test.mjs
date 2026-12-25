import test from 'node:test';
import assert from 'node:assert/strict';
import { downloadPlanOf } from '../../../src/server/download/service.js';
import { parseFileIdentity, parseImageName } from '../../../src/server/library/naming.js';

test('592 preserve dotted handles and sanitize only the local name including reserved names', () => {
  const sourcePid = 'art.bsky.social~3sky!2';
  for (const [artistName, local] of [['CON','_CON'],['a/b:c?. ','a_b_c___'],['A\u0000B','A_B']]) {
    const plan = downloadPlanOf({source:'BLUESKY',sourcePid,artistName,url:'https://cdn.test/x.png'});
    const file = `bluesky art.bsky.social~3sky p1 ${local}.png`;
    assert.equal(plan.targetRelPath,`${local}/${file}`);
    assert.equal(parseImageName(file).artist,local);
    assert.deepEqual(parseFileIdentity(file),{source:'BLUESKY',sourcePid,pageIndex:null});
  }
});
