import { subtle } from 'node:crypto';

export function cacheImageComputation(compute) {
  const entries = new Map();
  return async bytes => {
    const key = Buffer.from(await subtle.digest('SHA-256', bytes)).toString('hex');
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
