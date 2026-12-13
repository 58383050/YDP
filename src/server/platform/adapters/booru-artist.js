// R-07 只取精确名。只有空数组能证明查询无记录，近似项和异常结构都不能。
export function artistLookup({ body, outcome }, name) {
  const rows = Array.isArray(body) ? body : null;
  const row = rows?.find((item) => item && String(item.name) === String(name));
  return {
    ok: true, outcome,
    artist: row ? { id: String(row.id), name: row.name } : null,
    ...(rows?.length === 0 && { emptyListing: true }),
  };
}
