import { type Lang } from '../i18n';
import { maskValue, type StatusPermissions } from '../registry';
import { titleCaseText } from '../templates';
import { buildGoogleMapsUrl, formatFullAddress, type PharmacyInfo, type StockItem } from '../types';

export type StorefrontViewMode = 'home' | 'stock' | 'license';

export const HOME_STOCK_PREVIEW_LIMIT = 5;

export function getHomeStockSlice(stock: StockItem[], limit = HOME_STOCK_PREVIEW_LIMIT): StockItem[] {
  return stock.slice(0, limit);
}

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
  view?: StorefrontViewMode;
  onNavigate?: (view: StorefrontViewMode) => void;
}

export type StockStatusFilter = 'all' | 'in' | 'low' | 'out';

export function classifyStockStatus(status: string): Exclude<StockStatusFilter, 'all'> {
  const s = status.trim().toLowerCase();
  if (/out|unavail|nil|none|no\s*stock|समाप्त|उपलब्ध नहीं/.test(s)) return 'out';
  const numMatch = s.match(/^-?\d+(?:\.\d+)?/);
  if (numMatch && Number(numMatch[0]) <= 0 && !/[a-z]/.test(s.replace(/qty|nos?|pcs?|units?|strip|tab|cap/g, ''))) {
    return 'out';
  }
  if (/low|limited|few|कम/.test(s)) return 'low';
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

export function getComplianceFields(
  props: Pick<StorefrontTemplateProps, 'info' | 'perms' | 'formatDate'>,
) {
  const masked = props.perms.maskSensitiveFields;
  const info = props.info;
  const pharmacist = titleCaseText(info.pharmacist_name);
  const rawAddr = formatFullAddress(info);
  return {
    licNo: info.license_number.trim()
      ? masked
        ? maskValue(info.license_number)
        : info.license_number
      : '—',
    licForm: !masked && info.license_form_type.trim() ? info.license_form_type : '',
    licValid: !masked && info.license_valid_upto.trim() ? props.formatDate(info.license_valid_upto) : '',
    licensee: info.licensee_name.trim()
      ? masked
        ? maskValue(info.licensee_name)
        : titleCaseText(info.licensee_name)
      : '',
    pharmacist,
    pharmReg: info.pharmacist_reg_no.trim()
      ? masked
        ? maskValue(info.pharmacist_reg_no)
        : info.pharmacist_reg_no
      : '',
    pharmPhoto: info.pharmacist_photo_url.trim(),
    pharmValid: !masked && info.pharmacist_valid_upto.trim() ? props.formatDate(info.pharmacist_valid_upto) : '',
    hours: info.store_hours.trim(),
    updated: info.last_updated.trim() ? props.formatDate(info.last_updated) : '',
    address: rawAddr ? (masked ? maskValue(rawAddr) : titleCaseText(rawAddr)) : '',
    mapsUrl: buildGoogleMapsUrl(info),
  };
}
