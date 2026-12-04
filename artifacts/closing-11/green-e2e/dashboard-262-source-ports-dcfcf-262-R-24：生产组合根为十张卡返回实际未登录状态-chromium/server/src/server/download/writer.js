// 正式原图落盘（716/R3）：只写来源原始字节，不转换格式；越界目标拒绝。
// 原图与 .rot 边车共用同一提交边界：先写临时原图与临时边车，先改名提交原图再提交/清理边车；
// 任一步失败不破坏已有正式原图与已有正式边车，也不留下无边车的半成品原图。
import fs from 'node:fs';
import path from 'node:path';
import { badRequest } from '../errors.js';
import { contentKeyOfBytes, contentKeyOfFile, createContentHash } from '../library/content-key.js';
import { rotationSidecarOf } from '../library/naming.js';

function isRotAngle(angle) {
  return angle === 90 || angle === 180 || angle === 270;
}

function tempSuffix() {
  return `${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function safeUnlink(file) {
  if (!file) return;
  try {
    fs.rmSync(file, { force: true });
  } catch {
    /* 清理失败不掩盖原始写入/提交错误 */
  }
}

function stageFile(targetPath, data) {
  try {
    fs.writeFileSync(targetPath, data);
    return targetPath;
  } catch (err) {
    safeUnlink(targetPath);
    throw err;
  }
}

function stageSidecar(abs, angle, suffix) {
  if (!isRotAngle(angle)) return null;
  return stageFile(`${rotationSidecarOf(abs)}.part-${suffix}`, String(angle));
}

function commitPair({ abs, tempPath, tempSidecar, angle }) {
  const sidecar = rotationSidecarOf(abs);
  const hadAbs = fs.existsSync(abs);
  try {
    fs.renameSync(tempPath, abs);
  } catch (err) {
    safeUnlink(tempSidecar);
    throw err;
  }
  try {
    if (isRotAngle(angle)) {
      fs.renameSync(tempSidecar, sidecar);
    } else {
      fs.rmSync(sidecar, { force: true });
    }
  } catch (err) {
    if (!hadAbs) safeUnlink(abs);
    safeUnlink(tempSidecar);
    throw err;
  }
}

// 目标路径守卫唯一处：字节写与流式写共用，越界一律拒绝。
function resolveTarget({ root, relPath }) {
  const rootAbs = path.resolve(root);
  const abs = path.resolve(rootAbs, relPath);
  if (abs !== rootAbs && !abs.startsWith(rootAbs + path.sep)) {
    throw badRequest('target_outside_library');
  }
  return { rootAbs, abs };
}

// 字节写与既有文件移入共用同一提交边界：stage 只负责把内容放进临时路径，提交与边车一处完成。
function placeAt({ root, relPath, angle, stage }) {
  const { rootAbs, abs } = resolveTarget({ root, relPath });
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const suffix = tempSuffix();
  const tempPath = `${abs}.part-${suffix}`;
  let tempSidecar = null;
  try {
    stage(tempPath);
    tempSidecar = stageSidecar(abs, angle, suffix);
    commitPair({ abs, tempPath, tempSidecar, angle });
  } catch (err) {
    safeUnlink(tempPath);
    safeUnlink(tempSidecar);
    throw err;
  }
  return { abs, fileRelPath: path.relative(rootAbs, abs).split(path.sep).join('/') };
}

export function writeOriginal({ root, relPath, bytes, angle = 0 }) {
  const { fileRelPath } = placeAt({ root, relPath, angle, stage: (tempPath) => fs.writeFileSync(tempPath, bytes) });
  return { fileRelPath, fileSize: bytes.length, contentKey: contentKeyOfBytes(bytes) };
}

// 802/798：人工确认的待确认图片按同一提交边界（含 .rot 边车）移入正式库；源文件由调用方清理。
export function placeFile({ root, relPath, sourcePath, angle = 0 }) {
  const { abs, fileRelPath } = placeAt({ root, relPath, angle, stage: (tempPath) => fs.copyFileSync(sourcePath, tempPath) });
  return { fileRelPath, fileSize: fs.statSync(abs).size, contentKey: contentKeyOfFile(abs) };
}

// 流式分块落盘：临时文件写满后与边车一起提交，中途失败不留半份文件。
export function createOriginalSink({ root, relPath, angle = 0 }) {
  const { rootAbs, abs } = resolveTarget({ root, relPath });
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  const suffix = tempSuffix();
  const tempPath = stageFile(`${abs}.part-${suffix}`, '');
  const stream = fs.createWriteStream(tempPath);
  const hash = createContentHash();
  let size = 0;
  let committed = false;
  return {
    tempPath,
    async write(chunk) {
      size += chunk.length;
      hash.update(chunk);
      if (stream.write(chunk)) return;
      await new Promise((resolve, reject) => {
        const onDrain = () => {
          cleanup();
          resolve();
        };
        const onError = (err) => {
          cleanup();
          reject(err);
        };
        const cleanup = () => {
          stream.off('drain', onDrain);
          stream.off('error', onError);
        };
        stream.on('drain', onDrain);
        stream.on('error', onError);
      });
    },
    async close() {
      await new Promise((resolve, reject) => {
        const onFinish = () => {
          stream.off('error', onError);
          resolve();
        };
        const onError = (err) => {
          stream.off('finish', onFinish);
          reject(err);
        };
        stream.once('finish', onFinish);
        stream.once('error', onError);
        stream.end();
      });
      return { fileSize: size, contentKey: hash.digest('hex') };
    },
    commit(meta) {
      const tempSidecar = stageSidecar(abs, angle, suffix);
      commitPair({ abs, tempPath, tempSidecar, angle });
      committed = true;
      return {
        fileRelPath: path.relative(rootAbs, abs).split(path.sep).join('/'),
        fileSize: meta.fileSize,
        contentKey: meta.contentKey,
      };
    },
    // 唯一的临时文件清理口（延迟提交未提交、取件失败、校验拒绝三处共用）。
    async discard() {
      if (committed) return;
      if (!stream.closed) {
        const drained = new Promise((resolve) => stream.once('close', resolve));
        stream.destroy();
        await drained;
      }
      fs.rmSync(tempPath, { force: true });
    },
  };
}
