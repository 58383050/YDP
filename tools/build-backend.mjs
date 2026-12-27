import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const target = resolve(process.env.CARGO_TARGET_DIR ?? resolve(root, 'tmp/backend-build'));
const output = resolve(process.env.R275_BACKEND_MODULE ?? resolve(root, 'dist/backend/r275_backend.node'));
const record = output + '.sha256';
const crate = resolve(root, 'src/server/backend');

// Desktop may rebuild just the web assets without a compiler installed.
// Reuse only the same sources, build recipe, target architecture and module bytes.
const sources = createHash('sha256').update(process.platform + process.arch).update(readFileSync(new URL(import.meta.url)));
for (const file of ['Cargo.toml', 'Cargo.lock', ...readdirSync(resolve(crate, 'src')).sort().map(name => 'src/' + name)]) {
  const bytes = readFileSync(resolve(crate, file));
  sources.update(JSON.stringify([file, bytes.length])).update(bytes);
}
const fingerprint = () => sources.copy().update(readFileSync(output)).digest('hex');

if (process.argv.includes('--if-needed') && existsSync(output) && existsSync(record)
    && readFileSync(record, 'utf8') === fingerprint()) {
  console.log('Reusing current Rust backend');
  process.exit(0);
}

const gnu = execFileSync('rustc', ['-vV'], { encoding: 'utf8' }).includes('host: x86_64-pc-windows-gnu');
execFileSync('cargo', [
  'rustc', '--locked', '--release', '--jobs', '1', '--target-dir', target,
  '--manifest-path', 'src/server/backend/Cargo.toml',
  ...(gnu ? ['--', '-Clinker=rust-lld', '-Clinker-flavor=ld.lld'] : []),
], { cwd: root, stdio: 'inherit' });
mkdirSync(dirname(output), { recursive: true });
const candidate = output + '.' + process.pid + '.node';
copyFileSync(resolve(target, 'release/r275_backend.dll'), candidate);
execFileSync(process.execPath, ['-e', `
  const { Reader, Listener } = require(process.argv[1]);
  if (!Reader || !Listener) throw Error('Backend module did not register');
`, candidate], { stdio: 'inherit' });
renameSync(candidate, output);
writeFileSync(record, fingerprint());
console.log(output);
