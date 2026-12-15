import { createHash } from 'node:crypto';

export function cacheImageComputation(compute) {
  const entries = new Map();
  return bytes => {
    const key = createHash('sha256').update(bytes).digest('hex');
    const cached = entries.get(key);
    if (cached) entries.delete(key);
    const result = cached ?? compute(bytes).catch(error => {
      if (entries.get(key) === result) entries.delete(key);
      throw error;
    });
    entries.set(key, result);
    if (entries.size > 4096) entries.delete(entries.keys().next().value);
    return result;
  };
}
