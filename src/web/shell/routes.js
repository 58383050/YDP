// 前端路由解析与目标定位唯一实现（方案 §5：M5 只注册 review 目标；task/notification 由
// B04/B08 各加一行，不在这里预置页面或成功态）。
// 499：定位不猜测——只解析三种精确 hash 形态（#/review、#/review/:itemId、#/review/?issue=<id>）；
// 非精确形态一律回 home，不以猜测 PID 或显示名称匹配另一条记录（G-CAND-520(2)）。
export function parseHash(hash) {
  const h = typeof hash === 'string' && hash.startsWith('#') ? hash.slice(1) : hash;
  if (h === '/review') return { page: 'review' };
  // B02 账号管理面板（方案卷一 §5）：精确 hash 形态，非导航项（1099：登录入口只在面板内，不新增导航）。
  if (h === '/platform') return { page: 'platform' };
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
};

export function openTarget(kind, id) {
  const build = TARGETS[kind];
  return build ? build(id) : null;
}
