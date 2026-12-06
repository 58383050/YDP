import { LIMITS } from './limits.js';

export const AUXILIARY_SOURCE_PORTS = Object.freeze({ 7907: 'D', 8377: 'Y' });
const AUXILIARY_PORT_BY_SOURCE = Object.freeze(Object.fromEntries(
  Object.entries(AUXILIARY_SOURCE_PORTS).map(([port, source]) => [source, Number(port)]),
));

export function auxiliaryEgressOf(source) {
  const port = AUXILIARY_PORT_BY_SOURCE[source];
  return port === undefined ? undefined : { kind: 'port', port };
}

export const ACCOUNT_PORTS = Object.freeze([...LIMITS.PORT_CANDIDATES, ...Object.keys(AUXILIARY_SOURCE_PORTS).map(Number)]);

export function accountSourceAtPort(port) {
  return LIMITS.PORT_CANDIDATES.includes(port) ? 'P' : AUXILIARY_SOURCE_PORTS[port];
}
