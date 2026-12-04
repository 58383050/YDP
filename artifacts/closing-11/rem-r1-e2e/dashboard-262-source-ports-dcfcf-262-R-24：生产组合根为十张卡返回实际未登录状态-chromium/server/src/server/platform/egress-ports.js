import { LIMITS } from './limits.js';

export const AUXILIARY_SOURCE_PORTS = Object.freeze({ 7907: 'D', 8377: 'Y' });

export function accountSourceAtPort(port) {
  return LIMITS.PORT_CANDIDATES.includes(port) ? 'P' : AUXILIARY_SOURCE_PORTS[port];
}
