import { LIMITS } from './limits.js';

export const AUXILIARY_SOURCE_PORTS = Object.freeze({ 7907: 'D', 8377: 'Y' });

export const ACCOUNT_PORTS = Object.freeze([...LIMITS.PORT_CANDIDATES, ...Object.keys(AUXILIARY_SOURCE_PORTS).map(Number)]);

export function accountSourceAtPort(port) {
  return LIMITS.PORT_CANDIDATES.includes(port) ? 'P' : AUXILIARY_SOURCE_PORTS[port];
}
