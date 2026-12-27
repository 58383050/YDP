// Windows x64, stock rustc with its bundled LLD. Build off-tree, publish only a tested module.
import { execFileSync } from 'node:child_process';
import { copyFileSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const native = fileURLToPath(new URL('../src/server/native/', import.meta.url));
const stage = mkdtempSync(join(tmpdir(), 'r275-native-'));
try {
 for (const name of ['kernel','projection']) {
  const output = join(stage, name+'.node');
  execFileSync('rustc', [
    '--target', 'x86_64-pc-windows-msvc', '--crate-type', 'cdylib', name+'.rs', '--edition','2021',
    '-C', 'panic=abort', '-C', 'opt-level=z', '-C', 'linker=rust-lld',
    '-C', 'lto=fat', '-C', 'codegen-units=1',
    '-C', 'link-arg=/NOENTRY', '-C', 'link-arg=/NODEFAULTLIB',
    '-C', 'link-arg=/timestamp:0', '-C', 'link-arg=/debug:none',
    '-o', output,
  ], { cwd: native, stdio: 'inherit' });
  if (statSync(output).size > 20000) throw Error(name+' exceeds 20KB');
  execFileSync(process.execPath, ['-e', `
    const m = require(process.argv[1]);
    const assert = require('node:assert/strict');
    if (process.argv[2]==='kernel') assert.deepEqual(m.segments('/a/%41'), ['a','A']);
    else assert.deepEqual(m.pages([{}, {clusterSize:2}, {}], 2), [0,1]);
  `, output,name], {stdio:'inherit'});
 }
 for (const name of ['kernel.node','projection.node']) copyFileSync(join(stage,name),join(native,name));
} finally {
  rmSync(stage,{recursive:true,force:true});
}
