import fs from 'node:fs';

let source = fs.readFileSync(
  new URL('../group-l3-20261227/run-structure.mjs', import.meta.url),
  'utf8',
);
source = source.replace(
  'artifacts/refactor/pure-rust-parity/scope.txt',
  'artifacts/refactor/pure-rust-parity/scope-b1.txt',
);
if (source.includes('artifacts/refactor/pure-rust-parity/scope.txt')) {
  throw new Error('native size scope transform failed');
}
await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
