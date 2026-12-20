import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { A, B, C, makeFolder, libraryFixture } from '../library/_fixture.js';
import { createCreditImport } from '../../../src/server/identity/credit-import.js';
import { createSociety } from '../../../src/server/identity/societies.js';
import { autoAssociate, restoreAccount, writeBinding } from '../../../src/server/identity/binding.js';
import { fixture } from './_startup-source-discovery-fixture.mjs';

test('472 539 confirmed circle tagged as D artist never becomes the local author', async context => {
  const app = await fixture(context, raw => {
    const url = new URL(raw,'http://localhost');
    if (url.pathname.startsWith('/posts/')) return [200,{id:Number(url.pathname.match(/\d+/)[0]),tag_string_artist:'press iris'}];
    if (url.pathname === '/artists.json') {
      const name = url.searchParams.get('search[name]');
      return [200,[{id:name === 'iris' ? 81 : 82,name}]];
    }
    return [404,{}];
  });
  createSociety(app.repo,{name:'press',evidence:[{kind:'site_circle',key:'Y:1'}]});
  const {iris} = await app.seed({iris:{'D_31 iris.jpg':A,'D_32 iris.jpg':B}});
  await app.run(iris);
  assert.deepEqual(app.repo.listAccounts(iris).map(row=>row.account_uid),['81']);
  assert.deepEqual(app.candidates(),[]);
});

for (const mode of [
  'conflicting UID', 'unverified folder', 'no typed credit', 'home UID conflict',
  'guest UID conflict across files', 'unbound UID conflict',
]) {
  test(`538 548 497 no transfer on ${mode}`, async context => {
    const {db,identityRepo:repo,services:library,libraryRoot} = libraryFixture(context);
    const file = 'yande.re 912 guest.jpg';
    const files = { [file]:A };
    if (['home UID conflict', 'guest UID conflict across files', 'unbound UID conflict'].includes(mode)) {
      files['yande.re 913 second.jpg'] = B;
    }
    makeFolder(libraryRoot,'home',files);
    await library.verifyAtStartup();
    const owner = library.repo.findFolderByRelPath('home').artist_id;
    repo.addAccount({artistId:owner,platform:'Y',accountUid:'81',displayName:'home',origin:'auto',
      evidence:mode === 'unverified folder' ? [] : [{kind:'catalog_tag',tag:'home'}]});
    if (mode !== 'unbound UID conflict') {
      repo.addAccount({artistId:owner,platform:'Y',accountUid:'82',displayName:'guest',
        origin:'auto',evidence:[{kind:'catalog_tag',tag:'guest'}]});
    }
    const before = repo.listAccounts(owner);
    const assigned = [];
    const discovered = [];
    const importer = createCreditImport({db,repo,library,
      assignOwner:(...args)=>assigned.push(args),
      discoverArtist:id=>discovered.push(id),publish() {}});
    const read = async ({id}) => {
      const tag = id === '913' && mode === 'home UID conflict' ? 'home' : 'guest';
      return {credits:{tags:[tag],types:{[tag]:mode === 'no typed credit' ? 'general' : 'artist'}},
        candidates:[{platform:'Y',displayName:tag,accountUid:mode === 'conflicting UID' || id === '913' ? '83' : '82',evidence:[]}]};
    };
    const changed = await importer.splitLocal(owner,read);
    context.diagnostic(JSON.stringify({mode,changed,assigned,discovered}));
    assert.equal(changed,false);
    assert.deepEqual(assigned,[]);
    assert.deepEqual(discovered,[]);
    for (const [name, bytes] of Object.entries(files)) assert.deepEqual(fs.readFileSync(path.join(libraryRoot,'home',name)),bytes);
    assert.deepEqual(repo.listAccounts(owner),before);
    assert.equal(repo.listArtists().length,1);
  });
}

test('538 548 497 manual binding is preserved and is not auto-split', async context => {
  const {db,identityRepo:repo,services:library,libraryRoot} = libraryFixture(context);
  const file = 'yande.re 912 guest.jpg';
  makeFolder(libraryRoot,'home',{[file]:A});
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('home').artist_id;
  repo.addAccount({artistId:owner,platform:'Y',accountUid:'81',displayName:'home',origin:'auto',
    evidence:[{kind:'catalog_tag',tag:'home'}]});
  const manualAccount = repo.addAccount({artistId:owner,platform:'Y',accountUid:'82',displayName:'guest',
    origin:'manual',evidence:[{kind:'catalog_tag',tag:'guest'}]});
  const before = repo.listAccounts(owner);
  const assigned = [];
  const discovered = [];
  const importer = createCreditImport({db,repo,library,
    assignOwner:(...args)=>assigned.push(args),
    discoverArtist:id=>discovered.push(id),publish() {}});
  const read = async () => ({credits:{tags:['guest'],types:{guest:'artist'}},
    candidates:[{platform:'Y',displayName:'guest',accountUid:'82',evidence:[]}]});
  const changed = await importer.splitLocal(owner,read);
  context.diagnostic(JSON.stringify({changed,assigned,discovered}));
  assert.equal(changed,false);
  assert.deepEqual(assigned,[]);
  assert.deepEqual(discovered,[]);
  assert.deepEqual(fs.readFileSync(path.join(libraryRoot,'home',file)),A);
  assert.deepEqual(repo.listAccounts(owner),before);
  assert.equal(repo.listArtists().length,1);
  assert.equal(repo.getAccount(manualAccount).artist_id,owner);
  assert.equal(repo.getAccount(manualAccount).binding_origin,'manual');
});

test('549 472 495 circle folder splits a distinct personal credit and updates attribution', async context => {
  const {db,identityRepo:repo,services:library,libraryRoot,attributionRepo,review} = libraryFixture(context);
  const file = 'yande.re 912 guest.jpg';
  makeFolder(libraryRoot,'home',{[file]:A});
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('home').artist_id;
  repo.addAccount({artistId:owner,platform:'Y',accountUid:'81',displayName:'home',origin:'auto',
    evidence:[{kind:'catalog_tag',tag:'home'}]});
  repo.addAccount({artistId:owner,platform:'Y',accountUid:'82',displayName:'guest',origin:'auto',
    evidence:[{kind:'catalog_tag',tag:'guest'}]});
  createSociety(repo,{name:'home',evidence:[{kind:'site_circle'}]});
  attributionRepo.upsertAttribution(1,{yid:'912',mainArtistId:owner});
  const assigned = [];
  const discovered = [];
  const importer = createCreditImport({db,repo,library,
    assignOwner:(...args)=>{assigned.push(args);review.assignSplitOwner(...args);},
    discoverArtist:id=>discovered.push(id),publish() {}});
  const read = async () => ({credits:{tags:['guest'],types:{guest:'artist'}},
    candidates:[{platform:'Y',displayName:'guest',accountUid:'82',evidence:[]}]});
  assert.equal(await importer.splitLocal(owner,read),true);
  const target = library.repo.findFolderByRelPath('guest').artist_id;
  assert.deepEqual(assigned.map(([where,id])=>[where.yid,where.pid,id]),[['912',null,target]]);
  assert.deepEqual(discovered,[target]);
  assert.deepEqual(repo.listAccounts(target).map(row=>[row.account_uid,row.binding_origin]),[['82','auto']]);
  assert.deepEqual(repo.listAccounts(owner).map(row=>row.account_uid),['81']);
  assert.deepEqual(fs.readFileSync(path.join(libraryRoot,'guest',file)),A);
  assert.equal(fs.existsSync(path.join(libraryRoot,'home',file)),false);
  assert.equal(attributionRepo.getAttribution(1).mainArtistId,target);
});

test('549 472 495 typed circle anchor splits personal work and keeps pure circle work', async context => {
  const {db,identityRepo:repo,services:library,libraryRoot,attributionRepo,review} = libraryFixture(context);
  const personal = 'yande.re 912 guest.jpg';
  const circle = 'yande.re 913 second.jpg';
  makeFolder(libraryRoot,'home',{[personal]:A,[circle]:B});
  await library.verifyAtStartup();
  const owner = library.repo.findFolderByRelPath('home').artist_id;
  repo.addAccount({artistId:owner,platform:'Y',accountUid:'81',displayName:'home',origin:'auto',
    evidence:[{kind:'catalog_tag',tag:'home'}]});
  repo.addAccount({artistId:owner,platform:'Y',accountUid:'82',displayName:'guest',origin:'auto',
    evidence:[{kind:'catalog_tag',tag:'guest'}]});
  createSociety(repo,{name:'home',evidence:[{kind:'site_circle'}]});
  attributionRepo.upsertAttribution(1,{yid:'912',mainArtistId:owner});
  attributionRepo.upsertAttribution(2,{yid:'913',mainArtistId:owner});
  const assigned = [];
  const discovered = [];
  const importer = createCreditImport({db,repo,library,
    assignOwner:(...args)=>{assigned.push(args);review.assignSplitOwner(...args);},
    discoverArtist:id=>discovered.push(id),publish() {}});
  const read = async ({id}) => id === '913'
    ? {credits:{tags:['home'],types:{home:'circle'}},candidates:[]}
    : {credits:{tags:['guest'],types:{guest:'artist'}},
      candidates:[{platform:'Y',displayName:'guest',accountUid:'82',evidence:[]}]};
  assert.equal(await importer.splitLocal(owner,read),true);
  const target = library.repo.findFolderByRelPath('guest').artist_id;
  assert.deepEqual(assigned.map(([where,id])=>[where.yid,where.pid,id]),[['912',null,target]]);
  assert.deepEqual(discovered,[target]);
  assert.deepEqual(repo.listAccounts(target).map(row=>[row.account_uid,row.binding_origin]),[['82','auto']]);
  assert.deepEqual(repo.listAccounts(owner).map(row=>row.account_uid),['81']);
  assert.deepEqual(fs.readFileSync(path.join(libraryRoot,'guest',personal)),A);
  assert.equal(fs.existsSync(path.join(libraryRoot,'home',personal)),false);
  assert.deepEqual(fs.readFileSync(path.join(libraryRoot,'home',circle)),B);
  assert.equal(attributionRepo.getAttribution(1).mainArtistId,target);
  assert.equal(attributionRepo.getAttribution(2).mainArtistId,owner);
});

for (const [home, guest, circle, reversed] of [['ink','fern','cloud_press',false], ['moss','reed','blue_book',true]]) {
  test(`549 545 553 497 ${home} splits bound authors and keeps the folder's other sites`, async context => {
    const { db, identityRepo:repo, services:library, libraryRoot, dir, review } = libraryFixture(context);
    const packages = makeFolder(dir, 'packages', {});
    library.pathConfig.setPackageRoot(packages);
    const original = 'yande.re 701 mixed.jpg';
    const extra = 'yande.re 702 mixed.jpg';
    const unknown = 'yande.re 703 mixed.jpg';
    makeFolder(libraryRoot, home, { [original]:A, [unknown]:C });
    makeFolder(libraryRoot, home + '/old', { [extra]:B });
    makeFolder(packages, home + '/old', { 'yande.re 702 mixed.mpkg':C });
    if (reversed) makeFolder(libraryRoot, guest, {});
    await library.verifyAtStartup();
    const owner = library.repo.findFolderByRelPath(home).artist_id;
    const existing = library.repo.findFolderByRelPath(guest)?.artist_id;
    const names = [home,guest,'unproven'];
    for (const name of reversed ? names.toReversed() : names) {
      const account = repo.addAccount({artistId:owner, platform:'Y', accountUid:String(101+names.indexOf(name)),
        origin:'auto', displayName:name, evidence:[{kind:'catalog_tag',tag:name}]});
      repo.setAccountFirstFullDone(account, true);
    }
    for (const platform of ['P','TWITTER','D']) repo.addAccount({ artistId:owner, platform, accountUid:'700', displayName:home });
    createSociety(repo,{name:circle,evidence:[{kind:'site_circle'}]});
    const read = async ({id}) => {
      if (id === '703') return {candidates:[]};
      const tags = id === '701' ? [home,circle,guest] : reversed ? [guest,home,circle] : [circle,guest,home];
      return {candidates:[],credits:{tags,types:Object.fromEntries(tags.map(tag=>[tag,'artist']))}};
    };
    const discovered = [];
    const importer = createCreditImport({db,repo,library,assignOwner:review.assignSplitOwner,
      discoverArtist:id=>discovered.push(id),publish() {}});
    assert.equal(await importer.splitLocal(owner,read),true);
    const target = library.repo.findFolderByRelPath(guest).artist_id;
    if (reversed) assert.equal(target,existing);
    assert.deepEqual(discovered,[target]);
    assert.deepEqual(repo.listAccounts(target).map(row=>[row.account_uid,row.first_full_done]),[['102',0]]);
    assert.ok(repo.getFetchScope(target));
    assert.equal(repo.currentName(owner),home);
    assert.ok(repo.listAccounts(target)[0].bindingEvidence.some(item => item.kind === 'local_work_author' && item.workId === '702'));
    assert.deepEqual(repo.listAccounts(owner).map(row=>row.account_uid).sort(),['101','103','700','700','700']);
    assert.deepEqual(fs.readFileSync(path.join(libraryRoot,guest,'old',extra)),B);
    assert.deepEqual(fs.readFileSync(path.join(packages,guest,'old','yande.re 702 mixed.mpkg')),C);
    assert.deepEqual(fs.readFileSync(path.join(libraryRoot,home,unknown)),C);
    assert.equal(await importer.splitLocal(owner,read),false);
    assert.equal(await importer.splitLocal(target,read),false);
    assert.deepEqual(discovered,[target]);
    assert.equal(await importer.creditOwner({tags:[circle,guest,home],tagSource:'Y',
      tagTypes:{[circle]:'artist',[guest]:'artist',[home]:'artist'}}),target);
  });
}

test('551 537 548 catalog sites reject a second personal UID, first-party sites remain independent', context => {
  const {identityRepo:repo} = libraryFixture(context);
  const artistId = repo.createArtist();
  for (const platform of ['Y','D','G','R34','S','P','TWITTER']) {
    writeBinding(repo,{artistId,platform,accountUid:'10',displayName:'first'});
    const other = {artistId,platform,accountUid:'11',displayName:'second',evidence:[{kind:'cross_link'}]};
    if (['P','TWITTER'].includes(platform)) assert.ok(autoAssociate(repo,other).created);
    else {
      assert.ok(autoAssociate(repo,other).queued);
      assert.throws(()=>writeBinding(repo,other),err=>{
        assert.equal(err.status,409);
        assert.equal(err.message,'一个画师文件夹仅支持绑定一条类danbooru建表结果');
        return true;
      });
    }
  }
});

test('551 537 548 restoring an archived second catalog UID is rejected while the first stays active', context => {
  const {identityRepo:repo} = libraryFixture(context);
  const artistId = repo.createArtist();
  const first = writeBinding(repo,{artistId,platform:'Y',accountUid:'10',displayName:'first'});
  const second = repo.addAccount({artistId,platform:'Y',accountUid:'11',displayName:'second',evidence:[]});
  repo.updateAccount(second,{status:'archived'});
  assert.throws(()=>restoreAccount(repo,second),err=>{
    assert.equal(err.status,409);
    assert.equal(err.message,'一个画师文件夹仅支持绑定一条类danbooru建表结果');
    return true;
  });
  assert.equal(repo.getAccount(first.account.id).status,'active');
  assert.equal(repo.getAccount(second).status,'archived');
});

test('551 537 548 dynamic classified adapter source rejects a second personal UID', context => {
  const {db,identityRepo:repo} = libraryFixture(context);
  db.prepare("INSERT INTO source_adapter (source,target_domain,state) VALUES ('X','https://www.sakugabooru.com','active')").run();
  const artistId = repo.createArtist();
  writeBinding(repo,{artistId,platform:'X',accountUid:'10',displayName:'first'});
  const other = {artistId,platform:'X',accountUid:'11',displayName:'second',evidence:[{kind:'cross_link'}]};
  assert.ok(autoAssociate(repo,other).queued);
  assert.throws(()=>writeBinding(repo,other),err=>{
    assert.equal(err.status,409);
    assert.equal(err.message,'一个画师文件夹仅支持绑定一条类danbooru建表结果');
    return true;
  });
  assert.deepEqual(repo.listAccounts(artistId).map(row=>[row.platform,row.account_uid]),[['X','10']]);
});

test('539 545 594 1098 a split D account imports its own verified Pixiv profile once', async context => {
  let importer;
  const runs = [];
  const app = await fixture(context, raw => {
    const url = new URL(raw,'http://localhost');
    if (url.pathname === '/posts/31.json') return [200,{id:31,tag_string_artist:'guild delta'}];
    if (url.pathname === '/posts/32.json') return [200,{id:32,tag_string_artist:'guild plum delta'}];
    if (url.pathname === '/artists.json') {
      const name = url.searchParams.get('search[name]');
      return [200,[{id:{guild:20,delta:21,plum:22}[name],name,
        urls:name === 'plum' ? ['https://www.pixiv.net/users/991'] : []}]];
    }
    if (url.pathname === '/ajax/user/991') return [200,{error:false,body:{userId:991,name:'plum'}}];
    return [404,{}];
  }, { artistLinks:true, splitLocal:(...args)=>importer.splitLocal(...args),
    wait:async()=>{throw new Error('unexpected retry');} });
  const {delta} = await app.seed({delta:{'D_31 delta.jpg':A,'D_32 delta.jpg':B}});
  createSociety(app.repo,{name:'guild',evidence:[{kind:'site_circle',key:'Y:18'}]});
  for (const [name,uid] of [['plum','22'],['delta','21']]) {
    app.repo.addAccount({artistId:delta,platform:'D',accountUid:uid,displayName:name,origin:'auto',
      evidence:[{kind:'catalog_tag',tag:name}]});
  }
  app.repo.addAccount({artistId:delta,platform:'P',accountUid:'990'});
  app.history.length = 0;
  importer = createCreditImport({db:app.db,repo:app.repo,library:app.services,clientFor:app.clientFor,
    assignOwner() {},publish() {},discoverArtist:id=>runs.push(app.run(id))});
  app.startup.register();
  await app.run(delta);
  await Promise.all(runs);
  await Promise.all(app.wakeups);
  const plum = app.services.repo.findFolderByRelPath('plum').artist_id;
  assert.deepEqual(app.repo.listAccounts(plum).map(row=>row.account_uid),['22','991']);
  assert.deepEqual(app.repo.listAccounts(delta).map(row=>row.account_uid),['21','990']);
  assert.deepEqual(app.services.repo.listFiles(plum).map(row=>row.rel_path),['plum/D_32 plum.jpg']);
  assert.deepEqual(app.history.filter(([site])=>site==='D'),[['D','22']]);
  const tasks = app.crawl.listAllTasks().filter(row=>row.artist_id===plum);
  assert.deepEqual(tasks.map(row=>row.scope),['full_history','full_history'],'两个新账号各启动一次首次全量');
  assert.deepEqual(tasks.flatMap(row=>Object.keys(JSON.parse(row.progress_json).facts)).sort(),['D:22','P:991']);
  assert.deepEqual(app.repo.listAccounts(plum).map(row=>[row.accountUid,row.first_full_done]).sort(),[['22',1],['991',1]]);
  await app.run();
  assert.equal(runs.length,1);
});
