import { type Lang } from '../i18n';
import { type StatusPermissions } from '../registry';
import { type PharmacyInfo, type StockItem } from '../types';

export interface StorefrontTemplateProps {
  info: PharmacyInfo;
  stock: StockItem[];
  search: string;
  onSearch: (val: string) => void;
  perms: StatusPermissions;
  slug: string;
  lang: Lang;
  labels: {
    unverified: string;
    defaultPharmacy: string;
    pharmacySuffix: (t: 'Hospital' | 'Retail') => string;
    getDirections: string;
    drugLicense: string;
    pharmacist: string;
    licensee: string;
    licenseValidUpto: string;
    openingHours: string;
    updated: string;
    stockTitle: string;
    searchPlaceholder: string;
    emptyCatalog: string;
    colMedicine: string;
    colPtr: string;
    colPrice: string;
    colAvailability: string;
    noResults: string;
  };
  formatDate: (iso: string) => string;
  mapEmbedUrl: string;
}

export type StockStatusFilter = 'all' | 'in' | 'low' | 'out';

export function classifyStockStatus(status: string): Exclude<StockStatusFilter, 'all'> {
  const s = status.toLowerCase();
  if (s.includes('out')) return 'out';
  if (s.includes('low')) return 'low';
  return 'in';
}

export function formatRupee(val: number | string | null | undefined): string {
  if (val === null || val === undefined || val === '') return '—';
  const n = typeof val === 'number' ? val : Number(val);
  if (Number.isFinite(n) && n > 0) return `₹${n % 1 === 0 ? n.toFixed(0) : n.toFixed(2)}`;
  return String(val);
}

export function filterStockItems(
  stock: StockItem[],
  query: string,
  status: StockStatusFilter = 'all',
): StockItem[] {
  const q = query.trim().toLowerCase();
  return stock.filter((item) => {
    if (status !== 'all' && classifyStockStatus(item.stock_status) !== status) return false;
    if (!q) return true;
    return (
      item.brand_name.toLowerCase().includes(q) ||
      item.generic_name.toLowerCase().includes(q) ||
      item.manufacturer_name.toLowerCase().includes(q)
    );
  });
}

export function countStockStatuses(stock: StockItem[]) {
  let inCount = 0;
  let lowCount = 0;
  let outCount = 0;
  for (const item of stock) {
    const c = classifyStockStatus(item.stock_status);
    if (c === 'in') inCount++;
    else if (c === 'low') lowCount++;
    else outCount++;
  }
  return { all: stock.length, in: inCount, low: lowCount, out: outCount };
}
