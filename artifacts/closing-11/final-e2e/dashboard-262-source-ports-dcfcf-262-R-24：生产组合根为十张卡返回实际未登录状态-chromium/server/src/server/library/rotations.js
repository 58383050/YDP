// .rot 旋转角度边车读入唯一入口（REQ-D019-4）。
import fs from 'node:fs';
import { rotationSidecarOf } from './naming.js';

export function readRotationAngle(imageAbsPath) {
  try {
    const raw = fs.readFileSync(rotationSidecarOf(imageAbsPath), 'utf8').trim();
    const angle = Number(raw);
    return angle === 90 || angle === 180 || angle === 270 ? angle : 0;
  } catch {
    return 0;
  }
}
