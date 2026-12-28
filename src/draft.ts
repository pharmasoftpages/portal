import type { PharmacyInfo, StockItem } from './types.ts';

export const DRAFT_STORAGE_KEY = 'upfsda_portal_draft_v1';

export interface DraftVerifyState {
  code: string;
  status: 'pending' | 'verified' | 'expired' | 'not_found';
  verifiedAt?: number;
}

export interface PortalDraft {
  info: PharmacyInfo;
  stock: StockItem[];
  profileStep: 1 | 2 | 3 | 4;
  verifyState: DraftVerifyState | null;
  sheetId: string;
  updatedAt: number;
  photoOmitted?: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const DEFAULT_INFO_KEYS = new Set<keyof PharmacyInfo>([
  'pharmacy_type',
  'license_form_type',
  'state',
  'last_updated',
]);

export function hasDraftContent(info: Partial<PharmacyInfo>, stock: StockItem[]): boolean {
  if (stock.length > 0) return true;
  for (const [key, value] of Object.entries(info) as [keyof PharmacyInfo, string | undefined][]) {
    if (DEFAULT_INFO_KEYS.has(key)) continue;
    if (typeof value === 'string' && value.trim().length > 0) return true;
  }
  return false;
}

export function saveLocalDraft(
  storage: StorageLike,
  draft: PortalDraft,
): { saved: boolean; photoOmitted: boolean } {
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ ...draft, photoOmitted: false }));
    return { saved: true, photoOmitted: false };
  } catch {
    // Retry without large base64 photo if storage quota is exceeded
    try {
      const slim: PortalDraft = {
        ...draft,
        info: { ...draft.info, pharmacist_photo_url: '' },
        photoOmitted: true,
      };
      storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(slim));
      return { saved: true, photoOmitted: true };
    } catch {
      return { saved: false, photoOmitted: false };
    }
  }
}

export function loadLocalDraft(
  storage: StorageLike,
  emptyInfo: PharmacyInfo,
): PortalDraft | null {
  try {
    const raw = storage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PortalDraft>;
    if (!parsed || typeof parsed !== 'object') return null;

    const mergedInfo: PharmacyInfo = { ...emptyInfo };
    if (parsed.info && typeof parsed.info === 'object') {
      for (const key of Object.keys(emptyInfo) as (keyof PharmacyInfo)[]) {
        const val = (parsed.info as Partial<PharmacyInfo>)[key];
        if (typeof val === 'string') {
          if (key === 'pharmacy_type') {
            mergedInfo.pharmacy_type = val === 'Retail' ? 'Retail' : 'Hospital';
          } else {
            (mergedInfo as unknown as Record<string, string>)[key] = val;
          }
        }
      }
    }

    const stock = Array.isArray(parsed.stock) ? parsed.stock : [];
    const stepNum = Number(parsed.profileStep);
    const profileStep: 1 | 2 | 3 | 4 =
      stepNum === 2 || stepNum === 3 || stepNum === 4 ? stepNum : 1;

    let verifyState: DraftVerifyState | null = null;
    if (
      parsed.verifyState &&
      typeof parsed.verifyState === 'object' &&
      typeof parsed.verifyState.code === 'string' &&
      parsed.verifyState.code.length > 0 &&
      (parsed.verifyState.status === 'pending' ||
        parsed.verifyState.status === 'verified' ||
        parsed.verifyState.status === 'expired' ||
        parsed.verifyState.status === 'not_found')
    ) {
      verifyState = {
        code: parsed.verifyState.code,
        status: parsed.verifyState.status,
        verifiedAt:
          typeof parsed.verifyState.verifiedAt === 'number'
            ? parsed.verifyState.verifiedAt
            : undefined,
      };
    }

    const sheetId = typeof parsed.sheetId === 'string' ? parsed.sheetId : '';
    const updatedAt =
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? parsed.updatedAt
        : 0;

    return {
      info: mergedInfo,
      stock,
      profileStep,
      verifyState,
      sheetId,
      updatedAt,
      photoOmitted: Boolean(parsed.photoOmitted),
    };
  } catch {
    return null;
  }
}

export function clearLocalDraft(storage: StorageLike): void {
  try {
    storage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function shouldRestoreDraft(
  draft: PortalDraft | null,
  currentSheetId: string,
  remoteLastUpdatedIso?: string,
): boolean {
  if (!draft) return false;
  const meaningful =
    hasDraftContent(draft.info, draft.stock) ||
    draft.verifyState !== null ||
    draft.profileStep > 1;
  if (!meaningful) return false;

  // Never leak an existing Sheet's draft onto a different Sheet
  if (draft.sheetId && draft.sheetId !== currentSheetId) return false;

  if (remoteLastUpdatedIso) {
    const remoteTs = Date.parse(remoteLastUpdatedIso);
    if (Number.isFinite(remoteTs) && draft.updatedAt > 0 && draft.updatedAt < remoteTs) {
      return false;
    }
  }
  return true;
}
