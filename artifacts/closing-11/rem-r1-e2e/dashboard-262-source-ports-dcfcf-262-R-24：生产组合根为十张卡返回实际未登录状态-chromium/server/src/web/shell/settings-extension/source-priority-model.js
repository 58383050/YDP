// movable＝设置读面出料的可移动来源；资格判定只在服务端。
export function movePriority(order, movable, source, targetIndex) {
  const from = order.indexOf(source);
  if (from < 0 || !Number.isInteger(targetIndex) || targetIndex < 0 || targetIndex >= order.length
      || !movable.includes(source)) return null;
  const next = [...order];
  next.splice(from, 1);
  next.splice(targetIndex, 0, source);
  return next;
}

export function hasPriorityChanges(saved, draft) {
  return Object.keys(saved).some((dimension) =>
    saved[dimension].some((source, index) => source !== draft[dimension][index]));
}
