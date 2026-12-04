// 350—355/361/365 文本匹配唯一实现（方案 §8.9：`SM` 纯函数 + `pinyin-table.json` 数据文件）。
// 职责只有三件：拉丁大小写折叠、连续子串包含、中文显示名的拼音形式匹配（全拼／逐字首字母）。
// 匹配按「逐字读音集合」推进，不枚举多音字组合（§11 P7）；派生表示不落库、不写别名/账号、
// 不改身份数据（354/355 负向）。
//
// 数据文件：`pinyin-table.json`＝字→空格分隔读音（去声调、ü→v，多音字按数据源全部读音保留）。
// 来源登记见 `sources/SOURCE_RECORD.json` 的 `pinyin_dictionary` 节（MIT）。
import fs from 'node:fs';

const TABLE = JSON.parse(fs.readFileSync(new URL('./pinyin-table.json', import.meta.url), 'utf8'));

// 353：拉丁字母大小写折叠（同一折叠用于字段与关键词，不另建第二套比较）。
export function foldText(value) {
  return String(value ?? '').toLowerCase();
}

// 350/351：空格分隔多关键词（361 逐词 AND；跨字段由 matchesTerms 承载）。
export function splitTerms(query) {
  return foldText(query).trim().split(/\s+/).filter(Boolean);
}

function readingsOf(ch) {
  const row = TABLE[ch];
  return row == null ? null : row.split(' ');
}

// 单段匹配：从 name 的任一字符位置起，按读音集合推进到关键词耗尽。
// mode='full'＝每字取一个完整读音；mode='initials'＝每字取读音首字母。
// 无读音字符（拉丁字母/数字等）按字面小写逐字消费——拼音派生不改变非中文部分的匹配语义。
function matchFrom(chars, term, mode) {
  const memo = new Map();
  const step = (i, t) => {
    if (t === term.length) return true;
    if (i >= chars.length) return false;
    const key = `${i}:${t}`;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let ok = false;
    const readings = readingsOf(chars[i]);
    if (readings == null) {
      ok = term[t] === chars[i].toLowerCase() && step(i + 1, t + 1);
    } else if (mode === 'full') {
      for (const r of readings) {
        if (term.startsWith(r, t) && step(i + 1, t + r.length)) { ok = true; break; }
      }
    } else {
      for (const r of readings) {
        if (term[t] === r[0] && step(i + 1, t + 1)) { ok = true; break; }
      }
    }
    memo.set(key, ok);
    return ok;
  };
  for (let start = 0; start < chars.length; start += 1) {
    if (step(start, 0)) return true;
  }
  return false;
}

// 354/355：中文显示名的拼音形式匹配。名称中的空格不参与（「小 明」仍可被 xiaoming 命中），
// 只对真实中文读音字派生；无读音字按字面匹配（如实，不做范围缩减）。
export function pinyinMatches(name, term) {
  const folded = foldText(term);
  if (folded === '') return false;
  if (!/^[a-z0-9]+$/.test(folded)) return false; // 拼音形式只由拉丁字母/数字构成
  const chars = [...String(name ?? '').replace(/\s+/g, '')];
  if (chars.length === 0) return false;
  return matchFrom(chars, folded, 'full') || matchFrom(chars, folded, 'initials');
}

// 350/351/353/354/355：一个关键词命中任一合法字段。
// fields = { texts, pinyinNames }：texts＝普通连续包含（真实显示名、有效别名、已有合法账号）；
// pinyinNames＝**只放真实中文显示名称**——拼音派生只在这类字段生效（354/355 授权边界）。
// 字段类别由调用方保留传入，本函数不靠拼接字符串猜类别。
export function matchesTerm(fields, term) {
  const needle = foldText(term);
  if (needle === '') return true;
  for (const field of fields.texts) {
    const text = foldText(field);
    if (text !== '' && text.includes(needle)) return true;
  }
  for (const name of fields.pinyinNames) {
    if (pinyinMatches(name, needle)) return true;
  }
  return false;
}

// 361/365：多个空格分隔关键词逐词 AND；每个词可命中同一对象的**不同**合法字段（跨字段），
// 但不得跨对象拼接（调用方按对象传入自己的字段集）。
export function matchesTerms(fields, terms) {
  return terms.every((term) => matchesTerm(fields, term));
}
