// Windows x64, stock rustc with its bundled LLD. Build off-tree, publish only a tested module.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const native = fileURLToPath(new URL('../src/server/similarity/native/', import.meta.url));
const stage = mkdtempSync(join(tmpdir(), 'r275-native-'));
const output = join(stage, 'pair.node');
try {
  execFileSync('rustc', [
    '--target', 'x86_64-pc-windows-msvc', '--crate-type', 'cdylib', 'pair.rs',
    '-C', 'panic=abort', '-C', 'opt-level=3', '-C', 'linker=rust-lld',
    '-C', 'lto=fat', '-C', 'codegen-units=1',
    '-C', 'link-arg=/NOENTRY', '-C', 'link-arg=/NODEFAULTLIB',
    '-C', 'link-arg=/timestamp:0', '-C', 'link-arg=/debug:none',
    '-o', output,
  ], { cwd: native, stdio: 'inherit' });
  execFileSync(process.execPath, ['-e', `
    const compare = require(process.argv[1]);
    const white = Buffer.alloc(2072, 255);
    const values = compare(white, white, new Uint32Array(4));
    require('node:assert/strict').deepEqual([...values], [1024 * 255 ** 2, 0, 0, 0]);
  `, output], { stdio: 'inherit' });
  copyFileSync(output, join(native, 'pair.node'));
} finally {
  rmSync(stage, { recursive: true, force: true });
}
