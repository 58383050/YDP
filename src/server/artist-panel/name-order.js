import { spawn } from 'node:child_process';

// The browser consumes ranks from the server so every sort mode uses the same host ordering.
const windowsSort = `
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.Encoding]::UTF8
Add-Type -TypeDefinition @'
using System;
using System.Linq;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public static class FileNameOrder {
    [DllImport("shlwapi.dll", CharSet = CharSet.Unicode, ExactSpelling = true)]
    private static extern int StrCmpLogicalW(string left, string right);

    public static string Sort(string[] names) {
        var order = Enumerable.Range(0, names.Length)
            .OrderBy(index => names[index], Comparer<string>.Create(StrCmpLogicalW));
        return String.Join(",", order);
    }
}
'@
$names = [string[]](ConvertFrom-Json -InputObject ([Console]::In.ReadToEnd()))
[Console]::WriteLine([FileNameOrder]::Sort($names))
`;

function windowsIndices(names) {
  return new Promise((resolve, reject) => {
    const proc = spawn('powershell.exe', [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand',
      Buffer.from(windowsSort, 'utf16le').toString('base64'),
    ], { windowsHide: true, timeout: 15000 });
    let output = '';
    let errors = '';
    proc.stdout.setEncoding('utf8').on('data', (chunk) => { output += chunk; });
    proc.stderr.setEncoding('utf8').on('data', (chunk) => { errors += chunk; });
    proc.on('error', reject);
    proc.stdin.on('error', reject);
    proc.on('close', (code) => {
      if (code !== 0) reject(new Error(`Windows filename sort failed (${code}): ${errors.trim()}`));
      else resolve(output.trim().split(',').map(Number));
    });
    proc.stdin.end(JSON.stringify(names), 'utf8');
  });
}

// Non-Windows hosts have no Shell API. Preserve the existing localized natural order there.
const collators = ['en', 'ja', 'zh-Hans-u-co-pinyin'].map((locale) =>
  new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }));

function groupOf(name) {
  const first = /[\p{L}\p{N}]/u.exec(name.normalize('NFKC'))?.[0] ?? '';
  if (/\p{Script=Han}/u.test(first)) return 2;
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(first)) return 1;
  return 0;
}

function localizedIndices(names) {
  const groups = names.map(groupOf);
  return names.map((_, index) => index).sort((a, b) =>
    groups[a] - groups[b] || collators[groups[a]].compare(names[a], names[b]));
}

export function createNameOrder() {
  const windows = process.platform === 'win32';
  // One snapshot per route instance, including in-flight reads of the same names.
  // @state-holder panel-name-order — last host-ordered name snapshot and its rank promise.
  // 只有宿主排序助手的成功结果可长期缓存；进程内替代序是宿主不可用时的临时降级，
  // 解析后即失效，宿主恢复后同一名称序列必须重新按唯一权威口径排序（PF-116/GM-137）。
  let last;
  return async (rows) => {
    if (rows.length < 2) return rows.map((_, index) => index);
    const names = rows.map(({ name }) => String(name));
    const key = JSON.stringify(names);
    if (last?.key === key) return last.ranks;
    let usedFallback = false;
    const ranks = Promise.resolve()
      // 宿主排序助手（Windows Shell 自然序）不可用时（进程创建失败/超时），读取面仍须可用：
      // 退回本文件的进程内自然序，不让整个画师侧栏变成 500（F-08 全量门禁失败的根因）。
      .then(() => (windows ? windowsIndices(names) : localizedIndices(names)))
      .catch(() => {
        usedFallback = true;
        return localizedIndices(names);
      })
      .then((order) => {
        const byIndex = [];
        order.forEach((index, rank) => { byIndex[index] = rank; });
        return byIndex;
      })
      .catch((error) => {
        if (last?.ranks === ranks) last = undefined;
        throw error;
      });
    last = { key, ranks };
    // 替代序不得成为后续读取的权威快照：本次降级结果照常返回给当前请求，
    // 解析后清掉缓存，使下一次同名读取重新尝试宿主排序助手。
    ranks.then(
      () => { if (usedFallback && last?.ranks === ranks) last = undefined; },
      () => {},
    );
    return ranks;
  };
}
