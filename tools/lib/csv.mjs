// RFC4180 风格 CSV 解析：支持带引号字段、字段内逗号/换行/双引号转义（""）、CRLF、UTF-8 BOM。
// 只做结构解析，不解释字段语义；错误集中返回，由调用方决定是否 FAIL。
export function parseCsv(input) {
  const text = String(input ?? '').replace(/^\uFEFF/, '');
  const rows = [];
  const errors = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  let closedQuote = false;
  let line = 1;
  let fieldStartLine = 1;

  const pushField = () => {
    row.push(field);
    field = '';
    closedQuote = false;
    fieldStartLine = line;
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
          continue;
        }
        inQuotes = false;
        closedQuote = true;
        continue;
      }
      if (ch === '\n') line += 1;
      field += ch;
      continue;
    }
    if (closedQuote) {
      if (ch === ',') {
        pushField();
        continue;
      }
      if (ch === '\r' || ch === '\n') {
        if (ch === '\r' && text[i + 1] === '\n') i += 1;
        pushRow();
        line += 1;
        continue;
      }
      errors.push(`第 ${line} 行引号闭合后出现非法字符「${ch}」`);
      field += ch;
      closedQuote = false;
      continue;
    }
    if (ch === '"') {
      if (field === '') {
        inQuotes = true;
        continue;
      }
      errors.push(`第 ${line} 行未加引号字段中出现引号`);
      field += ch;
      continue;
    }
    if (ch === ',') {
      pushField();
      continue;
    }
    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      pushRow();
      line += 1;
      continue;
    }
    field += ch;
  }
  if (inQuotes) errors.push(`第 ${fieldStartLine} 行起的引号未闭合`);
  if (field !== '' || row.length > 0 || closedQuote) pushRow();
  return { rows, errors };
}

// 表头 + 数据记录；全空行跳过（不改变数据行内容，只去掉纯空行）。
export function csvRecords(input) {
  const { rows, errors } = parseCsv(input);
  if (rows.length === 0) return { header: [], records: [], errors };
  const header = rows[0].map((h) => h.trim());
  const records = [];
  for (let i = 1; i < rows.length; i += 1) {
    const cells = rows[i];
    if (cells.every((c) => c.trim() === '')) continue;
    records.push({ rowNo: i + 1, cells });
  }
  return { header, records, errors };
}
