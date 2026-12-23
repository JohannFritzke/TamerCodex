// Minimal RFC 4180 parser and writer (MVGLTools writes compliant CSV, with quoted multi-line strings).
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let i = 0;
  if (text.charCodeAt(0) === 0xfeff) i = 1;
  for (; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// Turns an MVGLTools CSV into { columns: [{type, index}], rows: string[][] }.
// The header looks like "int32 0,empty 1,string2 2": type and column index.
export function parseMbeCsv(text) {
  const [header, ...rows] = parseCsv(text);
  const columns = header.map((h) => {
    const [type, index] = h.split(' ');
    return { type, index: Number(index) };
  });
  return { columns, rows };
}
