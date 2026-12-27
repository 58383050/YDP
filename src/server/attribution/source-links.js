// seq 493（G-CAND-514 §3）：Y/P 来源链接与作者 UID 的唯一实现（读时派生，只读记录既有字段，
// 不写库、不新增持久表示；export/import 台账面保持原始 evidence，不携带派生字段）。
// URL 模板出处＝冻结原件 sources/frozen/Yande.re 瀑布流浏览-0.37.5.user.js：
//   y → yande.re booru 注册表 domain "yande.re" + postView "/post/show/"（5734—5743 行）
//   d → danbooru 注册表 domain "danbooru.donmai.us" + postView "/posts/"（5781 行起）
//   p → 原件 6370 行 `https://pixiv.net/artworks/${pid}`
// 平台键全集＝本域 552 既有三键（ownership.js PLATFORM_PRIORITY 同一事实，展示面不在前端拼 URL：
// 裁定三静态守卫禁止前端出现绝对 URL，外链 href 由读面派生、前端仅作 <a href> 导航）。
// 平台不在册、缺 sourceWorkId → undefined（调用方显示不可用态，不拼假链接）。
const WORK_URL = Object.freeze({
  y: (id) => `https://yande.re/post/show/${encodeURIComponent(id)}`,
  p: (id) => `https://pixiv.net/artworks/${encodeURIComponent(id)}`,
  d: (id) => `https://danbooru.donmai.us/posts/${encodeURIComponent(id)}`,
});

// 来源证据条目 → 真实作品页 URL；不可用（平台不在册/缺 ID）→ null/undefined。
// 入参契约＝调用方保证（review.js listView 仅在 e.type==='source' 分支调用，B09：
// 不重复检查上层已保证的不变量）；本函数只对真实可能缺失的平台/作品 ID 负责判定。
export function sourceHref(entry) {
  if (!Object.hasOwn(WORK_URL, entry.platform)) return undefined;
  const build = WORK_URL[entry.platform];
  const id = entry.sourceWorkId;
  if (typeof id !== 'string' || id.trim() === '') return undefined;
  return build(id);
}

// 逐条记录的作者 UID 字段：只取该记录自身 coop 证据的 authorUid（唯一既有出处）。
// 返回 { present, value }：present＝记录存在 coop 证据（有字段位）；value＝可用 UID 或 null（不可用）。
export function authorUidField(item) {
  const coop = (item?.evidence ?? []).filter((e) => e && e.type === 'coop');
  if (coop.length === 0) return { present: false, value: null };
  const hit = coop.find((e) => typeof e.authorUid === 'string' && e.authorUid.trim() !== '');
  return { present: true, value: hit ? hit.authorUid : null };
}
