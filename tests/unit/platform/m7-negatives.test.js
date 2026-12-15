// B02 M7 否定型收口（seq 13 / 599 / 606 / 612 / 820 / 816 禁止面）：
// 验「不存在」而非「可用」——扫描面＝src/（本批域：src/server/platform、src/web、路由表、
// 迁移列清单、设置键清单）。否定型不因无代码豁免（同 seq 9 先例：扫描工具＋断言）。
// 范围口径：13/599/606 的核验对象是抓取候选链、展示控件与设置项；B03 既有 attribution
// 审核域（ai_proposal 人工闸门）不在本批扫描面（归属批账目已载，非本批产物）。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const SRC = path.join(ROOT, 'src');

function walk(dir, exts = ['.js', '.vue', '.sql', '.json']) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(full, exts));
    else if (exts.includes(path.extname(e.name))) out.push(full);
  }
  return out;
}

function stripComments(text, ext) {
  if (ext === '.vue') text = text.replace(/<!--[\s\S]*?-->/g, '');
  if (ext === '.sql') text = text.replace(/--[^\n]*/g, '');
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*/gm, '');
}

function scan(relDirs, regex) {
  const hits = [];
  for (const dir of relDirs) {
    for (const f of walk(path.join(SRC, dir))) {
      // 登记数据文件豁免（B05 M2 登记，sources/SOURCE_RECORD.json §tag_cn_dictionary）：
      // tag-cn.json 是标签中文词典数据，词条原形含被禁词形（如 adult_* 标签）属数据事实，
      // 非设置键/控件/路由判定面；代码面扫描不读词典内容。
      if (path.basename(f) === 'tag-cn.json' && path.dirname(f) === path.join(SRC, 'server')) continue;
      const rel = path.relative(ROOT, f);
      if (regex.test(path.basename(f))) hits.push(`${rel}（文件名）`);
      const text = stripComments(fs.readFileSync(f, 'utf8'), path.extname(f));
      const m = text.match(new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : regex.flags + 'g'));
      if (m) hits.push(`${rel}：${m.length} 处`);
    }
  }
  return hits;
}

test('13 (1)(2)：无按画师隔离的查新启停入口——前端控件、路由 path、迁移列三面 0 命中', () => {
  // 前端控件枚举：无「停用/恢复今后自动查新」类开关或按钮文案
  const ui = scan(['web'], /查新(启停|开关)|停用查新|恢复查新|暂停查新|auto[-_]?refresh/i);
  assert.deepEqual(ui, []);
  // 任务提交路由表：无画师级 refresh/查新端点（既有自动查新机制在服务内部，无此类路由）。
  // B05 §5.1 /api/waterfall/refresh 例外（内容层增量，随 B05 M1 回一审）：GM-048 只读已有
  // 数据的「视图刷新」，非查新/抓取触发——本行否定的对象是画师级查新启停路由，正则据此
  // 排除 waterfall 视图刷新路径，否定语义不变。
  const routes = scan(['server'], /path:\s*['"`][^'"`]*(?:(?<!waterfall\/)refresh|查新)[^'"`]*['"`]/i);
  assert.deepEqual(routes, []);
  // 数据模式：迁移列清单无按画师隔离的查新启停字段
  const cols = scan(['server/db'], /refresh|查新/i);
  assert.deepEqual(cols, []);
});

test('13 (3)：既有自动查新机制保留——启动查新装配仍在组合根（不因否定型反向删除）', () => {
  const main = fs.readFileSync(path.join(SRC, 'server', 'main.js'), 'utf8');
  const startupJobs = fs.readFileSync(path.join(SRC, 'server', 'wiring', 'startup-jobs.js'), 'utf8');
  assert.match(main, /createStartupRefresh\(/, '启动查新装配必须仍在');
  assert.match(main, /startStartupJobs\(/, '启动编排必须仍由组合根触发');
  assert.match(startupJobs, /startRound\(/, '查新轮次入口必须仍在');
});

test('599 (1)(2)：无 R18/成人过滤开关与分流入口——设置键、前端控件、路由三面 0 命中', () => {
  const all = scan(['server', 'web'], /\br18\b|adult|成人过滤|内容过滤开关|show[-_]?r18/i);
  assert.deepEqual(all, []);
  // 路由表：无独立过滤队列/专属路由
  const routes = scan(['server'], /path:\s*['"`][^'"`]*(r18|filter)[^'"`]*['"`]/i);
  assert.deepEqual(routes, []);
});

test('606 (1)(2)(3)：无 AI 判别/排除/筛选——平台域管线、前端控件、默认设置三面 0 命中', () => {
  // 平台域（候选准入与抓取链）与前端：无 AI 生成判别步骤、排除/降权字段、筛选控件
  const hits = scan(
    ['server/platform', 'web'],
    /AI\s?(判别|筛选|排除|审核|标注)|ai[-_](filter|judge|detect|exclu|screen)|aiFilter|aiScore/i
  );
  assert.deepEqual(hits, []);
  // 默认设置快照：config 键不含 AI 相关项（剥注释后验代码面）
  const config = stripComments(
    fs.readFileSync(path.join(SRC, 'server', 'config.js'), 'utf8'),
    '.js'
  );
  assert.doesNotMatch(config, /AI\s?(判别|筛选|排除|审核)|ai[-_](filter|judge|detect)/i);
});

test('612：本批不新增标签展示位——B02 前端组件（platform 面）无标签渲染结构', () => {
  const platformDir = path.join(SRC, 'web', 'platform');
  for (const f of walk(platformDir, ['.vue'])) {
    const text = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(
      text,
      /tag[-_]list|v-for="[^"]*tag|标签[列墙面板]/,
      `${path.relative(ROOT, f)} 不得含标签展示位（展示验收属 B05，seq 1040 跨批引用）`
    );
  }
});

test('820 (1)：前端加载请求面封闭——启动只读展示数据与 ping，无抓取/查新触发调用', () => {
  // seq 625：仅画师行确认后 POST，625-rescan-context-menu.spec.js 覆盖加载、菜单和取消均无请求。
  const confirmedRescan = '/api/crawl/rescan';
  // CLOSING-7：仅用户提交后扫描当前图库磁盘。654-closing-7-ux.spec.js 验证打开页面和导入面板均不触发。
  const manualLibraryScan = '/api/library/rescan';
  // 请求出口唯一（api.js + 挂载入口既有读取面）：枚举全部 '/api/…' 字面量与模板前缀
  const allowed = [
    '/api/artist-panel', // 挂载入口既有只读面（含 /stream SSE，EventSource 同前缀）
    '/api/platform/accounts', // 1096 列表（含 /:platform/disable）
    '/api/platform/gallery-accounts',
    '/api/platform/site-ports',
    '/api/platform/ports', // R-24 展开卡片只读账号；登录和退出均由用户点击发起
    '/api/platform/login', // 1098 发起与状态轮询
    '/api/platform/connection', // 815/816 ping
    '/api/settings/source-priorities', // B10：读取，或显式保存三套排序
    // B10 登记（seq 84）：偏好设置包——仅用户点击导出、选文件预览、点击应用时触发，不随加载发起。
    '/api/settings/preference-package',
    '/api/accounts', // 既有出口（B03 画面板右键动作 POST /api/accounts/:id/action，非抓取触发）
    '/api/ai-proposals', // 既有出口（B03 审核工作台 AI 闸门裁决）
    '/api/review', // 既有出口（B03 审核工作台清单/裁决/撤销/导入导出）
    // B03 484 登记：生效归属只读面（GET /api/attribution/works/:pid/ownership）；
    // 打开审核工作台证据面板时读取，非加载期查新/抓取触发，也不写归属。
    '/api/attribution',
    '/api/library/repair', // 既有出口（B03 修复计划执行）
    // B03 M5 登记（均非加载期触发，只在用户提交/明确操作时发一次）：
    '/api/identify', // seq 10 / C12：搜索框提交单条 URL 的一次检索（用户提交，非自动查新）
    '/api/binding-candidates', // §5.5 绑定入口①：候选确认（人工点击）
    '/api/artists', // seq 12/568：画师勾选（POST /api/artists/:id/selection，只写选择集合）
    // B04 M2 登记（均非加载期触发；日志域 §5.1）：
    '/api/logs', // 827 可搜索查询（GET 只读）/ 828 导出（POST 用户操作）/ 1104 前端异常批量上报
    // B04 M3 登记（只读 GET，S04 打开期间被动读取；§5.1 端点表）：
    '/api/dashboard', // 212—247 端口监控 / 134/263/268 运行状态 / 278—330 抓取任务（SSE crawl-changed 触发重取，无触发语义）
    // B04 M4 登记（§5.1 端点表）：UI 偏好持久化，非加载期查新触发——GET 只读展示偏好，
    // PUT 仅在用户拖动分栏时写回比例，不触发抓取/下载/探活/调度。
    '/api/ui-prefs', // 281/282 task_split_ratio 比例记忆与持久化（014），页码不入表
    // B05 M2 登记（§5.1 端点表）：瀑布流读面——GET /api/waterfall、/page 均只读
    // 展示数据；POST /refresh＝GM-048 只读已有数据的视图重建（与 13(1)(2) 的 waterfall/refresh
    // 豁免同口径，非查新/抓取触发）；POST /reveal 为用户点击定位动作。
    '/api/waterfall',
    // B05 M3 登记（seq 109）：S12 安全退出——只在用户确认后发一次，非加载期触发、不查新。
    '/api/exit',
    // B05 M4 登记（§5.1 端点表）：预览高清取图与下一张预取——同一条缓存取图链，只读已入库作品的
    // 图像字节（本地优先，远端仅按适配器解析的 URL 取图）；不抓取作品、不查新、不写库。
    '/api/preview/hd',
    '/api/preview/prefetch',
    '/api/preview/detail/leave',
    // B09 第三段登记（§5.1 端点表，seq 524/525）：杂图反查结果页的四个既有端点。
    // 建批次/推进/关闭都是用户点击发起（不随加载自动跑、不查新、不抓取正式库），
    // GET 读面只读本批次结果；页面不提供改名/移动/删除原图或批量导入入口。
    '/api/misc-search/batches',
    // B06 M2 登记（708/717/732）：显式点击下载与下载面板只读，不随加载触发。
    '/api/download',
    // B06 M3 登记（740–750）：普通封面按需读取、视口排程与按画师手动清理，不触发抓取/查新。
    '/api/cover',
    // B06 M4 登记（795—809）：无本地文件清单读面、勾选手动补回与待确认处理，均由用户点击发起，
    // 不随加载触发抓取/查新；补回只入既有下载队列。
    '/api/restore',
    // B07 M1 登记（seq 46/50/53/762/769/773）：数据管理备份/校验/比对/目录配置、健康检查与损坏恢复。
    '/api/backup',
    '/api/import',
    '/api/library',
    '/api/health',
    '/api/recovery',
    // B07 M3 登记（517—520）：图库迁移预检/启动由用户点击发起，状态只读；不随加载触发迁移。
    '/api/migration',
    // B08 M2 登记（seq 1/1045/1046/1055）：F13 通知只读面与用户点击的补源提醒暂缓，不触发抓取/查新。
    '/api/notifications',
  ];
  const calls = [];
  for (const f of walk(path.join(SRC, 'web'), ['.js', '.vue'])) {
    const text = stripComments(fs.readFileSync(f, 'utf8'), path.extname(f));
    for (const m of text.matchAll(/['"`](\/api\/[^'"`$]*)/g)) calls.push(m[1]);
  }
  assert.ok(calls.length > 0, '请求字面量枚举不得为空（守卫自身有效性）');
  // 出口面＝路径判定：查询串（模板字面量的 ?${…}）不构成新出口，剥离后比对
  const paths = calls.map((c) => c.split('?')[0]);
  for (const c of paths) {
    assert.ok(
      c === confirmedRescan || allowed.some((a) => c === a || c.startsWith(a + '/')),
      `未登记的前端请求出口：${c}（加载零查新：新增触发型端点必须先入此清单并过审）`
    );
  }
  // 显式确认重扫和本地扫描外，无前端调用指向抓取/查新触发语义（/api/waterfall/refresh 豁免：GM-048 只读视图重建，
  // 与 13(1)(2) 路由扫描的 waterfall/refresh 排除同口径；/api/migration/start 豁免：519 用户点击
  // 启动的本地图库迁移，不抓取、不查新）
  const triggers = paths.filter(
    (c) => /refresh|crawl|scan|查新|start/i.test(c)
      && c !== confirmedRescan
      && c !== manualLibraryScan
      && !/^\/api\/(waterfall\/refresh|migration\/start)$/.test(c),
  );
  assert.deepEqual(triggers, []);
});

test('816 (3)+815 (4)：无断网指令队列——前端无离线队列/重放结构，api.js 出口函数面封闭', () => {
  const hits = scan(['web'], /offline[-_]?queue|command[-_]?queue|pendingQueue|replayQueue|replay\(/);
  assert.deepEqual(hits, []);
  // api.js 只提供账号、端口与连接请求，无 enqueue/flush 类队列入口。
  const api = fs.readFileSync(path.join(SRC, 'web', 'api.js'), 'utf8');
  const exports = [...api.matchAll(/^export (?:async )?function (\w+)/gm)].map((m) => m[1]);
  assert.deepEqual(exports.sort(), [
    'cancelBrowserLogin',
    'changeGalleryAccount',
    'fetchAccountPorts',
    'fetchAccounts',
    'fetchConnection',
    'fetchGalleryAccounts',
    'reopenLogin',
    'requestAccountRefresh',
    'requestDisable',
    'requestLogin',
    'requestPortAccount',
    'saveGalleryAccount',
    'verifyGalleryAccount',
  ]);
});

test('815 (3)：横幅不触发任务——ConnectionBanner 的 api 消费仅 fetchConnection 一处', () => {
  const banner = fs.readFileSync(path.join(SRC, 'web', 'platform', 'ConnectionBanner.vue'), 'utf8');
  const imports = [...banner.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][^'"]+['"]/g)].map((m) =>
    m[1].split(',').map((s) => s.trim()).filter(Boolean)
  ).flat();
  assert.deepEqual(imports, ['fetchConnection']);
});
