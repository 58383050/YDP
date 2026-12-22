import { subtle } from 'node:crypto';

// @state-holder recent-image-digests — exact byte snapshots shared by validation and fingerprinting.
const recent = { entries: new Map(), bytes: 0 };
const byteBudget = 24 * 1024 * 1024;

function forget(key) {
  recent.bytes -= recent.entries.get(key).snapshot.length;
  recent.entries.delete(key);
}

function digestOf(bytes) {
  const size = bytes.byteLength;
  // Encoded covers often share a length. The midpoint only selects a bucket,
  // an exact comparison still guards against changed bytes and collisions.
  const mid = size >>> 1;
  const sample = size < 8 ? 0 : new DataView(bytes.buffer, bytes.byteOffset + mid, 4).getUint32(0);
  const key = size * 0x100000000 + sample;
  const prior = recent.entries.get(key);
  if (prior) {
    if (prior.snapshot.equals(bytes)) {
      recent.entries.delete(key);
      recent.entries.set(key, prior);
      return prior.digest;
    }
    forget(key);
  }
  const digest = subtle.digest('SHA-256', bytes).then(value => Buffer.from(value).toString('hex'));
  if (size <= 512 * 1024) {
    recent.entries.set(key, { snapshot: Buffer.from(bytes), digest });
    recent.bytes += size;
    while (recent.entries.size > 1024 || recent.bytes > byteBudget) {
      forget(recent.entries.keys().next().value);
    }
    digest.catch(() => {
      if (recent.entries.get(key)?.digest === digest) forget(key);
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
