export function csv(rows: (string | number | null)[][], spreadsheet = false) {
  return rows.map((row) => row.map((value) => {
    let content = String(value ?? "");
    if (spreadsheet && typeof value === "string" && /^[\s]*[=+\-@\t\r\n]/.test(content)) content = "'" + content;
    return '"' + content.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n") + "\r\n";
}
