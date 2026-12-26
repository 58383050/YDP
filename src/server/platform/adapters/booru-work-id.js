// D/Y（Booru 家族）的作品 id 是 JSON 正整数。目录完成、Y 游标、写库与单条核实共用这一条
// 身份判定：布尔、数组、数字字符串、小数、缺失都不是作品 ID，也不得经 Number() 转换后冒充。
// 返回统一的身份键（十进制字符串）；不是作品时返回 null。
export function workIdOf(rawId) {
  return typeof rawId === 'number' && Number.isSafeInteger(rawId) && rawId > 0 ? String(rawId) : null;
}

export function postFamily(post) {
  const facts = {};
  if (post.parent_id !== undefined) {
    const parent = post.parent_id;
    if (parent == null || parent === 0 || parent === '0' || parent === '') facts.parentId = null;
    else if (typeof parent === 'string' && /^[1-9]\d*$/.test(parent)) facts.parentId = parent;
    else if (workIdOf(parent)) facts.parentId = String(parent);
  }
  if ([true, 1, '1', 'true'].includes(post.has_children)) facts.hasChildren = true;
  if ([false, 0, '0', 'false'].includes(post.has_children)) facts.hasChildren = false;
  return facts;
}
