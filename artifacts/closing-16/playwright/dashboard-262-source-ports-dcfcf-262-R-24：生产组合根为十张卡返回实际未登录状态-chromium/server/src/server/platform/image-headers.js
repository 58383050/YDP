// 原图取件的 HTTP 头唯一组装点：P 原图需 Referer；其余站点不附加。
// 下载取件与预览取图共用本规则，站点 origin 由调用方注入的 clients 提供。
export function imageRequestHeaders({ platform, clients }) {
  if (platform !== 'P') return undefined;
  return { referer: `${clients('P').origin}/` };
}
