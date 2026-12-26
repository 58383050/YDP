export function fixtureInterval(site) {
  const target = new URL('../../src/server/platform/request-interval.js', import.meta.url).href;
  const source = `import { requestInterval as actual } from ${JSON.stringify(target + '?actual')};
    export const requestInterval = (source, binary) => source === ${JSON.stringify(site)} ? 5 : actual(source, binary);`;
  return `import { registerHooks as registerInterval } from 'node:module';
    registerInterval({ load(url, context, next) {
      return url === ${JSON.stringify(target)}
        ? { format: 'module', shortCircuit: true, source: ${JSON.stringify(source)} }
        : next(url, context);
    } });`;
}
