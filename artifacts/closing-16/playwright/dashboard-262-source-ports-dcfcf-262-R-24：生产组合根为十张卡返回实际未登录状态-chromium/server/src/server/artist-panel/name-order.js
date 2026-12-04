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
  const orderOf = process.platform === 'win32' ? windowsIndices : localizedIndices;
  // One snapshot per route instance, including in-flight reads of the same names.
  // @state-holder panel-name-order — last full panel name snapshot and its rank promise.
  let last;
  return async (rows) => {
    if (rows.length < 2) return rows.map((_, index) => index);
    const names = rows.map(({ name }) => String(name));
    const key = JSON.stringify(names);
    if (last?.key === key) return last.ranks;
    const ranks = Promise.resolve(orderOf(names)).then((order) => {
      const byIndex = [];
      order.forEach((index, rank) => { byIndex[index] = rank; });
      return byIndex;
    }).catch((error) => {
      if (last.ranks === ranks) last = undefined;
      throw error;
    });
    last = { key, ranks };
    return ranks;
  };
}
