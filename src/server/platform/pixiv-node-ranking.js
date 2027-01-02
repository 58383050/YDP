import { LIMITS } from './limits.js';

export const MIN_DELAY_IMPROVEMENT_MS = 100;

export function pixivNodeTier(name) {
  if (/gcp|google cloud/i.test(name) && /东京|東京|tokyo/i.test(name)) return 0;
  return /首尔|首爾|seoul|서울/i.test(name) ? 1 : 2;
}

// 全站统一的节点切线防抖唯一权威实现：同梯队仅当候选节点延迟比当前节点快超过 100ms 才切线，
// 避免测速微弱波动触发无意义的连接池回收与端口抖动；跨更高梯队或当前节点不可用/冷却时允许切线。
export function shouldKeepCurrentNode(
  current,
  candidate,
  { minImprovementMs = MIN_DELAY_IMPROVEMENT_MS, tierOf = pixivNodeTier } = {},
) {
  if (!current || !candidate || current.name === candidate.name) return false;
  if (tierOf(candidate.name) !== tierOf(current.name)) return false;
  return current.delay - candidate.delay <= minImprovementMs;
}

function compareNodes(left, right) {
  return pixivNodeTier(left.name) - pixivNodeTier(right.name) || left.delay - right.delay;
}

// Prefer a free exit in rank order. Move an earlier choice only if a later
// selector would otherwise have no exit. No controller writes during matching.
function chooseExit(port, remaining, groups, ranked) {
  const owners = new Map();
  const choices = new Map();
  const allowed = new Map(remaining.map(target => [target, new Set(groups.get(target).all)]));
  function place(target, seen) {
    for (const move of [false, true]) {
      for (const node of ranked) {
        if (!allowed.get(target).has(node.name) || seen.has(node.ip)) continue;
        const owner = owners.get(node.ip);
        if (move !== (owner !== undefined)) continue;
        seen.add(node.ip);
        if (move && !place(owner, seen)) continue;
        owners.set(node.ip, target);
        choices.set(target, node);
        return true;
      }
    }
    return false;
  }
  for (const target of remaining) place(target, new Set());
  return choices.get(port);
}

export async function preferPixivNodes({
  controller, reservedIp, scan, isCurrent = () => true, beforeAssign, verify, targets, occupied, isCooling,
}) {
  const plan = new Map();
  if (!reservedIp && !occupied) return plan;
  const initial = await controller.groups();
  const ports = (targets ?? LIMITS.PORT_CANDIDATES.slice(1)).filter(port => initial.get(port)?.type === 'Selector');
  // A fixed topology still needs leaf and exit observation, but has no selection to rank.
  if (!occupied && ports.length && ports.every(port => initial.get(port).all.length === 1)) return;
  const names = [...new Set(ports.flatMap(port => initial.get(port).all))];
  if (!names.length) return plan;
  const samples = await scan(names, initial);
  const cooling = (node) => Boolean(isCooling?.(node));
  const ranked = samples.filter(sample => sample.ip !== reservedIp && !cooling(sample)).sort(compareNodes);
  const assigned = new Set();
  const unique = new Set(ranked.map(sample => sample.ip)).size;
  console.info('节点优选', { candidates: names.length, measured: samples.length, unique });
  for (const port of ports) {
    const previous = initial.get(port).now;
    while (ranked.length && isCurrent(port)) {
      const group = (await controller.groups().catch(() => null))?.get(port);
      if (!isCurrent(port) || group?.type !== 'Selector' || group.now !== previous) break;
      const eligible = node => !assigned.has(node.ip) && !occupied?.(node.ip) && !cooling(node);
      let choice = occupied
        ? ranked.find(node => eligible(node) && group.all.includes(node.name))
        : chooseExit(port, ports.slice(ports.indexOf(port)).filter(isCurrent),
          new Map(initial).set(port, group), ranked.filter(eligible));
      if (!choice) break;
      if (choice.name !== previous) {
        const current = ranked.find(node => node.name === previous && eligible(node) && group.all.includes(node.name));
        if (shouldKeepCurrentNode(current, choice)) {
          choice = current;
        }
      }
      const { name, ip } = choice;
      ranked.splice(ranked.indexOf(choice), 1);
      async function rollback() {
        if (previous === name) return;
        const latest = (await controller.groups()).get(port);
        if (isCurrent(port) && latest?.now === name && latest.all.includes(previous)) {
          await controller.select(port, previous);
        }
      }
      const item = { name, ip, changed: name !== previous, rollback };
      try {
        if (item.changed) {
          await beforeAssign?.(port);
          await controller.select(port, name);
        }
        if (isCurrent(port) && (!verify || await verify(port, item))) {
          plan.set(port, item);
          assigned.add(ip);
          break;
        }
      } catch {
        // A failed PUT can still have changed the selector. Re-read before restoring.
      }
      await rollback().catch(() => {});
    }
  }
  return plan;
}
