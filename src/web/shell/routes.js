// 前端路由解析与目标定位唯一实现（方案 §5：M5 只注册 review 目标；task/notification 由
// B04/B08 各加一行，不在这里预置页面或成功态）。
// 499：定位不猜测——只解析精确 hash 形态（#/review、#/review/:itemId、#/review/?issue=<id>、
// #/settings/account、#/dashboard、#/artist/:id）；非精确形态一律回 home，不以猜测 PID 或显示名称匹配另一条记录
//（G-CAND-520(2)）。B04 M3：#/dashboard＝S04 抓取仪表盘唯一入口形态（§5.4；四内页切换是
// S04 内容区顶部页签 seq 271，不进全局顶栏 seq 254；#/dashboard/task/:id 深链随 M4）。
const ACCOUNT_SETTINGS = '/settings/account';

export function parseHash(hash) {
  const h = typeof hash === 'string' && hash.startsWith('#') ? hash.slice(1) : hash;
  if (h === '/review') return { page: 'review' };
  if (h === ACCOUNT_SETTINGS) return { extension: 'account' };
  const artist = /^\/artist\/(\d+)$/.exec(h);
  if (artist) {
    const artistId = Number(artist[1]);
    if (Number.isSafeInteger(artistId) && artistId > 0) return { page: 'home', artistId };
  }
  // B04 M3 S04 抓取仪表盘：精确形态（无参数；无尾随路径/查询的猜测形态回 home）。
  if (h === '/dashboard') return { page: 'dashboard' };
  // B09 第三段（seq 524/525）：杂图反查结果页＝精确形态 #/misc-search，批次由页面内发起，
  // 不把批次号写进 hash（不为未定的深链写猜测形态）。
  if (h === '/misc-search') return { page: 'misc-search' };
  // B04 M4 §5.4：任务深链唯一精确形态（499 纪律：尾随路径/查询尾/非数字一律回 home，
  // 不猜测、不做 decode、无 URIError 路径）。消费链＝App.vue → TasksPage 左栏选中 → TaskDetail 右栏。
  const task = /^\/dashboard\/task\/(\d+)$/.exec(h);
  if (task) return { page: 'dashboard', view: 'task', taskId: Number(task[1]) };
  const item = /^\/review\/(\d+)$/.exec(h);
  if (item) return { page: 'review', itemId: Number(item[1]) };
  const issue = /^\/review\/\?issue=([^&]+)$/.exec(h);
  if (issue) {
    try {
      return { page: 'review', issue: decodeURIComponent(issue[1]) };
    } catch {
      return { page: 'home' }; // 不可解析的编码不猜测
    }
  }
  return { page: 'home' };
}

// 目标注册表（§5.4）：只登记本批真实存在的目标。未登记的目标返回 null，由调用方按行内
// 既有失败反馈如实提示，不假跳转、不预置成功态。
const TARGETS = {
  review: (id) => (id ? `#/review/?issue=${encodeURIComponent(id)}` : '#/review'),
  // B04 M4 §5.4：B03 RowStatus.vue 的 openTarget('task', task.id) 由此从 null 变为可达
  // （B03 账目 seq 123/1008 待依赖闭合）；id 为 S04 任务数值 id，不用 encodeURIComponent。
  // G-CAND-128：F13 的 B04「抓取失败」卡 target 指向同一任务（notifications/cards.js），
  // 行内错误文字经 notification-targets 的 'crawl-failure' 入口打开同一 hash。
  task: (id) => id == null ? null : `#/dashboard/task/${id}`,
  // B08 M2 通知点击去向：按审核记录 id 定位（seq 1103）；登录失效进账号管理面板（G16）。
  'review-item': (id) => `#/review/${id}`,
  'platform-login': () => `#${ACCOUNT_SETTINGS}`,
};

export function openTarget(kind, id) {
  const build = TARGETS[kind];
  return build ? build(id) : null;
}
