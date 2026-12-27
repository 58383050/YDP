// Windows x64, stock rustc with its bundled LLD. Build off-tree, publish only a tested module.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const native = fileURLToPath(new URL('../src/server/similarity/native/', import.meta.url));
const rustc = process.env.R275_RUSTC || 'rustc';
const targets = new Set(process.argv.slice(2));
const stage = mkdtempSync(join(tmpdir(), 'r275-native-'));

function publish(srcPath, destPath) {
  if (existsSync(destPath) && readFileSync(srcPath).equals(readFileSync(destPath))) return;
  copyFileSync(srcPath, destPath);
}

function compile(src, out, extra = []) {
  execFileSync(rustc, [
    '--target', 'x86_64-pc-windows-msvc', '--crate-type', 'cdylib', src,
    '-C', 'panic=abort', '-C', 'opt-level=3', '-C', 'linker=rust-lld',
    '-C', 'lto=fat', '-C', 'codegen-units=1',
    '-C', 'link-arg=/NOENTRY', '-C', 'link-arg=/NODEFAULTLIB',
    '-C', 'link-arg=/timestamp:0', '-C', 'link-arg=/debug:none',
    ...extra,
    '-o', out,
  ], { cwd: native, stdio: 'inherit' });
  if (statSync(out).size > 20000) throw new Error(`${src} output exceeds 20KB`);
}

try {
  if (targets.size === 0 || targets.has('raster')) {
    const out = join(stage, 'raster.node');
    compile('raster.rs', out, ['--edition', '2021']);
    execFileSync(process.execPath, ['-e', `
      const sharp = require('sharp');
      const raster = require(process.argv[1]);
      const assert = require('node:assert/strict');
      (async () => {
        const input = await sharp({create:{width:64,height:48,channels:3,background:'red'}}).png().toBuffer();
        const cos = new Float64Array(256);
        const preview = await raster(input, 2, 64, 48, 32, 82);
        const meta = await sharp(preview).metadata();
        assert.deepEqual([meta.format,meta.width,meta.height], ['webp',32,24]);
        assert.equal((await raster(input, 2, 64, 48, 0, cos)).length, 2088);
      })();
    `, out], { stdio: 'inherit', cwd: join(native, '../../../..') });
    publish(out, join(native, 'raster.node'));
  }

  if (targets.size === 0 || targets.has('pair')) {
    const pairOut = join(stage, 'pair.node');
    compile('pair.rs', pairOut);
    execFileSync(process.execPath, ['-e', `
      const compare = require(process.argv[1]);
      const white = Buffer.alloc(2072, 255);
      const values = compare(white, white, new Uint32Array(4));
      require('node:assert/strict').deepEqual([...values], [1024 * 255 ** 2, 0, 0, 0]);
    `, pairOut], { stdio: 'inherit' });
    publish(pairOut, join(native, 'pair.node'));
  }

  if (targets.size === 0 || targets.has('matrix')) {
    const out = join(stage, 'matrix.node');
    compile('matrix.rs', out, ['--edition', '2021']);
    execFileSync(process.execPath, ['-e', `
      const matrix = require(process.argv[1]);
      const bits = new Uint8Array(matrix(1024));
      bits[0] = 1;
      const projection = matrix(Float64Array.of(0), bits, Uint32Array.of(1), Uint32Array.of(0));
      require('node:assert/strict').deepEqual([...projection], [1]);
    `, out], { stdio: 'inherit' });
    publish(out, join(native, 'matrix.node'));
  }

  if (targets.size === 0 || targets.has('gate')) {
    const gateOut = join(stage, 'gate.node');
    compile('gate.rs', gateOut, ['--edition', '2021']);
    execFileSync(process.execPath, ['-e', `
      const assert = require('node:assert/strict');
      const gate = require(process.argv[1]);
      const ew = new Float64Array([10, 20]), ep = new Uint32Array([0, 1]);
      const nw = new Float64Array([30]), np = new Uint32Array([0]), ord = new Uint32Array([0]);
      const bits = new Uint32Array(1);
      gate.initSelf(ew, ep, nw, np, bits);
      gate.markPairs(ew, ep, nw, np, new Float64Array([30]), new Uint32Array([0]), new Float64Array([10]), new Uint32Array([0]), bits);
      assert.deepEqual([...gate.findIncomplete(bits, ord, 2, 1, 0)], [0]);
      assert.deepEqual([...gate.firstMissing(bits, 2, 1)], [0, 1]);
    `, gateOut], { stdio: 'inherit' });
    publish(gateOut, join(native, 'gate.node'));
  }

  if (targets.size === 0 || targets.has('strong')) {
    const strongOut = join(stage, 'strong.node');
    compile('strong.rs', strongOut, ['--edition', '2021']);
    execFileSync(process.execPath, ['-e', `
      const assert = require('node:assert/strict');
      const compareStrong = require(process.argv[1]);
      const a = Buffer.alloc(128 * 128 * 3, 120);
      const b = Buffer.from(a);
      const out = new Float64Array(8);
      compareStrong(a, b, out);
      assert.deepEqual([...out], [0, 0, 0, 1, 1, 0, 0, 0]);
      for (let y = 32; y < 48; y++) {
        for (let x = 32; x < 48; x++) {
          const i = (y * 128 + x) * 3;
          b[i] = 250; b[i + 1] = 20; b[i + 2] = 20;
        }
      }
      compareStrong(a, b, out);
      assert.ok(out[5] > 50, 'localized edit must spike maxTileTolRgb: ' + out[5]);
      assert.ok(out[7] > 0.5, 'localized edit must spike maxTileOutlierRate: ' + out[7]);
    `, strongOut], { stdio: 'inherit' });
    publish(strongOut, join(native, 'strong.node'));
  }
} finally {
  rmSync(stage, { recursive: true, force: true });
}
