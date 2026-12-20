import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { migrate, openDatabase } from '../../../src/server/db.js';
import { createCoverCache } from '../../../src/server/cover/cache.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';

export async function seedReading(dataDir, large = false) {
  const db = openDatabase(path.join(dataDir, 'r275.db'));
  fs.mkdirSync(path.join(dataDir, 'library'), { recursive: true });
  migrate(db);
  createIdentityRepository(db);
  db.exec(`INSERT INTO artist(id,source_names,status) VALUES(1,'{}','confirmed');
    INSERT INTO artist_name(artist_id,name,kind,source,is_falsified) VALUES(1,'Reader','current','Y',0);
    INSERT INTO account(artist_id,platform,account_uid,display_name,status,binding_origin,binding_evidence)
      VALUES(1,'Y','fixture-reader','Reader','active','auto','[{"kind":"catalog_tag","tag":"Reader"}]');
    INSERT INTO artist_selection(artist_id) VALUES(1);
    INSERT INTO crawl_round(id,batch_id,kind,status,started_at,ended_at) VALUES(1,'fixture','incremental','closed',1,2);
    WITH RECURSIVE ids(id) AS (VALUES(1) UNION ALL SELECT id+1 FROM ids WHERE id<160)
      INSERT INTO work(id,created_at) SELECT id,id FROM ids;
    INSERT INTO work_source(work_id,source,source_pid,status,origin_url,posted_at)
      SELECT id,'Y',id,'available','https://example.invalid/'||id,id FROM work;
    INSERT INTO work_version(work_id,source,source_pid,resolution,created_at) SELECT id,'Y',id,'320x480',id FROM work;
    INSERT INTO crawl_work(round_id,source,work_id,artist_id,release_state,created_at,settlement)
      SELECT 1,'Y',id,1,'released',id,'settled' FROM work;
    INSERT INTO work_meta(work_id,tags_json,meta_source,updated_at)
      SELECT id,'{"tags":["Reader"],"types":{"Reader":"artist"}}','Y',id FROM work;`);
  if (large) {
    db.exec(`PRAGMA wal_autocheckpoint=0;
      WITH RECURSIVE ids(id) AS (VALUES(1) UNION ALL SELECT id+1 FROM ids WHERE id<6760000)
      INSERT INTO similarity_pair(artist_id,work_id,peer_work_id,pair_result,pair_state,pair_origin,created_at)
      SELECT 1,id,id+1,'no_match','completed','new',1 FROM ids;
      WITH RECURSIVE ids(id) AS (VALUES(1) UNION ALL SELECT id+1 FROM ids WHERE id<100000)
      INSERT INTO port_observation(port,ts,kind,outcome,detail_json)
      SELECT 7900+id%10,id,'request','ok','{"collectionId":"fixture"}' FROM ids;`);
    console.log(db.prepare('SELECT COUNT(*) AS pairs FROM similarity_pair').get());
  }
  db.close();
  const bytes = await sharp({ create: { width: 320, height: 480, channels: 3, background: 'teal' } }).webp().toBuffer();
  const cache = createCoverCache({ dataDir });
  for (let workId = 1; workId <= (large ? 45000 : 160); workId++) {
    for (const variant of ['sample', 'thumb']) cache.write({ workId, artistId: 1, bytes, variant });
  }
  if (large) console.log(dataDir, fs.readdirSync(path.join(dataDir, 'cover')).length);
}

export function holdLargeWal(dataDir) {
  const file = path.join(dataDir, 'r275.db');
  const db = openDatabase(file);
  db.exec(`PRAGMA wal_autocheckpoint=0;
    CREATE TABLE fixture_padding(id INTEGER PRIMARY KEY, data BLOB);
    WITH RECURSIVE ids(id) AS (VALUES(1) UNION ALL SELECT id+1 FROM ids WHERE id<212)
    INSERT INTO fixture_padding SELECT id,zeroblob(8388608) FROM ids;
    PRAGMA wal_checkpoint(TRUNCATE);
    UPDATE fixture_padding SET data=zeroblob(8388609);
    UPDATE fixture_padding SET data=zeroblob(8388610) WHERE id<=132;`);
  console.log('db/wal', fs.statSync(file).size, fs.statSync(file + '-wal').size);
  return db;
}
