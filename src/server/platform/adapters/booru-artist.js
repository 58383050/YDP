// R-07 只取精确名。只有空数组能证明查询无记录，近似项和异常结构都不能。
export function artistRecord(record, name, id) {
  const rows = record.ok && Array.isArray(record.body) ? record.body : [];
  const row = rows.find(item => item && String(item.name) === name);
  const recordId = id ?? (/^[1-9][0-9]*$/.test(row?.id) ? String(row.id) : null);
  const own = !row || String(row.id) === String(recordId);
  return { row, recordId, own };
}

export function artistLookup({ body, outcome }, name) {
  const rows = Array.isArray(body) ? body : null;
  const { row } = artistRecord({ ok: true, body }, name);
  return {
    ok: true, outcome,
    artist: row ? { id: String(row.id), name: row.name } : null,
    ...(rows?.length === 0 && { emptyListing: true }),
  };
}
