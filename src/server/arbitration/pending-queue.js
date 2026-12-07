// R273-ARB-01=A（seq 536）第 5 段「不能判明时的开发处理」的独立待核队列载体。
// 五字段为原文规定：编号、具体冲突句、证据路径、风险、验证动作。缺任一字段即拒收，
// 不把「证据空白」转成新功能，也不允许开发侧自由解释冲突语句。
// 追加写 JSONL（一行一条事实），resolve 只追加解决事实，不改写历史行。
import fs from 'node:fs';
import path from 'node:path';

const FIELDS = Object.freeze(['id', 'conflict', 'evidencePath', 'risk', 'verification']);

function nonEmpty(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function validate(entry) {
  const missing = FIELDS.filter((field) => !nonEmpty(entry?.[field]));
  if (missing.length > 0) {
    throw Object.assign(new Error(`pending_arbitration_missing:${missing.join(',')}`), { status: 400 });
  }
  if (entry.id.length > 200 || entry.conflict.length > 4000) {
    throw Object.assign(new Error('pending_arbitration_too_long'), { status: 400 });
  }
}

export function createPendingArbitrationQueue({ file, now = () => Date.now() }) {
  function readEvents() {
    if (!fs.existsSync(file)) return [];
    return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  }

  function append(event) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, `${JSON.stringify(event)}\n`);
  }

  // 折叠：后写的 resolve 只改变该编号的 status/resolution，不复制/改写原冲突事实。
  function fold(events) {
    const byId = new Map();
    for (const event of events) {
      if (event.type === 'add') {
        byId.set(event.id, { ...event, status: 'open' });
      } else if (event.type === 'resolve' && byId.has(event.id)) {
        const current = byId.get(event.id);
        byId.set(event.id, { ...current, status: 'resolved', resolution: event.resolution, resolvedAt: event.at });
      }
    }
    return [...byId.values()];
  }

  function add(entry) {
    validate(entry);
    const current = fold(readEvents());
    if (current.some((item) => item.id === entry.id)) {
      throw Object.assign(new Error('pending_arbitration_duplicate'), { status: 409 });
    }
    append({ type: 'add', ...FIELDS.reduce((acc, field) => ({ ...acc, [field]: entry[field] }), {}), at: now() });
    return get(entry.id);
  }

  function resolve(id, resolution) {
    if (!nonEmpty(id) || !nonEmpty(resolution)) {
      throw Object.assign(new Error('pending_arbitration_invalid_resolution'), { status: 400 });
    }
    const current = get(id);
    if (current == null) throw Object.assign(new Error('pending_arbitration_not_found'), { status: 404 });
    if (current.status === 'resolved') {
      throw Object.assign(new Error('pending_arbitration_already_resolved'), { status: 409 });
    }
    append({ type: 'resolve', id, resolution, at: now() });
    return get(id);
  }

  function get(id) {
    return fold(readEvents()).find((item) => item.id === id) ?? null;
  }

  function list({ status = null } = {}) {
    const all = fold(readEvents());
    return status == null ? all : all.filter((item) => item.status === status);
  }

  return { add, resolve, list };
}
