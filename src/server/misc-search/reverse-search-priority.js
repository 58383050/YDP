export function orderReverseSearchTasks(tasks) {
  return [...tasks].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'identity' ? -1 : 1));
}
