#!/usr/bin/env node
// 审核共用清单与审核报告的机检。
// 用法：
//   node tools/check-checklist.mjs <清单.md>                           校验模板未被手改（编号序列与 json 全等、待填列为空）
//   node tools/check-checklist.mjs <报告.md> --report [--batch B06]    校验报告填写完整、结论与反例表一致
// 判定逻辑在 tools/lib/check-report.mjs，本文件只做参数解析与打印。
import { resolve } from 'node:path';
import { inspect } from './lib/check-report.mjs';

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith('--'));
const isReport = args.includes('--report');
const getArg = (n) => {
  const i = args.indexOf(n);
  return i >= 0 ? args[i + 1] : null;
};
if (file == null) {
  console.error('usage: check-checklist.mjs <file.md> [--report] [--batch B06]');
  process.exit(2);
}
const batch = getArg('--batch');
const jsonArg = getArg('--json');

const r = inspect(resolve(process.cwd(), file), { report: isReport, jsonPath: jsonArg ? resolve(process.cwd(), jsonArg) : null });
const problems = [...r.problems];
if (batch && r.meta && r.meta.batch !== batch) problems.push(`批次不符：清单 ${r.meta.batch}，请求 ${batch}`);

if (problems.length > 0) {
  console.log(`FAIL ${file} problems=${problems.length}`);
  for (const p of problems.slice(0, 20)) console.log(`  - ${p}`);
  if (problems.length > 20) console.log(`  … 另有 ${problems.length - 20} 条`);
  process.exit(1);
}

if (isReport) {
  console.log(`PASS REPORT ${r.meta.batch} items=${r.counts.items} obligations=${r.counts.obligations} slots=${r.counts.slots} 未排除=${r.counts.notExcluded} 结论=${r.concl}`);
} else {
  console.log(`PASS CHECKLIST ${r.meta.batch} items=${r.counts.items} obligations=${r.counts.obligations} slots=${r.counts.slots}`);
}
