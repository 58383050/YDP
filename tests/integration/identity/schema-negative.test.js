// 否定型规则：只做结构/枚举断言，核验「不存在」；不新增正向实现。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { identityFixture } from './_fixture.js';
import { createIdentityRoutes } from '../../../src/server/identity/routes.js';
import { listArtistPanel } from '../../../src/server/artist-panel/query.js';

const NOTE_FIELD = /note|remark|memo|comment/i;
const GROUP_FIELD = /group|focus|star|watch|favorite|follow/i;
const COVER_FIELD = /cover|representative|featured/i;
const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

function tables(db) {
  return db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all()
    .map((r) => r.name);
}

function columns(db, table) {
  return db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
}

// 静态枚举：对给定目录逐文件读文本，返回命中该模式的文件清单（正斜杠相对路径）。
// benign：按文件剔除已核明的同形词后再匹配，该文件其余内容仍受扫描。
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

test('11 画师与作品实体均无独立私人备注可写字段，无旁路写入与入口', (t) => {
  const { db, repo } = identityFixture(t);
  for (const table of ['artist', 'work_attribution']) {
    assert.equal(columns(db, table).filter((c) => NOTE_FIELD.test(c)).length, 0, table);
  }
  // 写库调用点枚举：身份域仓库没有任何备注类写入口
  assert.equal(Object.keys(repo).filter((k) => NOTE_FIELD.test(k)).length, 0);
  // 入口枚举：没有任何备注类端点或设置项
  const paths = createIdentityRoutes({ repo }).map((r) => r.path);
  assert.equal(paths.filter((p) => NOTE_FIELD.test(p)).length, 0);
  assert.equal(tables(db).filter((name) => NOTE_FIELD.test(name)).length, 0);
});

test('12 无分组表与重点关注标记，且列表、单选、多选、筛选四项能力存在', (t) => {
  const { db, repo } = identityFixture(t);
  assert.equal(tables(db).filter((name) => GROUP_FIELD.test(name)).length, 0);
  for (const table of ['artist', 'artist_name', 'account']) {
    assert.equal(columns(db, table).filter((c) => GROUP_FIELD.test(c)).length, 0, table);
  }
  assert.equal(createIdentityRoutes({ repo }).filter((r) => GROUP_FIELD.test(r.path)).length, 0);

  const a = repo.createArtist();
  const b = repo.createArtist();
  repo.setCurrentName(a, '画师甲', 'manual');
  repo.setCurrentName(b, '画师乙', 'manual');
  assert.equal(listArtistPanel(repo).artists.length, 2);
  repo.setSelection(a, true);
  assert.deepEqual(repo.listSelection(), [a]);
  repo.setSelection(b, true);
  assert.deepEqual(repo.listSelection(), [a, b]);
  const filtered = listArtistPanel(repo, { q: '画师甲' });
  assert.equal(filtered.counts.total, 2);
  assert.deepEqual(filtered.artists.map((row) => row.artistId), [a]);
});

// B04 M3 登记：seq 263(C07=B)「封面缓存健康可查」与 seq 230/234 恢复（recovered）语义落 S04
// web/dashboard——词面 'cover' 命中为缓存域（cache cover）与恢复态（re-covered），与画师
// 固定代表作品/指定封面无关；以下文件豁免本条词面扫描（同下方 LOG_CATEGORY_FILES 先例）。
const M3_CACHE_COVER_FILES = [
  'src/web/dashboard/labels.js',
  'src/web/dashboard/PortCard.vue',
  'src/web/dashboard/RuntimePage.vue',
  // B04 M4 登记（§7 M4 行 / §6.1）：S04 抓取任务内页纯状态机 task-state.js 的 'cover' 命中
  // 全部来自 'recovery'（失败恢复时间线，seq 299—312 恢复态），即上方注释已列明的
  // 「恢复态（re-covered）」同义命中，与画师固定代表作品/指定封面无关，按同一枚举登记豁免。
  'src/web/dashboard/task-state.js',
  // B05 M2 登记（§6.1 WaterfallCard.vue）：'cover' 命中全部来自卡片封面占位构件
  // （data-testid/class card-cover，瀑布流卡片本体封面位），与画师固定代表作品/指定封面
  // 无关，按同一枚举登记豁免。
  'src/web/waterfall/WaterfallCard.vue',
  // B06 M3 登记（seq 740-750 封面缓存、事件与按画师清理）：命中全部来自封面缓存/事件/清理 API，
  // 与画师固定代表作品/指定封面无关，按同一枚举登记豁免。
  'src/web/main.js',
  'src/web/shell/cover-events.js',
  'src/web/shell/stream-wiring.js',
  'src/web/waterfall/CardContextMenu.vue',
  'src/web/waterfall/cover-api.js',
  'src/web/waterfall/WaterfallPage.vue',
  // B12 M6 登记（seq 920 操作提示条文案）：'cover' 命中全部来自封面缓存清理提示键
  // （coverPurged/coverPurgeFailed），与画师固定代表作品/指定封面无关，按同一枚举登记豁免。
  'src/web/shell/operation-labels.js',
  // B07 M1 登记（seq 773 损坏恢复门）：文件名与组件名含 recovery（匹配 /cover/i），与画师代表作品无关。
  'src/web/recovery/RecoveryGate.vue',
];

// seq 503 补回卡片读作品缓存缩略图的端点；seq 105/810 相似完成轮的断线补读（re-covered）。
const BENIGN_COVER_TOKENS = {
  'src/server/db/migrations/046_failure_chain_index.sql': ["'recovery'"],
  'src/server/db/migrations/060_failure_event_id_index.sql': ["'recovery'"],
  'src/web/dashboard/result-fields.js': ['recovery'],
  'src/web/waterfall/PreviewImage.vue': ['preview-cover', 'coverUrlOf', 'cover-api.js', '"cover"', 'cover()', 'cover && !failed'],
  'src/web/restore/RestoreCard.vue': ['/api/cover/'],
  'src/web/shell/similarity-notifications.js': ['recoverCompleted'],
};

test('56无画师固定代表作品/指定封面，列表与身份管理仍在，不复用分类/重点/收藏', (t) => {
  const { db, repo } = identityFixture(t);

  // 子项 (1)：schema/web 静态枚举 0 命中——无固定代表作品列与指定封面控件。
  for (const table of ['artist', 'artist_name', 'account']) {
    assert.equal(columns(db, table).filter((c) => COVER_FIELD.test(c)).length, 0, table);
  }
  assert.deepEqual(
    scan(
      /cover|representative|代表作品|指定封面/i,
      ['src/server/db/migrations', 'src/web'],
      BENIGN_COVER_TOKENS,
    ).filter((f) => !M3_CACHE_COVER_FILES.includes(f)),
    [],
  );

  // 子项 (2)：画师列表读模型仍在（领域读模型，不钉任何端点身份）；PATCH/GET 能力清单在 routes.test.js。
  const panel = listArtistPanel(repo);
  assert.ok(Array.isArray(panel.artists));
  assert.equal(panel.counts.total, 0);

  // 子项 (3)：不复用分类/重点标记/单图收藏——schema/身份域/web 静态枚举 0 命中。
  // 日志域登记（B04 M2）：seq 825/827 规定 log_entry.category 列与 GET /logs?q=&category=，
  // 该域「category」指日志分类而非画师分类，以下文件豁免本条词面扫描。
  const LOG_CATEGORY_FILES = [
    'src/server/db/migrations/011_logs.sql',
    'src/web/dashboard/LogsModal.vue',
  ];
  assert.deepEqual(
    scan(/category|featured|favorite|分类|重点标记|单图收藏/i, [
      'src/server/db/migrations',
      'src/server/identity',
      'src/web',
    ], {
      'src/web/artist-panel/SearchCandidates.vue': ['同一画师每个分类站只能绑定一个账号'],
      'src/web/shell/settings-extension/SourcePrioritySection.vue': ['分类站优先'],
      'src/web/waterfall/PreviewToolbar.vue': ['分类标签'],
    }).filter((f) => !LOG_CATEGORY_FILES.includes(f)),
    [],
  );
});

test('67 画师实体无人工纯文本备注字段，名称、别名、身份账号与来源证据仍在', (t) => {
  const { db } = identityFixture(t);
  assert.equal(columns(db, 'artist').filter((c) => NOTE_FIELD.test(c)).length, 0);
  assert.ok(columns(db, 'artist_name').includes('name'));
  assert.ok(columns(db, 'artist_name').includes('kind'));
  assert.ok(columns(db, 'account').includes('account_uid'));
  assert.ok(columns(db, 'identity_event').includes('detail'));
});

// R02（§9.2）：候选三列 NOT NULL 恢复，三键分别插 NULL 均抛错。
test('候选三列 NOT NULL：三键分别插 NULL 均抛错', (t) => {
  const { db } = identityFixture(t);
  for (const col of ['artist_id', 'platform', 'account_uid']) {
    const values = { artist_id: 1, platform: 'p', account_uid: 'u1' };
    values[col] = null;
    assert.throws(() =>
      db
        .prepare('INSERT INTO binding_candidate (artist_id, platform, account_uid) VALUES (?, ?, ?)')
        .run(values.artist_id, values.platform, values.account_uid),
    );
  }
});

// R01（§9.2）：artist.status 与 account.status 两个值域不相交。
test('artist.status 值域拒收 pending_archive', (t) => {
  const { db } = identityFixture(t);
  assert.throws(() => db.prepare('INSERT INTO artist (status) VALUES (?)').run('pending_archive'));
});

// R2C-03：四个存在性错误码各一处权威实现，且只在 account-guard.js（scan 目录契约）。
test('R2C-03 四个存在性错误码权威实现各一处', () => {
  for (const code of ['account', 'artist', 'name', 'candidate']) {
    const re = new RegExp("notFound\\('" + code + "_not_found'\\)");
    assert.deepEqual(
      scan(re, ['src/server/identity']),
      ['src/server/identity/account-guard.js'],
      code,
    );
  }
});

// R2C-04：src/web 无公开 uiState、无零消费者字段；tests 仅检查文本命中。
// M5 收窄（2026-11-09）：`scroll` 一项原为「会话态死字段名」，改按字段/属性形态判定——
// 侧栏监听列表容器的原生 scroll 事件并按 scrollTop 双向同步（seq 122）属正常 DOM 用法，
// 事件名与 CSS 类名不是字段；字段名本身（obj.scroll / scroll:）仍被拦。
const DEAD_FIELD = /\b(filterMode|searchDraft|overlay)\b|\.scroll\b|\bscroll\s*:/;
test('R2C-04 src/web 公开面与死字段收窄', () => {
  assert.deepEqual(scan(/export\s+const\s+uiState/, ['src/web']), []);
  assert.deepEqual(scan(DEAD_FIELD, ['src/web']), []);
  assert.deepEqual(scan(/\buiState\b/, ['src/web']), ['src/web/shell/store.js']);
  assert.deepEqual(
    scan(/\b(uiState|filterMode|searchDraft|overlay)\b|\.scroll\b|\bscroll\s*:/, ['tests']),
    [
      // B05 M2 登记：preview.spec.js 的 'overlay' 命中全部来自缺席枚举探针（.v-overlay--active
      // 构件 0 命中断言，seq 43/48/75 预览缺席族）——否定型用例自带被禁词面，与
      // schema-negative.test.js 自引用同先例。
      'tests/e2e/account-buttons-interaction.spec.js',
      'tests/e2e/waterfall/preview.spec.js',
      'tests/integration/identity/schema-negative.test.js',
    ],
  );
});
