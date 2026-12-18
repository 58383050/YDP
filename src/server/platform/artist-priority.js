export function takePreferred(queue, artistOf, selection) {
  const selected = new Set(selection);
  const index = selected.size ? queue.findIndex(item => selected.has(artistOf(item))) : 0;
  return queue.splice(Math.max(index, 0), 1)[0];
}

export function selectedFirst(items, artistOf, selection) {
  const selected = new Set(selection);
  if (!selected.size) return items;
  const preferred = [];
  const remaining = [];
  for (const item of items) {
    (selected.has(artistOf(item)) ? preferred : remaining).push(item);
  }
  return preferred.concat(remaining);
}
