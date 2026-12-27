import fs from 'node:fs';

const path = 'artifacts/B03/fill.json';
const fill = JSON.parse(fs.readFileSync(path, 'utf8'));
fill.rows['479'].ev = 'tests/integration/b03/479-society-archive.test.mjs（6 例，含 F-04：无 P 行的可信 Y 社团作品归档/参与画师视图/社团视图同引一件；真实端点 GET /api/waterfall?societyId）';
fill.rows['1006'].ev = 'tests/unit/b03/1006-error-button-f13.test.mjs（5 例）；tests/integration/b03/1006-error-entry-real-chain.test.mjs（真实同一失败任务：行记录、F13 卡与打开动作同一 taskId）';
fs.writeFileSync(path, `${JSON.stringify(fill, null, 1)}\n`);
console.log('ok');
