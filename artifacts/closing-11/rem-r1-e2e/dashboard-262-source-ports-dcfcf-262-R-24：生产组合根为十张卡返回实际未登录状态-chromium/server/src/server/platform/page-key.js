// 页键 p<n> → 页序号（708/711）：全仓唯一解释处（B06 M1 I-3c 迁 platform）。
// 落层理由：download／waterfall／preview 三域都向下依赖 platform，因此本模块不再产生
// 这三个域之间的反向边；消费方：选页（card-resolver）、受理校验／命名（service）、高清选页（preview/hd）、
// 本地文件页对齐（waterfall/repository）、页号秩（waterfall/sort-key）；缺省值由调用点自定，不在此兜。
export function pageIndexOf(pageKey) {
  const n = /^p(\d+)$/.exec(pageKey ?? '');
  return n ? Number(n[1]) : null;
}
