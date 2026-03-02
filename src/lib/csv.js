function escapeCsv(value) {
  const s = String(value ?? "");
  // wrap in quotes if it contains comma, quote, or newline
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(rows, headers) {
  // headers: [{ key, label }]
  const head = headers.map((h) => escapeCsv(h.label)).join(",");
  const body = rows
    .map((r) => headers.map((h) => escapeCsv(r[h.key])).join(","))
    .join("\n");
  return `${head}\n${body}`;
}

export function downloadTextFile(filename, text, mime = "text/plain") {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
