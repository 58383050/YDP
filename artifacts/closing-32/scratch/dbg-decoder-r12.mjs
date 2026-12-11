// 解码器边界核对（仅用于报告取证）：文本上下文与属性上下文的差异。
import { decodeEntities } from '../../../src/server/account-health/html-document.js';

const text = [
  ['semicolon', '&quot;'],
  ['upper', '&QUOT;'],
  ['mixed', '&QuOt;'],
  ['legacy', '&quot'],
  ['legacyAdjacent', '&nbspdenied'],
  ['legacySpace', '&nbsp denied'],
  ['numeric', '&#34;'],
  ['numericNoSemi', '&#34'],
  ['hex', '&#x22;'],
  ['double', '&amp;QUOT;'],
  ['notEntity', '&notit;'],
];
for (const [name, input] of text) {
  console.log(`text ${name.padEnd(16)} ${JSON.stringify(input)} -> ${JSON.stringify(decodeEntities(input))}`);
}
const attr = [
  ['semicolon', '&quot;'],
  ['legacyEnd', 'x&quot'],
  ['legacyAlnum', '&quotuser'],
  ['legacyEquals', '&amp=1'],
  ['legacySpace', '&nbsp denied'],
];
for (const [name, input] of attr) {
  console.log(`attr ${name.padEnd(16)} ${JSON.stringify(input)} -> ${JSON.stringify(decodeEntities(input, { inAttribute: true }))}`);
}
