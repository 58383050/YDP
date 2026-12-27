import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const evidenceDir = path.dirname(fileURLToPath(import.meta.url));
const sourceRoot = path.resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const runnerRoot = 'D:\\tmp\\r275-l2-runner';
const isolation = JSON.parse(fs.readFileSync(path.join(evidenceDir, 'isolation.json'), 'utf8'));
const toolchain = path.join(sourceRoot, 'tmp/step22-astra');
const astraBin = 'D:\\tmp\\r275-astra24-bin';
const env = { ...process.env };
for (const key of Object.keys(env)) {
  if (/^R275_/.test(key)) delete env[key];
}
Object.assign(env, {
  R275_VALIDATION_ROOT: runnerRoot,
  R275_VALIDATION_EVIDENCE: evidenceDir,
  R275_DATA_DIR: isolation.dataDir,
  R275_LIBRARY_ROOT: isolation.libraryRoot,
  R275_PORT: String(isolation.port),
  R275_E2E_WEB_ROOT: path.join(runnerRoot, 'dist/web'),
  R275_E2E_RUN_ROOT: path.join(runnerRoot, 'artifacts/e2e-run'),
  R275_E2E_SCREENSHOTS: path.join(evidenceDir, 'screenshots'),
  R275_CREDENTIAL_KEY: '',
  R275_GALLERY_CONFIG: '',
  R275_X_COOKIE_FILE: '',
  R275_CLASH_RUNTIME_FILE: '',
  PATH: [
    astraBin,
    path.join(toolchain, 'bin'),
    path.join(toolchain, 'lib/rustlib/x86_64-pc-windows-gnu/bin/self-contained'),
    process.env.PATH ?? '',
  ].join(';'),
  CARGO_HOME: path.join(toolchain, 'cache'),
  CARGO_TARGET_DIR: isolation.targetDir,
  CC: path.join(toolchain, 'zigcc.cmd'),
  AR: path.join(toolchain, 'zigar.cmd'),
  ZIG_CC_PATH: path.join(toolchain, 'cc/ziglang/zig.exe'),
  CARGO_ENCODED_RUSTFLAGS: [
    `-Cdlltool=${path.join(toolchain, 'llvm-dlltool.cmd').replace(/\\/g, '/')}`,
    '-Clinker=rust-lld',
    '-Clinker-flavor=ld.lld',
  ].join('\x1f'),
  CARGO_BUILD_JOBS: '1',
});

const logPath = path.join(evidenceDir, 'desktop-build.log');
const log = fs.createWriteStream(logPath, { encoding: 'utf8' });
const args = ['run', 'build:desktop'];
log.write(`$ npm.cmd ${args.join(' ')}\n`);
log.write(`cwd=${runnerRoot}\nCARGO_TARGET_DIR=${env.CARGO_TARGET_DIR}\n\n`);
const started = Date.now();
let stdout = '';
let stderr = '';
const child = spawn('npm.cmd', args, {
  cwd: runnerRoot,
  env,
  shell: true,
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'pipe'],
});
child.stdout.on('data', (chunk) => {
  stdout += chunk.toString('utf8');
  log.write(chunk);
});
child.stderr.on('data', (chunk) => {
  stderr += chunk.toString('utf8');
  log.write(chunk);
});
const [exitCode, signal] = await new Promise((resolve) => {
  child.once('close', (code, closeSignal) => resolve([code ?? 1, closeSignal]));
  child.once('error', (error) => {
    stderr += `\nspawn error: ${error.message}\n`;
    resolve([1, null]);
  });
});
log.end();
const result = {
  command: 'npm.cmd run build:desktop',
  cwd: runnerRoot,
  exitCode,
  signal,
  durationMs: Date.now() - started,
  log: logPath,
  stdoutTail: stdout.trim().split(/\r?\n/).slice(-12),
  stderrTail: stderr.trim().split(/\r?\n/).slice(-12),
};
fs.writeFileSync(path.join(evidenceDir, 'desktop-build.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(result, null, 2));
if (exitCode !== 0) process.exitCode = 1;
