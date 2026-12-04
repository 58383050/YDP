// B06 M1 整改 J-2（R4-2 共灭划界）：卡片实例身份（seq 646 一页一卡）。
// 问题＝一张卡在渲染与逐卡状态里的唯一键；渲染 key（Masonry）与角度读写（preview-model）
// 共用本函数，不各自拼标识。移走该问题，两处逐卡键同时失效。

export function cardInstanceKey(card) {
  return `${card?.workId}#${card?.pageKey ?? ''}`;
}
