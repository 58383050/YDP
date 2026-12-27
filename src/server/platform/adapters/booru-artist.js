// R-07 只取精确名。只有空数组能证明查询无记录，近似项和异常结构都不能。
function positiveId(value) {
  return /^[1-9][0-9]*$/.test(value) ? String(value) : null;
}

export function artistRecord(record, name, id) {
  const rows = record.ok && Array.isArray(record.body) ? record.body : [];
  const row = rows.find(item => item && String(item.name) === name);
  const canonicalId = positiveId(row?.alias_id) ?? positiveId(row?.id);
  const recordId = id ?? canonicalId;
  const own = !row || canonicalId === String(recordId);
  return { row, recordId, own };
}

export function artistLookup({ body, outcome }, name) {
  const rows = Array.isArray(body) ? body : null;
  const { row, recordId } = artistRecord({ ok: true, body }, name);
  return {
    ok: true, outcome,
    artist: row ? { id: recordId ?? String(row.id), name: row.name } : null,
    ...(rows?.length === 0 && { emptyListing: true }),
  };
}

export function artistById(res, id) {
  if (!res.ok) return res;
  const rows = Array.isArray(res.body) ? res.body : [res.body];
  const matches = rows.filter(row => String(row?.id) === id && typeof row.name === 'string' && row.name.trim());
  return matches.length === 1 ? { ok: true, name: matches[0].name } : { ok: false, outcome: 'identity_mismatch' };
}
