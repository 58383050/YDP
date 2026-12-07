// 存在性候选口排序（946/R-05）：原口始终置首（即使已在池列表内），其余按池序去重，
// 总数不超过 maxPorts。R-05 要求复核先回到初查实际获授口，避免被备用口的 403 提前中止。
// 纯函数，不持状态；口数上限唯一出处＝原口 1 + 备用最多 MAX_ALTERNATE_PORTS。
import { LIMITS } from './limits.js';

export const EXISTENCE_PORT_COUNT = 1 + LIMITS.MAX_ALTERNATE_PORTS;

export function orderExistencePorts(originalPort, ports, maxPorts = EXISTENCE_PORT_COUNT) {
  const list = Array.isArray(ports) ? ports : [];
  const ordered = originalPort == null
    ? list
    : [originalPort, ...list.filter((port) => port !== originalPort)];
  return ordered.slice(0, maxPorts);
}
