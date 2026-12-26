// 否定型规则：经真实运行进程 HTTP 与 SQLite 结构断言核验「不存在」，零 src/server/ 导入与源码扫描。
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSharedServer } from '../../helpers/server-contract.mjs';

const NOTE_FIELD = /note|remark|memo|comment/i;
const GROUP_FIELD = /group|focus|star|watch|favorite|follow/i;
const COVER_FIELD = /cover|representative|featured/i;
const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const getApp = createSharedServer(before, after, { prefix: 'r275-schema-neg-' });

function tables(db) {
  return db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((r) => r.name);
}

function columns(db, table) {
  return db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
}

function scan(pattern, dirs, benign = {}) {
  const hits = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        const file = path.relative(ROOT, full).split(path.sep).join('/');
        const text = (benign[file] ?? []).reduce(
          (rest, token) => rest.replaceAll(token, ''),
          fs.readFileSync(full, 'utf8'),
        );
        if (pattern.test(text)) hits.push(file);
      }
    }
  };
  for (const dir of dirs) walk(path.join(ROOT, dir));
  return hits;
}

test('11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口', async () => {
  const app = getApp();
  const db = app.openDb({ readOnly: true });
  for (const table of ['artist', 'work_attribution']) {
    assert.equal(columns(db, table).filter((c) => NOTE_FIELD.test(c)).length, 0, table);
  }
  assert.equal(tables(db).filter((name) => NOTE_FIELD.test(name)).length, 0);
  db.close();

  for (const p of ['/api/artists/1/note', '/api/artists/1/memo', '/api/artists/1/remark', '/api/artists/1/comment']) {
    assert.equal((await app.request('POST', p, { text: 'x' })).status, 404, p);
    assert.equal((await app.request('PATCH', p, { text: 'x' })).status, 404, p);
  }
});

test('12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在', async () => {
  const app = getApp();
  const db = app.openDb();
  assert.equal(tables(db).filter((name) => GROUP_FIELD.test(name)).length, 0);
  for (const table of ['artist', 'artist_name', 'account']) {
    assert.equal(columns(db, table).filter((c) => GROUP_FIELD.test(c)).length, 0, table);
  }
  const a = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const b = Number(db.prepare("INSERT INTO artist (status) VALUES ('confirmed')").run().lastInsertRowid);
  const na = Number(db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, '画师甲12', 'current', 'manual')").run(a).lastInsertRowid);
  const nb = Number(db.prepare("INSERT INTO artist_name (artist_id, name, kind, source) VALUES (?, '画师乙12', 'current', 'manual')").run(b).lastInsertRowid);
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ manual: na }), a);
  db.prepare('UPDATE artist SET source_names = ? WHERE id = ?').run(JSON.stringify({ manual: nb }), b);
  db.close();

  for (const p of ['/api/groups', '/api/artists/1/star', '/api/artists/1/focus', '/api/artists/1/favorite']) {
    assert.equal((await app.request('POST', p, {})).status, 404, p);
  }

  const all = await app.request('GET', '/api/artist-panel');
  assert.equal(all.status, 200);
  assert.ok(all.body.artists.length >= 2);
  assert.equal((await app.request('POST', `/api/artists/${a}/selection`, { selected: true })).status, 200);
  assert.equal((await app.request('POST', `/api/artists/${b}/selection`, { selected: true })).status, 200);
  const filtered = await app.request('GET', '/api/artist-panel?q=' + encodeURIComponent('画师甲12'));
  assert.equal(filtered.status, 200);
  assert.deepEqual(filtered.body.artists.map((row) => row.artistId), [a]);
});

const M3_CACHE_COVER_FILES = [
  'src/web/dashboard/labels.js',
  'src/web/dashboard/PortCard.vue',
  'src/web/dashboard/RuntimePage.vue',
  'src/web/dashboard/task-state.js',
  'src/web/waterfall/WaterfallCard.vue',
  'src/web/main.js',
  'src/web/shell/cover-events.js',
  'src/web/shell/stream-wiring.js',
  'src/web/waterfall/CardContextMenu.vue',
  'src/web/waterfall/cover-api.js',
  'src/web/waterfall/WaterfallPage.vue',
  'src/web/shell/operation-labels.js',
  'src/web/recovery/RecoveryGate.vue',
];

const BENIGN_COVER_TOKENS = {
  'src/web/dashboard/result-fields.js': ['recovery'],
  'src/web/waterfall/PreviewImage.vue': ['preview-cover', 'coverUrlOf', 'cover-api.js', '"cover"', 'cover()', 'cover && !failed'],
  'src/web/restore/RestoreCard.vue': ['/api/cover/'],
  'src/web/shell/similarity-notifications.js': ['recoverCompleted'],
};

test('56无画师固定代表作品/指定封面，列表与身份管理仍在，不复用分类/重点/收藏', async () => {
  const app = getApp();
  const db = app.openDb({ readOnly: true });
  for (const table of ['artist', 'artist_name', 'account']) {
    assert.equal(columns(db, table).filter((c) => COVER_FIELD.test(c)).length, 0, table);
  }
  const allSchemaSql = db.prepare("SELECT name, sql FROM sqlite_master WHERE sql IS NOT NULL").all()
    .filter((row) => !row.name.includes('failure_'))
    .map((row) => row.sql.replaceAll("'recovery'", ''))
    .join('\n');
  assert.equal(/representative|代表作品|指定封面/i.test(allSchemaSql), false);
  assert.equal(/category|featured|favorite|分类|重点标记|单图收藏/i.test(
    db.prepare("SELECT name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name != 'log_entry'").all().map((r) => r.sql).join('\n'),
  ), false);
  db.close();

  assert.deepEqual(
    scan(/cover|representative|代表作品|指定封面/i, ['src/web'], BENIGN_COVER_TOKENS)
      .filter((f) => !M3_CACHE_COVER_FILES.includes(f)),
    [],
  );
  const panel = await app.request('GET', '/api/artist-panel');
  assert.equal(panel.status, 200);
  assert.ok(Array.isArray(panel.body.artists));
  assert.equal((await app.request('POST', '/api/artists/1/representative', {})).status, 404);

  const LOG_CATEGORY_FILES = ['src/web/dashboard/LogsModal.vue'];
  assert.deepEqual(
    scan(/category|featured|favorite|分类|重点标记|单图收藏/i, ['src/web'], {
      'src/web/artist-panel/SearchCandidates.vue': ['同一画师每个分类站只能绑定一个账号'],
      'src/web/shell/settings-extension/SourcePrioritySection.vue': ['分类站优先'],
      'src/web/waterfall/PreviewToolbar.vue': ['分类标签'],
    }).filter((f) => !LOG_CATEGORY_FILES.includes(f)),
    [],
  );
});

test('67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在', () => {
  const app = getApp();
  const db = app.openDb({ readOnly: true });
  assert.equal(columns(db, 'artist').filter((c) => NOTE_FIELD.test(c)).length, 0);
  assert.ok(columns(db, 'artist_name').includes('name'));
  assert.ok(columns(db, 'artist_name').includes('kind'));
  assert.ok(columns(db, 'account').includes('account_uid'));
  assert.ok(columns(db, 'identity_event').includes('detail'));
  db.close();
});

test('候选三列 NOT NULL：三键分别插 NULL 均抛错；artist.status 拒收 pending_archive', () => {
  const app = getApp();
  const db = app.openDb();
  for (const col of ['artist_id', 'platform', 'account_uid']) {
    const values = { artist_id: 1, platform: 'p', account_uid: 'u1' };
    values[col] = null;
    assert.throws(() =>
      db.prepare('INSERT INTO binding_candidate (artist_id, platform, account_uid) VALUES (?, ?, ?)')
        .run(values.artist_id, values.platform, values.account_uid),
    );
  }
  assert.throws(() => db.prepare('INSERT INTO artist (status) VALUES (?)').run('pending_archive'));
  db.close();
});

test('R2C-03 四个存在性错误码经 HTTP 契约准确返回', async () => {
  const app = getApp();
  const badAccount = await app.request('PATCH', '/api/accounts/999999', { displayName: 'x' });
  assert.equal(badAccount.status, 404);
  assert.equal(badAccount.body.error, 'account_not_found');
  const badArtist = await app.request('POST', '/api/accounts', { artistId: 999999, platform: 'p', accountUid: 'x' });
  assert.equal(badArtist.status, 404);
  assert.equal(badArtist.body.error, 'artist_not_found');
  const badCandidate = await app.request('POST', '/api/binding-candidates/999999/confirm');
  assert.equal(badCandidate.status, 404);
  assert.equal(badCandidate.body.error, 'candidate_not_found');
  const badName = await app.request('POST', '/api/artists/1/names/999999/falsify');
  assert.equal(badName.status, 404);
  assert.ok(['artist_not_found', 'name_not_found'].includes(badName.body.error));
});

const DEAD_FIELD = /\b(filterMode|searchDraft|overlay)\b|\.scroll\b|\bscroll\s*:/;
test('R2C-04 src/web 公开面与死字段收窄', () => {
  assert.deepEqual(scan(/export\s+const\s+uiState/, ['src/web']), []);
  assert.deepEqual(scan(DEAD_FIELD, ['src/web']), []);
  assert.deepEqual(scan(/\buiState\b/, ['src/web']), ['src/web/shell/store.js']);
  assert.deepEqual(
    scan(/\b(uiState|filterMode|searchDraft|overlay)\b|\.scroll\b|\bscroll\s*:/, ['tests']),
    [
      'tests/e2e/account-buttons-interaction.spec.js',
      'tests/e2e/waterfall/preview.spec.js',
      'tests/integration/identity/schema-negative.test.js',
    ],
  );
});
