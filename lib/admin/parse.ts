// Parsing helpers for pasted spreadsheet rows and CSV files (browser-safe).

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

const pad = (n: number) => String(n).padStart(2, "0");
const valid = (y: number, m: number, d: number) => {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
};
const fullYear = (y: number) => (y < 100 ? 2000 + y : y);

/**
 * Reads the date formats people type in spreadsheets and returns YYYY-MM-DD,
 * or null. Day comes before month (Sri Lankan style): 05/12/2026 = 5 December.
 *   2026-12-05 · 05/12/2026 · 5-12-26 · 5.12.2026 · 5 Dec 2026 · 05-Dec-2026 · Dec 5, 2026
 */
export function parseDate(input: string): string | null {
  const s = input.trim().replace(/,/g, " ").replace(/\s+/g, " ");
  if (!s) return null;
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) {
    const [y, mo, d] = [+m[1], +m[2], +m[3]];
    return valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/);
  if (m) {
    const [d, mo, y] = [+m[1], +m[2], fullYear(+m[3])];
    return valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  m = s.match(/^(\d{1,2})[-\s]([A-Za-z]{3,})[-\s](\d{2,4})$/);
  if (m) {
    const mo = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1;
    const [d, y] = [+m[1], fullYear(+m[3])];
    return mo && valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  m = s.match(/^([A-Za-z]{3,})\s(\d{1,2})\s(\d{2,4})$/);
  if (m) {
    const mo = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1;
    const [d, y] = [+m[2], fullYear(+m[3])];
    return mo && valid(y, mo, d) ? `${y}-${pad(mo)}-${pad(d)}` : null;
  }
  return null;
}

/** Splits pasted spreadsheet text into rows of cells (tab separated, or CSV). */
export function splitRows(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim());
  if (lines.length === 0) return [];
  const tabbed = lines.some((l) => l.includes("\t"));
  return lines.map((l) => (tabbed ? l.split("\t") : parseCsvLine(l)).map((c) => c.trim()));
}

/** One CSV line, with "quoted, values" support. */
export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === "," || ch === ";") {
      out.push(cur);
      cur = "";
    } else cur += ch;
  }
  out.push(cur);
  return out;
}

/** Whole number from "1,234,567" / "0012345", or null. */
export function parseInteger(s: string | undefined): number | null {
  if (s === undefined) return null;
  const clean = s.replace(/[,\s]/g, "");
  return /^\d+$/.test(clean) ? Number(clean) : null;
}
