import { nodeAlias } from './clash-node.js';
import { LIMITS } from './limits.js';

function representatives(samples, reservedIp) {
  const fastest = new Map();
  for (const { name, ip, delay } of samples) {
    if (ip === reservedIp) continue;
    const current = fastest.get(ip);
    if (!current || delay < current.delay) fastest.set(ip, { name, ip, delay });
  }
  return [...fastest.values()].sort((a, b) => a.delay - b.delay);
}

export async function preferPixivNodes({
  controller, reservedIp, scan, isCurrent = () => true, beforeAssign, verify,
}) {
  const plan = new Map();
  if (!reservedIp) return plan;
  const initial = await controller.groups();
  const ports = LIMITS.PORT_CANDIDATES.slice(1).filter(port => initial.get(port)?.type === 'Selector');
  // A fixed topology still needs leaf and exit observation, but has no selection to rank.
  if (ports.length && ports.every(port => initial.get(port).all.length === 1)) return;
  const names = [...new Set(ports.flatMap(port => initial.get(port).all))];
  if (!names.length) return plan;
  const samples = await scan(names, initial);
  const ranked = representatives(samples, reservedIp);
  console.info('Pixiv 节点优选', { candidates: names.length, measured: samples.length, unique: ranked.length });
  await beforeAssign?.();
  for (const port of ports) {
    const previous = initial.get(port).now;
    while (ranked.length && isCurrent(port)) {
      const group = (await controller.groups().catch(() => null))?.get(port);
      if (!isCurrent(port) || group?.type !== 'Selector' || group.now !== previous) break;
      const index = ranked.findIndex(({ name }) => group.all.includes(name));
      if (index < 0) break;
      const [{ name, ip }] = ranked.splice(index, 1);
      async function rollback() {
        if (previous === name) return;
        const latest = (await controller.groups()).get(port);
        if (isCurrent(port) && latest?.now === name && latest.all.includes(previous)) {
          await controller.select(port, previous);
        }
      }
      const item = { ip, nodeRef: nodeAlias(name), rollback };
      try {
        if (name !== previous) await controller.select(port, name);
        if (isCurrent(port) && (!verify || await verify(port, item))) {
          plan.set(port, item);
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
