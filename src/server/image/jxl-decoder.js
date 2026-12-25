// 静态 JXL 运行期解码适配（seq 80）：sharp/libvips 未编入 libjxl 时，用本机 ffmpeg 的
// libjxl 解码器把 JXL 字节转成 PNG，交给既有 sharp 链路做尺寸/缩放/相似度。
// 单一职责：只做「能力核验 + JXL 字节 → PNG 字节」；嗅探、动图判定、尺寸准入仍只在 image/format.js。
import { execFile, spawn } from 'node:child_process';

const COMMAND = process.env.R275_JXL_DECODER || 'ffmpeg';
const TIMEOUT_MS = 20000;
const MAX_OUTPUT_BYTES = 128 * 1024 * 1024;
// 67 B 静态 JXL（1×1）夹具：准入的一次真实转换用它；只在模块内使用，不对外暴露可变字节。
const PROBE_BYTES = Buffer.from(
  '/wrDBwATiAIA4AC1nyAAABUqo4wbvJzr+fJDh8W0jesMbbVtYQljs70wSEg4YnAbIZoHHwR2a2IADiABGNoqgEoSAA==',
  'base64',
);

function unavailable(message) {
  return Object.assign(new Error(message), { code: 'decoder_unavailable' });
}

function invalid(message) {
  return Object.assign(new Error(message), { code: 'download_undecodable' });
}

// 运行依赖核验：可执行程序存在且列出 JXL 解码器。只供本模块的准入调用，不另开公开面。
function probeJxlDecoder(command = COMMAND) {
  return new Promise((resolve) => {
    execFile(command, ['-hide_banner', '-decoders'], { encoding: 'utf8', timeout: 10000 }, (error, stdout, stderr) => {
      if (error) {
        const reason = typeof error.code === 'string' ? error.code : `exit_${error.code ?? 'error'}`;
        resolve({ available: false, command, reason });
        return;
      }
      const listing = `${stdout ?? ''}${stderr ?? ''}`;
      const available = /\blibjxl\b|\bjxl\b/i.test(listing);
      resolve({ available, command, reason: available ? null : 'jxl_decoder_missing' });
    });
  });
}

// 启动装配与 tools/check-jxl-decoder.mjs 共用的真实解码准入：先直接做一次真实 JXL→PNG 转换
// （成功即可同时证明可执行程序与 libjxl 解码能力完备，仅在失败时补查 -decoders 细分原因）。
export async function admitJxlDecoder(command = COMMAND) {
  try {
    const png = await decodeJxlToPng(PROBE_BYTES, command);
    if (Buffer.isBuffer(png) && png.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') {
      return { available: true, command, reason: null };
    }
    const capability = await probeJxlDecoder(command);
    if (!capability.available) return capability;
    return { ...capability, available: false, reason: 'jxl_decoder_invalid_output' };
  } catch (error) {
    const capability = await probeJxlDecoder(command);
    if (!capability.available) return capability;
    return { ...capability, available: false, reason: error?.code ?? 'jxl_decoder_invalid_output' };
  }
}

export function decodeJxlToPng(bytes, command = COMMAND) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(value);
    };

    const child = spawn(command, [
      '-v', 'error', '-xerror', '-i', 'pipe:0', '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', 'pipe:1',
    ], { stdio: ['pipe', 'pipe', 'pipe'] });
    const chunks = [];
    let size = 0;
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      // 子进程已成功启动＝解码器存在；超时是输入/处理失败，不是能力缺失。
      finish(invalid('jxl_decoder_timeout'));
    }, TIMEOUT_MS);

    child.on('error', (error) => {
      finish(unavailable(`jxl_decoder_spawn_${error.code ?? 'error'}`));
    });
    child.stderr.on('data', () => {});
    child.stdout.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_OUTPUT_BYTES) {
        child.kill('SIGKILL');
        finish(invalid('jxl_decoder_output_too_large'));
        return;
      }
      chunks.push(chunk);
    });
    child.on('close', (code) => {
      if (code !== 0) {
        // 子进程能启动并返回非零＝解码器已存在但输入无效；不得伪装成“能力缺失”。
        finish(invalid(`jxl_decoder_exit_${code ?? 'unknown'}`));
        return;
      }
      if (chunks.length === 0) {
        finish(invalid('jxl_decoder_empty_output'));
        return;
      }
      finish(null, Buffer.concat(chunks));
    });
    child.stdin.on('error', () => {});
    child.stdin.end(Buffer.from(bytes));
  });
}
