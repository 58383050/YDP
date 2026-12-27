import { LIMITS } from './limits.js';

export function pixivNodeTier(name) {
  if (/gcp|google cloud/i.test(name) && /东京|東京|tokyo/i.test(name)) return 0;
  return /首尔|首爾|seoul|서울/i.test(name) ? 1 : 2;
}

function compareNodes(left, right) {
  return pixivNodeTier(left.name) - pixivNodeTier(right.name) || left.delay - right.delay;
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
  await beforeAssign?.();
  for (const port of ports) {
    const previous = initial.get(port).now;
    while (ranked.length && isCurrent(port)) {
      const group = (await controller.groups().catch(() => null))?.get(port);
      if (!isCurrent(port) || group?.type !== 'Selector' || group.now !== previous) break;
      const index = ranked.findIndex(({ name, ip }) =>
        !assigned.has(ip) && !occupied?.(ip) && !cooling({ name, ip }) && group.all.includes(name));
      if (index < 0) break;
      const [{ name, ip }] = ranked.splice(index, 1);
      async function rollback() {
        if (previous === name) return;
        const latest = (await controller.groups()).get(port);
        if (isCurrent(port) && latest?.now === name && latest.all.includes(previous)) {
          await controller.select(port, previous);
        }
      }
      const item = { name, ip, changed: name !== previous, rollback };
      try {
        if (item.changed) await controller.select(port, name);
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
