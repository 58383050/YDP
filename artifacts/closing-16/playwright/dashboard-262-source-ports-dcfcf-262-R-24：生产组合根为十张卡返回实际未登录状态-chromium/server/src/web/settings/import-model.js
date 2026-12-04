export function importControls({ state, file: previewFile }, selectedFile) {
  return {
    confirm: state === 'prepared' && selectedFile === previewFile,
    cancel: state === 'prepared' || state === 'queued',
    prepare: state !== 'queued' && state !== 'running',
  };
}

const LABELS = Object.freeze({
  idle: '',
  prepared: '请确认影响预览',
  queued: '等待后台任务结束',
  running: '正在导入',
  done: '导入完成',
  failed: '导入失败',
  cancelled: '导入已取消',
});

export function importStatusLabel(state) {
  return LABELS[state];
}
