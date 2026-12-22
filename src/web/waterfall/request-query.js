// B06 M1 整改 J-2（R4-2 共灭划界）：瀑布流请求参数构造（视图首屏／刷新、目标页）。
// 问题＝把会话视图快照与目标页翻成 /api/waterfall 与 /api/waterfall/page 的查询串；
// 页面装配与翻页通道都只消费本模块，不各自拼参数。移走该问题，两处请求地址同时失效。

// 视图请求参数（§5.1 GET /api/waterfall）：strict 当前筛选快照、artistId 单画师单独查看、
// societyId 独立社团作品视图（479；与 artistId 互斥，服务端拒绝同时给出）、newSiteOnly 仅看新站图。
export function viewQuery(strict, artistId = null, societyId = null, newSiteOnly = false) {
  const params = new URLSearchParams();
  if (strict) params.set('strict', strict);
  if (Number.isInteger(artistId) && artistId > 0) params.set('artistId', String(artistId));
  else if (Number.isInteger(societyId) && societyId > 0) params.set('societyId', String(societyId));
  if (newSiteOnly === true && !(Number.isInteger(societyId) && societyId > 0)) params.set('newSiteOnly', '1');
  return params;
}

// 页定位请求参数（§5.1 GET /api/waterfall/page）：viewId＋version 一致性前提（G122）。
export function pageQuery(head, page) {
  const params = new URLSearchParams();
  params.set('viewId', head.viewId);
  params.set('version', String(head.version));
  params.set('page', String(page));
  return params;
}
