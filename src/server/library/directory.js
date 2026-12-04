// 图库目录枚举的归处（571/572/574/593）：问题＝「图库根／画师目录下一层有哪些子目录」。
// 扫描编排与改名分组都消费本导出，两者各自独立存亡；枚举不写库、不读文件内容。
export function listSubdirs(fsOps, dir) {
  return subdirNames(fsOps.readdirSync(dir, { withFileTypes: true }));
}

export function subdirNames(entries) {
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}
