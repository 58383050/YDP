import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { openDatabase, migrate } from '../../../src/server/db.js';
import { createIdentityRepository } from '../../../src/server/identity/repository.js';
import { registerArtist, writeBinding } from '../../../src/server/identity/binding.js';
import { renameArtist } from '../../../src/server/identity/names.js';

export function tempDb(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r275-m1-db-'));
  const db = openDatabase(path.join(dir, 'test.db'));
  migrate(db);
  t.after(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });
  return db;
}

export function identityFixture(t) {
  const db = tempDb(t);
  return { db, repo: createIdentityRepository(db) };
}

// 夹具的绑定行一律经唯一绑定写入路径建立。
export function seedBinding(repo, spec) {
  return writeBinding(repo, { displayName: '', origin: 'manual', ...spec });
}

// R14：绑定快照是纯测试助手，从产品域迁入夹具；只读，不参与产品判定。
export function bindingSnapshot(repo) {
  return repo
    .listAllAccounts()
    .map((a) => `${a.id}:${a.artist_id}:${a.platform}:${a.account_uid}:${a.binding_origin}:${a.status}`);
}

export const CONFLICT_EVIDENCE = [
  { kind: 'homepage_link', url: 'https://p.example.test/u-1', foundOn: 'https://y.example.test/artist-a' },
];

// R19 真实样本等价：P[MeioN] → meion | niliu_chahui，同平台同名、不同账号（不同 UID）。
// 样本未提供 UID；uid-a / uid-b 为夹具本地标识，不代表真实值。按判定键不构成冲突。
export function sameNameDifferentUidFixture(t) {
  const fixture = identityFixture(t);
  const { repo } = fixture;
  const meion = registerArtist(repo);
  const niliu = registerArtist(repo);
  renameArtist(repo, meion, 'meion');
  renameArtist(repo, niliu, 'niliu_chahui');
  const first = seedBinding(repo, {
    artistId: meion,
    platform: 'p',
    accountUid: 'uid-a',
    displayName: 'MeioN',
    evidence: CONFLICT_EVIDENCE,
  });
  const second = seedBinding(repo, {
    artistId: niliu,
    platform: 'p',
    accountUid: 'uid-b',
    displayName: 'MeioN',
  });
  return { ...fixture, meion, niliu, firstAccount: first.account.id, secondAccount: second.account.id };
}

// R19 合成样本：**合成，不是用户样本**。同平台 + 同一 UID 挂在两个画师。
// 第二条按裁定四允许的存量形态经仓储直写，不是绑定入口，不代表产品有导入能力。
export function syntheticSameUidFixture(t, { uid = 'u-1' } = {}) {
  const fixture = identityFixture(t);
  const { repo } = fixture;
  const first = registerArtist(repo);
  const second = registerArtist(repo);
  renameArtist(repo, first, '画师甲');
  renameArtist(repo, second, '画师乙');
  const firstBinding = seedBinding(repo, {
    artistId: first,
    platform: 'p',
    accountUid: uid,
    displayName: '同名账号',
    evidence: CONFLICT_EVIDENCE,
  });
  const secondAccount = repo.addAccount({
    artistId: second,
    platform: 'p',
    accountUid: uid,
    displayName: '同名账号',
    origin: 'manual',
  });
  return { ...fixture, first, second, firstAccount: firstBinding.account.id, secondAccount, uid };
}

// B1：两个互不相同的冲突键同时存在，各自挂两名画师；验证两组不互相吞并。
export function syntheticDoubleKeyFixture(t) {
  const fixture = syntheticSameUidFixture(t, { uid: 'k-1' });
  const { repo } = fixture;
  const third = registerArtist(repo);
  const fourth = registerArtist(repo);
  repo.addAccount({ artistId: third, platform: 'p', accountUid: 'k-2', displayName: '双键账号', origin: 'manual' });
  repo.addAccount({ artistId: fourth, platform: 'p', accountUid: 'k-2', displayName: '双键账号', origin: 'manual' });
  return { ...fixture, third, fourth };
}
