export interface PharmacyInfo {
  pharmacy_name: string;
  pharmacy_type: 'Hospital' | 'Retail';
  license_number: string;
  license_form_type: string;
  license_valid_upto: string;
  licensee_name: string;
  store_phone: string;
  store_hours: string;
  premises_address: string;
  landmark: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  latitude: string;
  longitude: string;
  pharmacist_name: string;
  pharmacist_reg_no: string;
  pharmacist_valid_upto: string;
  pharmacist_photo_url: string;
  form_doc_checked: string;
  form_doc_note: string;
  csv_column_map?: string;
  template_id?: string;
  last_updated: string;
}

export interface StockItem {
  manufacturer_name: string;
  brand_name: string;
  generic_name: string;
  ptr: number;
  ptc: number;
  stock_status: string;
}

export type StockColumnKey = keyof StockItem;

export const STOCK_COLUMNS: { key: StockColumnKey; label: string }[] = [
  { key: 'manufacturer_name', label: 'Manufacturer' },
  { key: 'brand_name', label: 'Brand Name' },
  { key: 'generic_name', label: 'Generic / Salt' },
  { key: 'ptr', label: 'PTR (INR)' },
  { key: 'ptc', label: 'PTC (INR)' },
  { key: 'stock_status', label: 'Stock Status' },
];

export const MAX_DATA_URL_LENGTH = 48_000;
export const DEFAULT_SHEET_CACHE_TTL_MS = 60_000;

export const UP_DISTRICTS: readonly string[] = [
  'Agra', 'Aligarh', 'Ambedkar Nagar', 'Amethi', 'Amroha', 'Auraiya', 'Ayodhya', 'Azamgarh',
  'Baghpat', 'Bahraich', 'Ballia', 'Balrampur', 'Banda', 'Barabanki', 'Bareilly', 'Basti',
  'Bhadohi', 'Bijnor', 'Budaun', 'Bulandshahr', 'Chandauli', 'Chitrakoot', 'Deoria', 'Etah',
  'Etawah', 'Farrukhabad', 'Fatehpur', 'Firozabad', 'Gautam Buddha Nagar', 'Ghaziabad', 'Ghazipur',
  'Gonda', 'Gorakhpur', 'Hamirpur', 'Hapur', 'Hardoi', 'Hathras', 'Jalaun', 'Jaunpur', 'Jhansi',
  'Kannauj', 'Kanpur Dehat', 'Kanpur Nagar', 'Kasganj', 'Kaushambi', 'Kushinagar', 'Lakhimpur Kheri',
  'Lalitpur', 'Lucknow', 'Maharajganj', 'Mahoba', 'Mainpuri', 'Mathura', 'Mau', 'Meerut',
  'Mirzapur', 'Moradabad', 'Muzaffarnagar', 'Pilibhit', 'Pratapgarh', 'Prayagraj', 'Raebareli',
  'Rampur', 'Saharanpur', 'Sambhal', 'Sant Kabir Nagar', 'Shahjahanpur', 'Shamli', 'Shrawasti',
  'Siddharthnagar', 'Sitapur', 'Sonbhadra', 'Sultanpur', 'Unnao', 'Varanasi',
];

export function formatFullAddress(info: Partial<PharmacyInfo>): string {
  const parts = [
    info.premises_address?.trim(),
    info.landmark?.trim() ? `Near ${info.landmark.trim()}` : '',
    info.city?.trim(),
    info.district?.trim(),
    info.state?.trim() || (info.city || info.district || info.pincode ? 'Uttar Pradesh' : ''),
  ].filter(Boolean);
  const base = parts.join(', ');
  const pin = info.pincode?.trim();
  if (base && pin) return `${base} - ${pin}`;
  return base || pin || '';
}

export function buildGoogleMapsUrl(info: Partial<PharmacyInfo>): string {
  const lat = parseFloat(info.latitude ?? '');
  const lng = parseFloat(info.longitude ?? '');
  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
  }
  const addr = formatFullAddress(info);
  if (addr) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`;
  }
  return '';
}
