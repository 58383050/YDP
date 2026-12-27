import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveStandardName } from '../../../src/server/identity/names.js';
import { downloadPlanOf } from '../../../src/server/download/service.js';

test('562 YWiki and Y outrank any inserted source, 1030 sorts the authority once', () => {
  const names = { k: 'Other', y: 'Y artist', ywiki: 'Wiki' };
  assert.equal(resolveStandardName(names, ['K', 'Y']).name, 'Wiki');
  delete names.ywiki;
  const artistName = resolveStandardName(names, ['K', 'Y']).name;
  assert.equal(artistName, 'Y artist');
  const plan = downloadPlanOf({ source: 'Y', artistName, sourcePid: '7',
    url: 'https://files.yande.re/image/7.png', tags: ['cat', artistName] });
  assert.equal(plan.targetRelPath, 'Y artist/yande.re 7 Y_artist cat.png');
});

test('562 historical current name cannot hide verified Y in new downloads', async () => {
  const { archiveArtistName } = await import('../../../src/server/identity/names.js');
  const repo = { currentName: () => 'old', currentSourceNames: () => ({ y: 'Y-author', d: 'other' }) };
  assert.equal(archiveArtistName(repo, 1), 'Y-author');
});

test('1030 long tag lists cannot crowd out the artist or the image suffix', () => {
  const plan = downloadPlanOf({ source: 'Y', artistName: '猫', sourcePid: '77',
    url: 'https://files.yande.re/image/77.png', tags: Array.from({ length: 90 }, (_, index) => 'tag_' + index) });
  const file = plan.targetRelPath.split('/').at(-1);
  assert.ok(Buffer.byteLength(file) <= 240);
  assert.match(file, /^yande\.re 77 tag_0(?: tag_\d+)+ 猫\.png$/);
  const tags = file.slice('yande.re 77 '.length, -4).split(' ');
  assert.deepEqual(tags, [...tags].sort());
});
