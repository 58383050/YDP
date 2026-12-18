import { subtle } from 'node:crypto';

// @state-holder recent-image-digests — exact byte snapshots shared by validation and fingerprinting.
const recent = new Map();

function digestOf(bytes) {
  const size = bytes.byteLength;
  const prior = recent.get(size);
  if (prior?.snapshot.equals(bytes)) return prior.digest;
  const digest = subtle.digest('SHA-256', bytes).then(value => Buffer.from(value).toString('hex'));
  if (size <= 512 * 1024) {
    recent.set(size, { snapshot: Buffer.from(bytes), digest });
    if (recent.size > 16) recent.delete(recent.keys().next().value);
    digest.catch(() => {
      if (recent.get(size)?.digest === digest) recent.delete(size);
    });
  }
  return digest;
}

export function cacheImageComputation(compute) {
  const entries = new Map();
  return async bytes => {
    const key = await digestOf(bytes);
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
