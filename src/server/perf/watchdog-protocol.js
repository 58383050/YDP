// Lock-free SharedArrayBuffer layout shared between the main thread and the
// stall watchdog worker thread. Double-buffered JSON context slots allow the
// worker to read active requests, tasks, and queues even while the main thread
// event loop is completely blocked.

export const HEADER_BYTES = 64;
export const SLOT_BYTES = 32_704;
export const TOTAL_BYTES = HEADER_BYTES + SLOT_BYTES * 2;

// BigInt64Array indices (bytes 0..31)
export const I64_HEARTBEAT_AT = 0;
export const I64_STALL_STARTED_AT = 1;
export const I64_STALL_COUNT = 2;
export const I64_LAST_ACTIVITY_AT = 3;

// Int32Array indices (bytes 32..63)
export const I32_ACTIVE_SLOT = 0;
export const I32_SLOT0_LEN = 1;
export const I32_SLOT1_LEN = 2;
export const I32_STOP_FLAG = 3;
export const I32_STALL_FLAG = 4;
export const I32_SEQ = 5;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function createSharedViews(sab = new SharedArrayBuffer(TOTAL_BYTES)) {
  const i64 = new BigInt64Array(sab, 0, 4);
  const i32 = new Int32Array(sab, 32, 8);
  const slot0 = new Uint8Array(sab, HEADER_BYTES, SLOT_BYTES);
  const slot1 = new Uint8Array(sab, HEADER_BYTES + SLOT_BYTES, SLOT_BYTES);
  return { sab, i64, i32, slot0, slot1 };
}

function encodeCompactSnapshot(snapshot) {
  let json = JSON.stringify(snapshot);
  if (Buffer.byteLength(json) <= SLOT_BYTES) return json;
  const trimmed = {
    ...snapshot,
    recentEvents: Array.isArray(snapshot.recentEvents) ? snapshot.recentEvents.slice(-6) : [],
    activeRequests: Array.isArray(snapshot.activeRequests) ? snapshot.activeRequests.slice(0, 8) : [],
    activeTasks: Array.isArray(snapshot.activeTasks) ? snapshot.activeTasks.slice(0, 8) : [],
    truncated: true,
  };
  json = JSON.stringify(trimmed);
  if (Buffer.byteLength(json) <= SLOT_BYTES) return json;
  const minimal = {
    queueDepth: snapshot.queueDepth ?? null,
    dropped: snapshot.dropped ?? null,
    activeRequestCount: snapshot.activeRequestCount ?? 0,
    activeTaskCount: snapshot.activeTaskCount ?? 0,
    activeRequests: Array.isArray(snapshot.activeRequests) ? snapshot.activeRequests.slice(0, 4) : [],
    activeTasks: Array.isArray(snapshot.activeTasks) ? snapshot.activeTasks.slice(0, 4) : [],
    asyncContext: snapshot.asyncContext ?? null,
    truncated: true,
  };
  json = JSON.stringify(minimal);
  if (Buffer.byteLength(json) <= SLOT_BYTES) return json;
  return JSON.stringify({
    activeRequestCount: snapshot.activeRequestCount ?? 0,
    activeTaskCount: snapshot.activeTaskCount ?? 0,
    truncated: true,
  });
}

export function writeSharedSnapshot(views, snapshot) {
  const { i32, slot0, slot1 } = views;
  const json = encodeCompactSnapshot(snapshot);
  const current = Atomics.load(i32, I32_ACTIVE_SLOT);
  const next = current === 0 ? 1 : 0;
  const target = next === 0 ? slot0 : slot1;
  const { written } = encoder.encodeInto(json, target);
  Atomics.store(i32, next === 0 ? I32_SLOT0_LEN : I32_SLOT1_LEN, written);
  Atomics.add(i32, I32_SEQ, 1);
  Atomics.store(i32, I32_ACTIVE_SLOT, next);
}

export function readSharedSnapshot(views) {
  const { i32, slot0, slot1 } = views;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const seqBefore = Atomics.load(i32, I32_SEQ);
    const active = Atomics.load(i32, I32_ACTIVE_SLOT);
    const len = Atomics.load(i32, active === 0 ? I32_SLOT0_LEN : I32_SLOT1_LEN);
    if (len <= 0 || len > SLOT_BYTES) return null;
    const source = active === 0 ? slot0 : slot1;
    const copy = new Uint8Array(len);
    copy.set(source.subarray(0, len));
    if (Atomics.load(i32, I32_SEQ) === seqBefore && Atomics.load(i32, I32_ACTIVE_SLOT) === active) {
      try {
        return JSON.parse(decoder.decode(copy));
      } catch {
        return null;
      }
    }
  }
  return null;
}
