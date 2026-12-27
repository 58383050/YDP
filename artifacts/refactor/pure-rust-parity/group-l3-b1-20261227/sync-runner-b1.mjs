import fs from 'node:fs';

let source = fs.readFileSync(
  new URL('../group-l3-recheck-20261227/sync-runner.mjs', import.meta.url),
  'utf8',
);
source = source.replace(
  'artifacts/refactor/pure-rust-parity/astra-fix-20261227/scope.txt',
  'artifacts/refactor/pure-rust-parity/scope-b1.txt',
);
source = source.replace('scopeRows.length !== 110', 'scopeRows.length !== 118');
source = source.replace(
  "runnerSha256: sha256(path.join(workdir, rel)),",
  "runnerSha256: fs.existsSync(path.join(workdir, rel)) ? sha256(path.join(workdir, rel)) : null,",
);
source = source.replace(
  'if (sha256(from) === sha256(to)) {',
  'if (fs.existsSync(to) && sha256(from) === sha256(to)) {',
);
source = source.replace(
  'fs.chmodSync(to, 0o666);',
  'if (fs.existsSync(to)) fs.chmodSync(to, 0o666);',
);
if (
  !source.includes('scope-b1.txt')
  || source.includes('scopeRows.length !== 110')
  || !source.includes("fs.existsSync(path.join(workdir, rel)) ? sha256")
  || !source.includes('if (fs.existsSync(to) && sha256(from) === sha256(to)) {')
  || !source.includes('if (fs.existsSync(to)) fs.chmodSync(to, 0o666);')
) {
  throw new Error('scope transform failed');
}
await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
