import type { PharmacyInfo, StockItem } from './types';
import { parseInr } from './utils.ts';

export const SPREADSHEET_TITLE = 'UPFSDA_Pharmacy_Portal';
export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const OPENID_SCOPE = 'openid';
export const EMAIL_SCOPE = 'email';
export const INFO_TAB = 'Pharmacy_Info';
export const STOCK_TAB = 'Stock_And_Pricing';

const INFO_KEYS: (keyof PharmacyInfo)[] = [
  'pharmacy_name',
  'pharmacy_type',
  'license_number',
  'license_form_type',
  'license_valid_upto',
  'licensee_name',
  'store_phone',
  'store_hours',
  'premises_address',
  'landmark',
  'city',
  'district',
  'state',
  'pincode',
  'latitude',
  'longitude',
  'pharmacist_name',
  'pharmacist_reg_no',
  'pharmacist_valid_upto',
  'pharmacist_photo_url',
  'form_doc_checked',
  'form_doc_note',
  'csv_column_map',
  'template_id',
  'last_updated',
];

export const STOCK_HEADERS = [
  'manufacturer_name',
  'brand_name',
  'generic_name',
  'ptr',
  'ptc',
  'stock_status',
];

export function serializePharmacyInfoRows(info: PharmacyInfo): string[][] {
  return [
    ['field_key', 'value'],
    ...INFO_KEYS.map((key) => [key, String(info[key] ?? '')]),
  ];
}

export function deserializePharmacyInfoRows(values: string[][] | undefined): PharmacyInfo {
  const map = new Map<string, string>();
  for (const row of values ?? []) {
    const key = (row[0] ?? '').trim().toLowerCase();
    if (key && key !== 'field_key') map.set(key, (row[1] ?? '').trim());
  }
  const typeRaw = (map.get('pharmacy_type') ?? 'Retail').toLowerCase();
  return {
    pharmacy_name: map.get('pharmacy_name') ?? '',
    pharmacy_type: typeRaw.includes('hospital') ? 'Hospital' : 'Retail',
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
    state: map.get('state') ?? 'Uttar Pradesh',
    pincode: map.get('pincode') ?? '',
    latitude: map.get('latitude') ?? '',
    longitude: map.get('longitude') ?? '',
    pharmacist_name: map.get('pharmacist_name') ?? '',
    pharmacist_reg_no: map.get('pharmacist_reg_no') ?? '',
    pharmacist_valid_upto: map.get('pharmacist_valid_upto') ?? '',
    pharmacist_photo_url: map.get('pharmacist_photo_url') ?? '',
    form_doc_checked: map.get('form_doc_checked') ?? '',
    form_doc_note: map.get('form_doc_note') ?? '',
    csv_column_map: map.get('csv_column_map') ?? '',
    template_id: map.get('template_id') ?? '',
    last_updated: map.get('last_updated') ?? '',
  };
}

export function serializeStockRows(items: StockItem[]): (string | number)[][] {
  return [
    STOCK_HEADERS,
    ...items.map((item) => [
      item.manufacturer_name,
      item.brand_name,
      item.generic_name,
      Number(item.ptr) || 0,
      Number(item.ptc) || 0,
      item.stock_status,
    ]),
  ];
}

export function deserializeStockRows(values: string[][] | undefined): StockItem[] {
  const rows = values ?? [];
  return rows
    .filter((r) => r.some((cell) => (cell ?? '').trim().length > 0))
    .filter((r, idx) => !(idx === 0 && (r[0] ?? '').toLowerCase().includes('manufacturer')))
    .map((r) => ({
      manufacturer_name: (r[0] ?? '').trim(),
      brand_name: (r[1] ?? '').trim(),
      generic_name: (r[2] ?? '').trim(),
      ptr: parseInr(r[3] ?? ''),
      ptc: parseInr(r[4] ?? ''),
      stock_status: (r[5] ?? '').trim() || 'In Stock',
    }));
}

export function buildCreateSpreadsheetPayload() {
  return {
    properties: { title: SPREADSHEET_TITLE },
    sheets: [
      { properties: { title: INFO_TAB, gridProperties: { rowCount: 40, columnCount: 4 } } },
      { properties: { title: STOCK_TAB, gridProperties: { rowCount: 5000, columnCount: 8 } } },
    ],
  };
}

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
  expires_in?: number;
}

interface GisTokenClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: GisTokenResponse) => void;
            error_callback?: (err: { type?: string; message?: string }) => void;
          }) => GisTokenClient;
          revoke?: (token: string, done: () => void) => void;
        };
      };
    };
  }
}

export function isGisLoaded(): boolean {
  return Boolean(window.google?.accounts?.oauth2?.initTokenClient);
}

export function requestGoogleAccessToken(
  clientId: string,
  prompt: 'consent' | 'select_account' | '' = 'select_account',
): Promise<{ accessToken: string; expiresAt: number }> {
  return new Promise((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2?.initTokenClient) {
      reject(new Error('Google Identity Services script has not loaded yet. Wait a second or disable blockers.'));
      return;
    }
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: `${DRIVE_FILE_SCOPE} ${OPENID_SCOPE} ${EMAIL_SCOPE}`,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Google sign-in failed.'));
          return;
        }
        const expiresInMs = (resp.expires_in ?? 3600) * 1000;
        resolve({ accessToken: resp.access_token, expiresAt: Date.now() + expiresInMs });
      },
      error_callback: (err) => {
        reject(new Error(err.message || `OAuth popup error: ${err.type ?? 'unknown'}`));
      },
    });
    client.requestAccessToken({ prompt });
  });
}

async function googleFetch(
  url: string,
  token: string,
  init: RequestInit = {},
  attempt = 0,
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  if (res.status === 429 && attempt < 3) {
    const delayMs = 800 * 2 ** attempt;
    await new Promise((r) => setTimeout(r, delayMs));
    return googleFetch(url, token, init, attempt + 1);
  }

  if (!res.ok) {
    let detail = '';
    try {
      const body = (await res.json()) as { error?: { message?: string } } | null;
      detail = body?.error?.message ?? '';
    } catch {
      detail = await res.text().catch(() => '');
    }
    const err = new Error(detail ? `Google API HTTP ${res.status}: ${detail}` : `Google API HTTP ${res.status}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }

  return res;
}

export async function findPortalSpreadsheet(token: string): Promise<{ id: string; name: string } | null> {
  const q = encodeURIComponent(
    `name='${SPREADSHEET_TITLE}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`,
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)&pageSize=5&orderBy=modifiedTime desc`;
  const res = await googleFetch(url, token);
  const data = (await res.json().catch(() => null)) as { files?: { id: string; name: string }[] } | null;
  return data?.files?.[0] ?? null;
}

export async function setPublicReaderPermission(token: string, fileId: string): Promise<void> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions?fields=id,role,type`;
  try {
    await googleFetch(url, token, {
      method: 'POST',
      body: JSON.stringify({ role: 'reader', type: 'anyone' }),
    });
  } catch (err) {
    const status = (err as Error & { status?: number }).status;
    const detail = err instanceof Error ? err.message : '';
    if (status === 403) {
      throw new Error(
        `Public link sharing blocked (HTTP 403). If this is a Google Workspace account, your admin must allow "Anyone with the link: Viewer", or use a personal Gmail account. Details: ${detail}`,
      );
    }
    throw err;
  }
}

export async function createPortalSpreadsheet(
  token: string,
  initialInfo: PharmacyInfo,
  initialStock: StockItem[],
): Promise<string> {
  const createRes = await googleFetch('https://sheets.googleapis.com/v4/spreadsheets', token, {
    method: 'POST',
    body: JSON.stringify(buildCreateSpreadsheetPayload()),
  });
  const created = (await createRes.json().catch(() => null)) as { spreadsheetId?: string } | null;
  const sheetId = created?.spreadsheetId;
  if (!sheetId) {
    throw new Error('Could not create spreadsheet. Please try again.');
  }

  await setPublicReaderPermission(token, sheetId);
  await savePortalData(token, sheetId, initialInfo, initialStock);
  return sheetId;
}

export async function loadPortalDataAuthenticated(
  token: string,
  sheetId: string,
): Promise<{ info: PharmacyInfo; stock: StockItem[] }> {
  const ranges = [
    encodeURIComponent(`${INFO_TAB}!A1:B30`),
    encodeURIComponent(`${STOCK_TAB}!A1:F5000`),
  ];
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchGet?ranges=${ranges.join('&ranges=')}`;
  const res = await googleFetch(url, token);
  const data = (await res.json().catch(() => null)) as { valueRanges?: { values?: string[][] }[] } | null;
  const infoValues = data?.valueRanges?.[0]?.values;
  const stockValues = data?.valueRanges?.[1]?.values;
  return {
    info: deserializePharmacyInfoRows(infoValues),
    stock: deserializeStockRows(stockValues),
  };
}

export async function savePortalData(
  token: string,
  sheetId: string,
  info: PharmacyInfo,
  stock: StockItem[],
): Promise<void> {
  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchClear`;
  await googleFetch(clearUrl, token, {
    method: 'POST',
    body: JSON.stringify({ ranges: [`${INFO_TAB}!A1:B30`, `${STOCK_TAB}!A1:F5000`] }),
  });

  const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchUpdate`;
  await googleFetch(updateUrl, token, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'RAW',
      data: [
        { range: `${INFO_TAB}!A1`, values: serializePharmacyInfoRows(info) },
        { range: `${STOCK_TAB}!A1`, values: serializeStockRows(stock) },
      ],
    }),
  });

  // Invalidate local public cache so switching to Public Viewer shows the fresh save immediately
  try {
    sessionStorage.removeItem(`upfsda_sheet_${sheetId}`);
  } catch {
    // ignore
  }
}

export async function checkPublicSharingStatus(token: string, fileId: string): Promise<boolean> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}/permissions?fields=permissions(type,role)`;
  const res = await googleFetch(url, token);
  const data = (await res.json().catch(() => null)) as { permissions?: { type?: string; role?: string }[] } | null;
  return Boolean(data?.permissions?.some((p) => p.type === 'anyone' && p.role === 'reader'));
}
