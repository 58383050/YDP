import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dedupeName, parseImageName, identityOf, replaceArtistName,
} from '../../../src/server/library/naming.js';

test('1030 Y 去重标记与合法 -N 标签词法分离，改名与解析往返一致', () => {
  const normal = 'yande.re 911 scene Old.png';
  const occupied = dedupeName(normal, new Set([normal]));
  assert.equal(occupied, 'yande.re 911 scene Old--dup-1.png');
  assert.deepEqual(parseImageName(normal).tags, ['scene', 'Old']);
  assert.deepEqual(parseImageName(occupied).tags, ['scene', 'Old']);
  assert.deepEqual(identityOf(parseImageName(occupied)), { source: 'Y', sourcePid: '911', pageIndex: null });
  const renamed = replaceArtistName(occupied, { oldNames: ['Old'], standardName: 'New' });
  assert.equal(renamed, 'yande.re 911 scene New.png');
  assert.deepEqual(parseImageName(renamed).tags, ['scene', 'New']);
  assert.deepEqual(
    parseImageName('yande.re 911 scene Old-2.png').tags,
    ['scene', 'Old-2'],
    '合法数字后缀标签不被当去重标记',
  );
});
