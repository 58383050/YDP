// 详情页身份键（seq 95/99/1088）：作用域#作品#页#版本。详情队列去重与高清缓存共用同一事实，
// 不各写一份格式；作用域为空＝无账号上下文，页为空＝单页卡，版本为空＝未提供版本事实。
export function detailKeyOf({ workId, pageKey = null, scope = null, version = null }) {
  return `${scope ?? ''}#${workId}#${pageKey ?? ''}#${version ?? ''}`;
}
