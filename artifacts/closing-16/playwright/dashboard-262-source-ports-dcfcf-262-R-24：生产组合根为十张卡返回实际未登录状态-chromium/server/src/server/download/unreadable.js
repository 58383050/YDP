// 798/801：字节完整但无法识别为图像的取件结果——交接口径唯一处。
// 取件层（transfer/worker）把「临时字节在哪」挂到错误上，执行循环决定交给待确认还是丢弃。
// 来源只有两种形态：{ tempPath }（流式落盘的临时文件）或 { bytes }（缓冲取件）。
// 只有两类才可交人工判断：嗅探不是图像（头部即不可识别，与是否完整无关），
// 或解码失败且字节已被证明完整（响应声明长度且已收齐）；无法证明完整的解码失败仍按截断重试（1066）。
import fs from 'node:fs';
import { UNDECODABLE, NOT_IMAGE } from './size-admission.js';

export function markUnreadable(err, source, { complete }) {
  const eligible = err.code === UNDECODABLE && (err.message === NOT_IMAGE || complete);
  if (eligible) err.unreadable = source;
  return eligible;
}

export function discardUnreadable(source) {
  if (source.tempPath) fs.rmSync(source.tempPath, { force: true });
}
