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

// Only invoked before startup qualification. A short pool leaves the remaining ports unassigned.
export async function preferPixivNodes({ controller, reservedIp, scan, isCurrent = () => true }) {
  const plan = new Map();
  if (!reservedIp) return plan;
  const initial = await controller.groups();
  const ports = LIMITS.PORT_CANDIDATES.slice(1).filter(port => initial.get(port)?.type === 'Selector');
  const names = [...new Set(ports.flatMap(port => initial.get(port).all))];
  if (!names.length) return plan;
  const ranked = representatives(await scan(names, initial), reservedIp);
  for (const port of ports) {
    if (!ranked.length) break;
    const previous = initial.get(port).now;
    const group = (await controller.groups().catch(() => null))?.get(port);
    if (!isCurrent(port) || group?.type !== 'Selector' || group.now !== previous) continue;
    const index = ranked.findIndex(({ name }) => group.all.includes(name));
    if (index < 0) continue;
    const [{ name, ip }] = ranked.splice(index, 1);
    async function rollback() {
      if (previous === name) return;
      const latest = (await controller.groups()).get(port);
      if (latest?.now === name && latest.all.includes(previous)) await controller.select(port, previous);
    }
    try {
      if (name !== previous) await controller.select(port, name);
      plan.set(port, { ip, nodeRef: nodeAlias(name), rollback });
    } catch {
      await rollback().catch(() => {});
    }
  }
  return plan;
}
