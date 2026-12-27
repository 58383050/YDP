import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const sourcePath = new URL('../group-l3-20261227/run-structure.mjs', import.meta.url);
const source = fs.readFileSync(sourcePath, 'utf8').replace(
  "artifacts/refactor/pure-rust-parity/scope.txt",
  "artifacts/refactor/pure-rust-parity/astra-fix-20261227/scope.txt",
);
if (source.includes("artifacts/refactor/pure-rust-parity/scope.txt")) {
  throw new Error('failed to redirect native size manifest');
}
const encoded = Buffer.from(source, 'utf8').toString('base64');
await import(`data:text/javascript;base64,${encoded}#${Date.now()}`);
