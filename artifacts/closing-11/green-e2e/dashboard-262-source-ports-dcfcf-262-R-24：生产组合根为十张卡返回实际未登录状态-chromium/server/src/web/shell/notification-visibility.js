// 通知卡「真正可见」的唯一判定（N06/N17/N18）：交叉观察滚动区内的卡片标题，
// 产出可见卡键集合。移走本问题：可见即已读失效。
const VISIBLE_RATIO = 0.5; // [选择] 标题过半进入滚动区才算真正可见

export function createVisibilityTracker({ Observer, onChange }) {
  let observer = null;
  const visible = new Set();

  function record(entries) {
    for (const entry of entries) {
      const key = entry.target.dataset.visibilityKey;
      if (entry.isIntersecting && entry.intersectionRatio >= VISIBLE_RATIO) visible.add(key);
      else visible.delete(key);
    }
    onChange([...visible]);
  }

  return {
    // 可重复调用：已观察的元素不重复登记；不在列表里的键立即撤销。
    observe(root, elements) {
      observer ??= new Observer(record, { root, threshold: VISIBLE_RATIO });
      const keys = new Set();
      for (const element of elements) {
        keys.add(element.dataset.visibilityKey);
        observer.observe(element);
      }
      const gone = [...visible].filter((key) => !keys.has(key));
      if (gone.length === 0) return;
      for (const key of gone) visible.delete(key);
      onChange([...visible]);
    },
    stop() {
      observer?.disconnect();
      observer = null;
      visible.clear();
      onChange([]);
    },
  };
}
