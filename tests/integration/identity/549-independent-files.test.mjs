import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { libraryFixture, makeFolder, A, B, call, startServer } from '../library/_fixture.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { createMetadata } from '../../../src/server/platform/works/metadata.js';

async function setup(t) {
  const { db, libraryRoot: root, services: library, identityRepo: repo, review, attributionRepo } = libraryFixture(t);
  const keep = 'yande.re 1136180 2sham haori_io hololive.png';
  const move = 'yande.re 1136181 niliuchahui haori_io 2sham.png';
  makeFolder(root, '2sham', { [keep]: A });
  makeFolder(root, '2sham/old', { [move]: B, [move + '.rot']: '90' });
  await library.verifyAtStartup();
  const original = library.repo.findFolderByRelPath('2sham').artist_id;
  for (const [id, tags] of [[1136180, ['2sham','haori_io','hololive']], [1136181,['niliuchahui','haori_io','2sham']]]) {
    db.prepare('INSERT INTO work(id,created_at) VALUES(?,1)').run(id);
    db.prepare("INSERT INTO work_source(work_id,source,source_pid,status) VALUES(?,'Y',?,'available')").run(id, String(id));
    createMetadata(db).applyVisit({ workId:id, source:'Y', tags, tagTypes:{
      haori_io:'artist', '2sham':'artist', hololive:'copyright', niliuchahui:'circle' } });
  }
  attributionRepo.upsertAttribution(800, { yid:'1136181', mainArtistId:original });
  const id = repo.addCandidate({ artistId:original, platform:'Y', accountUid:'35115',
    displayName:'haori_io', evidence:[{kind:'catalog_tag',tag:'haori_io'}] });
  const base = await startServer(t, createIdentityRoutes({ assignOwner: review.assignSplitOwner,  repo, library, db }));
  const deny = flag => call(base, '/api/binding-candidates/' + id + '/deny', {
    method:'POST', body:{createIndependentArtist:flag} });
  return { repo, root, library, db, attributionRepo, original, keep, move, deny, id };
}

test('549 startup splits by first personal tag, enrolls once and moves package', async t => {
  const { createCreditImport } = await import('../../../src/server/identity/credit-import.js');
  const { repo, root, library, db, original, move, keep, id } = await setup(t);
  const dir = packages(root, library);
  const pkg = move.replace('.png', '.mpkg');
  makeFolder(dir, '2sham/old', { [pkg]: B });
  const discovered = [];
  const importer = createCreditImport({ repo, db, library, assignOwner() {},
    discoverArtist: artistId => discovered.push(artistId), publish() {},
    clientFor: () => ({ origin:'https://yande.re', fetchArtist: async name => ({ ok:true,
      artist:{ id:name === 'haori_io' ? 35115 : 35116, name } }) }) });
  await importer.splitLocal(original);
  await importer.splitLocal(original);
  const owner = repo.listAccountsByPlatformUid('Y', '35115')[0].artist_id;
  assert.notEqual(owner, original);
  assert.equal(repo.getCandidate(id).status, 'denied');
  assert.ok(repo.listSelection().includes(owner));
  assert.deepEqual(discovered, [owner]);
  assert.deepEqual(fs.readFileSync(path.join(dir, 'haori_io/old', pkg)), B);
  assert.deepEqual(fs.readFileSync(path.join(root, 'haori_io/old', move)), B);
  assert.deepEqual(fs.readFileSync(path.join(root, '2sham', keep)), A);
});

test('549 checked denial moves only first non-circle credits including old and rotation', async t => {
  const { root, library, repo, attributionRepo, original, keep, move, deny } = await setup(t);
  const before = library.repo.getFile(original, '2sham/old/' + move);
  const { status, body } = await deny(true);
  assert.equal(status, 200);
  assert.equal(repo.listAccounts(body.artistId)[0].account_uid, '35115');
  assert.equal(library.repo.getFolder(body.artistId)?.rel_path, 'haori_io');
  const dest = 'haori_io/old/' + move;
  assert.equal(library.repo.getFile(body.artistId, dest).id, before.id);
  assert.equal(library.repo.getFile(original, '2sham/old/' + move), null);
  assert.equal(attributionRepo.getAttribution(800).mainArtistId, body.artistId);
  assert.deepEqual(fs.readFileSync(path.join(root,dest)), B);
  assert.equal(fs.readFileSync(path.join(root,dest + '.rot'),'utf8'), '90');
  assert.equal(fs.existsSync(path.join(root,'2sham/old',move)), false);
  assert.deepEqual(fs.readFileSync(path.join(root,'2sham',keep)), A);
  assert.ok(library.repo.getFile(original,'2sham/' + keep));
});

function packages(root, library) {
  const dir = path.join(path.dirname(root), 'custom-packages');
  fs.mkdirSync(dir);
  library.pathConfig.setPackageRoot(dir);
  return dir;
}

test('549 split moves only the matching old mpkg into a new artist directory', async t => {
  const { root, library, move, deny } = await setup(t);
  const dir = packages(root, library);
  const pkg = move.replace('.png', '.mpkg');
  makeFolder(dir, '2sham', { [pkg]: A });
  const old = makeFolder(dir, '2sham/old', { [pkg]: B, 'other.mpkg': A });
  assert.equal((await deny(true)).status, 200);
  assert.deepEqual(fs.readFileSync(path.join(dir, 'haori_io/old', pkg)), B);
  assert.deepEqual(fs.readdirSync(old), ['other.mpkg']);
  assert.deepEqual(fs.readFileSync(path.join(dir, '2sham', pkg)), A);
});

test('549 occupied mpkg restores image and rotation without overwriting either package', async t => {
  const { root, library, repo, move, deny, id } = await setup(t);
  const dir = packages(root, library);
  const pkg = move.replace('.png', '.mpkg');
  const src = makeFolder(dir, '2sham/old', { [pkg]: A });
  const dst = makeFolder(dir, 'haori_io/old', { [pkg]: B });
  assert.equal((await deny(true)).status, 409);
  assert.equal(repo.getCandidate(id).status, 'pending');
  assert.deepEqual(fs.readFileSync(path.join(src, pkg)), A);
  assert.deepEqual(fs.readFileSync(path.join(dst, pkg)), B);
  assert.deepEqual(fs.readFileSync(path.join(root, '2sham/old', move)), B);
  assert.equal(fs.readFileSync(path.join(root, '2sham/old', move + '.rot'), 'utf8'), '90');
  assert.equal(fs.existsSync(path.join(root, 'haori_io')), false);
});

test('549 failed reassignment rolls files, mpkg, artist and denial back', async t => {
  const { db, root, library, repo, move, deny, id } = await setup(t);
  const dir = packages(root, library);
  const pkg = move.replace('.png', '.mpkg');
  const old = makeFolder(dir, '2sham/old', { [pkg]: A });
  let moved = false;
  db.function('observe_move', () => {
    moved = fs.existsSync(path.join(dir, 'haori_io/old', pkg)) && !fs.existsSync(path.join(old, pkg));
    return 1;
  });
  db.exec("CREATE TRIGGER fail_move BEFORE UPDATE OF artist_id ON local_file BEGIN SELECT observe_move(); SELECT RAISE(ABORT,'move'); END");
  assert.notEqual((await deny(true)).status, 200);
  assert.equal(moved, true);
  assert.deepEqual(fs.readFileSync(path.join(old, pkg)), A);
  assert.equal(fs.existsSync(path.join(dir, 'haori_io')), false);
  assert.equal(repo.getCandidate(id).status, 'pending');
  assert.equal(repo.listArtists().length, 1);
  assert.equal(fs.existsSync(path.join(root,'haori_io')), false);
  assert.deepEqual(fs.readFileSync(path.join(root,'2sham/old',move)), B);
});

test('549 unchecked denial leaves library untouched', async t => {
  const { root, repo, move, deny } = await setup(t);
  assert.equal((await deny(false)).body.artistId, null);
  assert.equal(repo.listArtists().length, 1);
  assert.deepEqual(fs.readFileSync(path.join(root,'2sham/old',move)), B);
});

test('549 directory collision keeps existing data and candidate pending', async t => {
  const { root, repo, id, deny } = await setup(t);
  makeFolder(root, 'haori_io', { 'existing.png':A });
  assert.equal((await deny(true)).status,409);
  assert.equal(repo.getCandidate(id).status,'pending');
  assert.deepEqual(fs.readFileSync(path.join(root,'haori_io','existing.png')),A);
});

test('549 typed Y metadata matches local P by its source even outside candidate samples', async t => {
  const { db, libraryRoot:root, services:library, identityRepo:repo, review } = libraryFixture(t);
  makeFolder(root,'other',{'122800199 p0 other.png':A});
  await library.verifyAtStartup();
  db.exec(`INSERT INTO work(id,created_at) VALUES(1,1);
    INSERT INTO work_source(work_id,source,source_pid,origin_url)
      VALUES(1,'Y','1196685','https://www.pixiv.net/en/artworks/122800199')`);
  createMetadata(db).applyVisit({workId:1,source:'Y',tags:['again'],tagTypes:{again:'artist'}});
  const id = repo.addCandidate({artistId:library.repo.findFolderByRelPath('other').artist_id,
    platform:'Y',accountUid:'52128',displayName:'again',evidence:[]});
  const base = await startServer(t,createIdentityRoutes({ assignOwner: review.assignSplitOwner, repo,library,db}));
  const result = await call(base,'/api/binding-candidates/' + id + '/deny',
    {method:'POST',body:{createIndependentArtist:true}});
  assert.equal(result.status,200);
  assert.equal(library.repo.listFiles(result.body.artistId).length,1);
});

test('549 unindexed Y credits use post order, preserve both copies and ignore circles', async t => {
  const { db, libraryRoot:root, services:library, identityRepo:repo, review } = libraryFixture(t);
  const name = 'yande.re 621 group artist other.png';
  makeFolder(root, 'one', { [name]:A });
  makeFolder(root, 'two', { [name]:B });
  await library.verifyAtStartup();
  repo.createSociety({name:'group',sourceUrl:'https://example.org',status:'confirmed',evidence:[]});
  const id = repo.addCandidate({ artistId:library.repo.findFolderByRelPath('one').artist_id,
    platform:'Y', accountUid:'123', displayName:'artist', evidence:[] });
  let reads = 0;
  const platformClient = () => ({ async fetchPostTags({id,verifyId}) {
    assert.equal(id,'621');
    assert.equal(verifyId,true);
    reads++;
    return {ok:true, tags:{other:'artist',group:'artist',artist:'artist'},
      orderedTags:['group','artist','other'], work:{}};
  } });
  const base = await startServer(t, createIdentityRoutes({ assignOwner: review.assignSplitOwner,  repo, library, db, platformClient }));
  const result = await call(base, '/api/binding-candidates/' + id + '/deny',
    {method:'POST',body:{createIndependentArtist:true}});
  assert.equal(result.status,200);
  assert.equal(reads,1);
  assert.equal(library.repo.listFiles(result.body.artistId).length,2);
  assert.deepEqual(fs.readFileSync(path.join(root,'artist',name)),A);
  assert.deepEqual(fs.readFileSync(path.join(root,'artist',name.replace('.png','--dup-1.png'))),B);
});

test('549 Y backlink to local P uses exact PID and renames for future scans', async t => {
  const { db, libraryRoot:root, services:library, identityRepo:repo, review } = libraryFixture(t);
  makeFolder(root,'AgAin',{'122800199 p0 AgAin.png':A, '122800198 p0 AgAin.png':B});
  const dir = packages(root, library);
  makeFolder(dir, 'AgAin', { '122800199 p0 AgAin.mpkg': B });
  makeFolder(dir, 'again_(depr4447)', { 'keep.mpkg': A });
  await library.verifyAtStartup();
  const id = repo.addCandidate({artistId:library.repo.findFolderByRelPath('AgAin').artist_id,
    platform:'Y',accountUid:'52128',displayName:'again_(depr4447)',evidence:[{
      kind:'local_work_candidate',source:'P',workId:'122800199',url:'https://yande.re/post/show/1196685'}]});
  const platformClient = () => ({async fetchPostTags() {
    return {ok:true, tags:{'again_(depr4447)':'artist'}, orderedTags:['again_(depr4447)'],
      work:{originUrl:'https://www.pixiv.net/en/artworks/122800199'}};
  }});
  const base = await startServer(t,createIdentityRoutes({ assignOwner: review.assignSplitOwner, repo,library,db,platformClient}));
  const result = await call(base,'/api/binding-candidates/' + id + '/deny',
    {method:'POST',body:{createIndependentArtist:true}});
  assert.equal(result.status,200);
  const scan = await library.rescan();
  assert.deepEqual(scan.scan.unattributed,[]);
  assert.deepEqual(fs.readFileSync(path.join(root,'again_(depr4447)','122800199 p0 again_(depr4447).png')),A);
  assert.deepEqual(fs.readFileSync(path.join(root,'AgAin','122800198 p0 AgAin.png')),B);
  assert.deepEqual(fs.readFileSync(path.join(dir,'again_(depr4447)','122800199 p0 again_(depr4447).mpkg')),B);
  assert.deepEqual(fs.readFileSync(path.join(dir,'again_(depr4447)','keep.mpkg')),A);
});

for (const mode of ['unindexed','scanned','bound','populated']) {
  test('549 checked denial reuses ' + mode + ' directory with package and rotation', async t => {
    const { root, library, move, deny, repo, id, original } = await setup(t);
    const existing = '122800199 p0 haori_io.png';
    makeFolder(root,'haori_io',mode === 'populated' ? { [existing]:A } : {});
    if (mode !== 'unindexed') await library.rescan();
    const target = library.repo.findFolderByRelPath('haori_io')?.artist_id;
    if (mode === 'bound') repo.addAccount({ artistId:target, platform:'Y', accountUid:'35115',
      displayName:'haori_io', origin:'auto', evidence:[] });
    const dir = packages(root,library);
    const pkg = move.replace('.png','.mpkg');
    makeFolder(dir,'2sham/old',{[pkg]:B});
    const { status,body } = await deny(true);
    assert.equal(status,200,JSON.stringify(body));
    if (target) assert.equal(body.artistId,target);
    assert.notEqual(body.artistId,original);
    assert.equal(repo.listArtists().length,2);
    assert.equal(repo.getCandidate(id).status,'denied');
    assert.deepEqual(repo.listAccounts(body.artistId).map(a => a.account_uid),['35115']);
    assert.deepEqual(fs.readFileSync(path.join(dir,'haori_io/old',pkg)),B);
    assert.equal(fs.readFileSync(path.join(root,'haori_io/old',move + '.rot'),'utf8'),'90');
    assert.ok(library.repo.getFile(body.artistId,'haori_io/old/' + move));
    if (mode === 'populated') {
      assert.deepEqual(fs.readFileSync(path.join(root,'haori_io',existing)),A);
      assert.ok(library.repo.getFile(target,'haori_io/' + existing));
    }
  });
}

test('549 checked denial preserves a directory owned by another same-site account', async t => {
  const { root, library, move, deny, repo, id, original } = await setup(t);
  makeFolder(root,'haori_io',{});
  await library.rescan();
  const target = library.repo.findFolderByRelPath('haori_io').artist_id;
  repo.addAccount({ artistId:target, platform:'Y', accountUid:'98765',
    displayName:'haori_io', origin:'manual', evidence:[] });
  assert.equal((await deny(true)).status,409);
  assert.equal(repo.getCandidate(id).status,'pending');
  assert.deepEqual(repo.listAccounts(target).map(account => account.account_uid),['98765']);
  assert.ok(library.repo.getFile(original,'2sham/old/' + move));
  assert.deepEqual(fs.readFileSync(path.join(root,'2sham/old',move)),B);
  assert.deepEqual(fs.readdirSync(path.join(root,'haori_io')),[]);
});

test('549 niliu_chahui denies Y 45022 into existing empty qys3 without matching files', async t => {
  const { db, libraryRoot:root, services:library, identityRepo:repo, review } = libraryFixture(t);
  for (const name of ['niliu_chahui','qys3']) makeFolder(root,name,{});
  await library.verifyAtStartup();
  const artistId = library.repo.findFolderByRelPath('niliu_chahui').artist_id;
  const target = library.repo.findFolderByRelPath('qys3').artist_id;
  const id = repo.addCandidate({artistId, platform:'Y',accountUid:'45022',displayName:'qys3',evidence:[]});
  const base = await startServer(t,createIdentityRoutes({assignOwner:review.assignSplitOwner,repo,library,db}));
  const result = await call(base,'/api/binding-candidates/' + id + '/deny',
    {method:'POST',body:{createIndependentArtist:true}});
  assert.equal(result.status,200);
  assert.equal(result.body.artistId,target);
  assert.equal(repo.listAccounts(target)[0].account_uid,'45022');
  assert.equal(repo.getCandidate(id).status,'denied');
});
