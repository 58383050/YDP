// 图库位置与迁移页的展示纯函数（seq 517—520）：只把服务端事实翻成文字与请求体，不推断结果。
export const ROOTS = Object.freeze([
  { name: 'gallery', label: '图库目录' },
  { name: 'package', label: '包目录（mpkg）' },
]);

export const MODES = Object.freeze([
  { value: 'copy', label: '软件受控复制后切换' },
  { value: 'manual', label: '我已在 Windows 中准备好目标目录，核验后切换' },
]);

const STATES = Object.freeze({
  idle: '尚无迁移任务',
  copying: '正在复制',
  verifying: '正在核验',
  switching: '正在切换路径',
  blocked: '已停住，等待处理（路径未切换的部分仍使用原目录）',
  done: '迁移完成',
  failed: '迁移失败（路径未切换的部分仍使用原目录）',
});

const RISKS = Object.freeze({
  migration_source_unavailable: '原目录不可访问，无法核对',
  migration_target_unavailable: '目标目录不可用',
  migration_target_inside_source: '目标与现有目录或另一目标相同或互相嵌套',
  migration_roots_overlap: '图库目录与包目录实际指向同一处或互相嵌套',
  package_target_exists: '包目录中已有同名目标，不会覆盖',
  package_root_unavailable: '包目录不可访问',
  migration_target_incomplete: '目标缺少原目录中的内容',
  migration_permission_denied: '目录权限不足',
  migration_no_space: '目标磁盘剩余容量不足',
  migration_conflict: '目标存在同名但内容不同的项目，不会覆盖',
  migration_index_mismatch: '管理记录与目录中的文件不一致',
  migration_checkpoint_untrusted: '迁移检查点丢失或不可信',
  migration_device_mismatch: '目录所在磁盘或真实路径已变化',
  migration_state_inconsistent: '路径记录或已复制文件与检查点不一致',
  migration_path_unavailable: '复制中途目录或文件不可访问',
  migration_verify_failed: '复制后的文件校验不一致',
  migration_unsupported_entry: '原目录含链接等无法逐字节复制的项目',
  migration_already_running: '已有迁移任务正在执行',
  migration_target_required: '请填写目标目录的绝对路径',
  migration_failed: '迁移执行出错',
});

export const isRunning = (state) => ['copying', 'verifying', 'switching'].includes(state);
export const stateLabel = (state) => STATES[state] ?? state;
export const riskLabel = (code) => RISKS[code] ?? code;
export const rootLabel = (name) => ROOTS.find((root) => root.name === name)?.label ?? name;

// 只提交用户勾选的根；未勾选的根不出现在请求里。
export function selectedRoots(drafts) {
  return ROOTS.filter((root) => drafts[root.name].selected).map((root) => ({
    root: root.name,
    mode: drafts[root.name].mode,
    target: drafts[root.name].target.trim(),
  }));
}

export const modeLabel = (mode) => MODES.find((item) => item.value === mode)?.label ?? mode;

// 核查结果只对它实际核过的那组事实有效：两根任一当前目录、勾选、目标或方式改动
//（含请求在途期间，迟到的旧响应同样）即失效。
// entries＝[{ request, report }]；current＝页面上的真实当前目录 { gallery, package }。
export function currentChecks(entries, drafts, current) {
  return entries.filter(({ request, report }) => {
    const draft = drafts[request.root];
    return ROOTS.every(({ name }) => report.configured[name] === current[name])
      && draft.selected && draft.mode === request.mode && draft.target.trim() === request.target;
  });
}

export function checkLines(report) {
  const { files, space, index, conflicts } = report.checks;
  const lines = [
    `路径：${report.checks.path ? '可用' : '不可用'}`,
    `权限：${report.checks.path && report.checks.permissions ? '通过' : '未通过'}`,
  ];
  if (space) lines.push(`容量：需要 ${space.needed} B，可用 ${space.available} B`);
  if (files) lines.push(`文件：共 ${files.total}，目标已一致 ${files.identical}，缺少 ${files.pending}`);
  if (index) lines.push(`管理记录关联：${index.missing === 0 ? '逐项命中' : `${index.missing} 项未命中`}`);
  if (conflicts.length > 0) lines.push(`同名冲突：${conflicts.slice(0, 5).join('、')}`);
  return lines;
}

// 只显示实际完成数；手动模式没有复制进度。
export function progressLabel(item) {
  if (item.phase === 'switched') return '已切换';
  if (item.mode !== 'copy' || item.total === 0) return '等待核验与切换';
  return `已复制并校验 ${item.copied}/${item.total}`;
}
