// 720：正式原图实得尺寸准入（GM-089）的唯一判定点。
// 格式嗅探、动画排除、运行期解码能力与 sharp 完整性探测统一由 image/format.js 承担，本文件只判尺寸准入。
import {
  decodeProbe,
  decodeFileProbe,
  UNDECODABLE,
  NOT_IMAGE,
} from '../image/format.js';

export { UNDECODABLE, NOT_IMAGE };

// expected: 选择阶段承诺的同尺寸约束（仅替代小版带此承诺）；实得尺寸必须与之相等。
function assertDimensions({ width, height }, expected) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1700 || height < 770) {
    throw new Error(`download_size_rejected_${width}x${height}`);
  }
  if (expected != null && (width !== expected.width || height !== expected.height)) {
    throw new Error(
      `download_size_mismatch_${width}x${height}_expected_${expected.width}x${expected.height}`,
    );
  }
}

export async function assertOriginalAdmission(bytes, expected = null) {
  const meta = await decodeProbe(bytes, { full: true });
  assertDimensions(meta, expected);
}

export async function assertOriginalFileAdmission(filePath, expected = null) {
  const meta = await decodeFileProbe(filePath);
  assertDimensions(meta, expected);
}
