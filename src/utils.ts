import type { PharmacyInfo, StockColumnKey, StockItem } from './types';

export function extractSheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{15,}$/.test(trimmed)) return trimmed;
  return '';
}

export function stripGvizJsonp(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  if (trimmed.startsWith('<')) {
    throw new Error('Google returned an HTML page (sheet may be private or rate-limited).');
  }
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Unexpected response format from Google Sheets gviz endpoint.');
  }
  return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
}

interface GvizCell {
  v?: string | number | boolean | null;
  f?: string;
}

interface GvizTable {
  cols?: { label?: string }[];
  rows?: { c?: (GvizCell | null)[] }[];
}

function cellToString(cell: GvizCell | null | undefined): string {
  if (!cell) return '';
  if (cell.f !== undefined && cell.f !== null) return String(cell.f).trim();
  if (cell.v === undefined || cell.v === null) return '';
  return String(cell.v).trim();
}

export function parseGvizRows(payload: Record<string, unknown>): string[][] {
  const table = payload.table as GvizTable | undefined;
  if (!table || !Array.isArray(table.rows)) return [];
  return table.rows.map((row) => (row.c ?? []).map(cellToString));
}

export function parsePharmacyInfoFromGviz(payload: Record<string, unknown>): PharmacyInfo {
  const rows = parseGvizRows(payload);
  const map = new Map<string, string>();
  for (const row of rows) {
    const key = (row[0] ?? '').toLowerCase().trim();
    const val = (row[1] ?? '').trim();
    if (key) map.set(key, val);
  }
  const rawType = (map.get('pharmacy_type') ?? 'Retail').toLowerCase();
  return {
    pharmacy_name: map.get('pharmacy_name') ?? 'Unnamed Pharmacy',
    pharmacy_type: rawType.includes('hospital') ? 'Hospital' : 'Retail',
    license_number: map.get('license_number') ?? '',
    license_form_type: map.get('license_form_type') ?? '',
    license_valid_upto: map.get('license_valid_upto') ?? '',
    licensee_name: map.get('licensee_name') ?? '',
    store_phone: map.get('store_phone') ?? '',
    store_hours: map.get('store_hours') ?? '',
    premises_address: map.get('premises_address') ?? '',
    landmark: map.get('landmark') ?? '',
    city: map.get('city') ?? '',
    district: map.get('district') ?? '',
    state: map.get('state') ?? '',
    pincode: map.get('pincode') ?? '',
    latitude: map.get('latitude') ?? '',
    longitude: map.get('longitude') ?? '',
    pharmacist_name: map.get('pharmacist_name') ?? '',
    pharmacist_reg_no: map.get('pharmacist_reg_no') ?? '',
    pharmacist_valid_upto: map.get('pharmacist_valid_upto') ?? '',
    pharmacist_photo_url: map.get('pharmacist_photo_url') ?? '',
    form_doc_checked: map.get('form_doc_checked') ?? '',
    form_doc_note: map.get('form_doc_note') ?? '',
    template_id: map.get('template_id') ?? '',
    last_updated: map.get('last_updated') ?? '',
  };
}

export function parseInr(raw: string): number {
  const match = raw.replace(/,/g, '').match(/-?\d+(?:\.\d+)?/);
  return match ? parseFloat(match[0]) : 0;
}

export function parseStockFromGviz(payload: Record<string, unknown>): StockItem[] {
  const rows = parseGvizRows(payload);
  return rows
    .filter((r) => r.some((cell) => cell.length > 0))
    .filter((r, idx) => !(idx === 0 && (r[0] ?? '').toLowerCase().includes('manufacturer')))
    .map((r) => ({
      manufacturer_name: r[0] ?? '',
      brand_name: r[1] ?? '',
      generic_name: r[2] ?? '',
      ptr: parseInr(r[3] ?? ''),
      ptc: parseInr(r[4] ?? ''),
      stock_status: r[5] ?? 'Unknown',
    }));
}

const HEADER_SYNONYMS: Record<StockColumnKey, string[]> = {
  manufacturer_name: ['manufacturer', 'manufacturer_name', 'mfg', 'company', 'make', 'marketer', 'mfr'],
  brand_name: ['brand', 'brand_name', 'item', 'item name', 'product', 'medicine', 'drug name', 'name'],
  generic_name: ['generic', 'generic_name', 'salt', 'salt composition', 'composition', 'molecule', 'active'],
  ptr: ['ptr', 'p.rate', 'prate', 'pur rate', 'purchase rate', 'wholesale', 'net rate'],
  ptc: ['ptc', 'mrp', 's.rate', 'srate', 'selling price', 'sale rate', 'consumer price', 'price'],
  stock_status: ['stock', 'stock_status', 'qty', 'quantity', 'bal', 'balance', 'closing', 'closing qty', 'status'],
};

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9. ]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function autoMapHeaders(headers: string[]): Record<StockColumnKey, number> {
  const result: Record<StockColumnKey, number> = {
    manufacturer_name: -1,
    brand_name: -1,
    generic_name: -1,
    ptr: -1,
    ptc: -1,
    stock_status: -1,
  };
  const used = new Set<number>();
  const normalized = headers.map(normalizeHeader);

  (Object.keys(HEADER_SYNONYMS) as StockColumnKey[]).forEach((field) => {
    const synonyms = HEADER_SYNONYMS[field];
    // Exact match pass first
    let idx = normalized.findIndex((h, i) => !used.has(i) && synonyms.includes(h));
    // Substring fallback pass
    if (idx === -1) {
      idx = normalized.findIndex(
        (h, i) => !used.has(i) && h.length > 0 && synonyms.some((s) => h.includes(s)),
      );
    }
    if (idx !== -1) {
      result[field] = idx;
      used.add(idx);
    }
  });

  return result;
}

export function mapCsvRows(rows: string[][], mapping: Record<StockColumnKey, number>): StockItem[] {
  return rows
    .map((row) => {
      const get = (key: StockColumnKey) => {
        const idx = mapping[key];
        return idx >= 0 && idx < row.length ? row[idx].trim() : '';
      };
      return {
        manufacturer_name: get('manufacturer_name'),
        brand_name: get('brand_name'),
        generic_name: get('generic_name'),
        ptr: parseInr(get('ptr')),
        ptc: parseInr(get('ptc')),
        stock_status: get('stock_status') || 'In Stock',
      };
    })
    .filter((item) => item.brand_name.length > 0 || item.generic_name.length > 0);
}
