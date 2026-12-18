// 503/F-07：补回卡的封面候选——本模块只回答一个问题：
// 一张卡当前该请求哪一档缓存、清单刷新后何时该从优先档重新尝试。
// 候选顺序与内容身份由清单（restore/routes.js）给出，这里只做顺序消费与身份拼接。

// 清单报告的候选顺序即尝试顺序：优先档读不出/解不开才退到下一档，全部失败即占位。
export function thumbnailVariantAt(item, attempt) {
  return item.thumbnailVariants[attempt] ?? null;
}

// 候选身份＝档位名＋内容 revision：档位名不变而字节被修复（例如普通瀑布流取图补齐同档）时，
// 身份必须变化，卡片才能从优先档重新尝试，不把旧失败锁在占位态。
export function thumbnailCandidatesKey(item) {
  return item.thumbnailVariants.map(({ variant, revision }) => `${variant}:${revision}`).join(',');
}
