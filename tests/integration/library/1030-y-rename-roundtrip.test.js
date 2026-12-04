import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const load = name => import(pathToFileURL(resolve(name)));
const { libraryFixture, makeFolder } = await load('tests/integration/library/_fixture.js');
const { parseFileIdentity, parseImageName } = await load('src/server/library/naming.js');
const { downloadFileName } = await load('src/server/download/naming.js');

test('rename followed by rescan must retain Y identity for deduplicated no-tag files and preserve genuine numeric-suffix tags', async t => {
  const { services, libraryRoot } = libraryFixture(t);
  const downloadName = downloadFileName({ source:'y', sourcePid:'911', artistName:'Old', tags:['Old','stage-2'], ext:'png' });
  makeFolder(libraryRoot, 'Old', {'yande.re 910.png':Buffer.from('base'), 'yande.re 910--dup-1.png':Buffer.from('second'), [downloadName]:Buffer.from('tagged')});
  const before = await services.scanner.scan();
  assert.equal(before.updated.length, 3);
  const artistId = services.repo.listFolders()[0].artist_id;
  const rename = services.renamer.renameArtistFolder({artistId,standardName:'New',oldNames:['Old']});
  assert.equal(rename.ok,true);
  const names = readdirSync(resolve(libraryRoot,'New'));
  const rescan=await services.scanner.scan();
  const parsed=names.map(n=>({n,identity:parseFileIdentity(n),tags:parseImageName(n)?.tags}));
  console.log('R13_Y_RENAME '+JSON.stringify({downloadName,before:before.updated,parsed,updated:rescan.updated,unattributed:rescan.unattributed}));
  assert.deepEqual(rescan.unattributed,[]);
  assert.equal(parsed.find(x=>x.identity?.sourcePid==='911').tags.includes('stage-2'),true);
});
