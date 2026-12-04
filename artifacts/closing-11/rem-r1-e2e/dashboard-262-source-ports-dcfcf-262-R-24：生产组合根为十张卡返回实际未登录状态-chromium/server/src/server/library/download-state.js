// 736/GM-299：单张卡片的下载态唯一判定点——三态互斥，未下载有确定值，不以 null 兼表多义。
// 输入只读本地文件事实（present/owned），不碰外部。
export function downloadStateOf(file) {
  if (file == null) return 'not_downloaded';
  if (file.present === 0) return 'deleted';
  if (file.owned === 1) return 'downloaded';
  return 'not_downloaded';
}
