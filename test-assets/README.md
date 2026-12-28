# Synthetic Test Assets

These files live in `test-assets/` (outside `public/`) so fake/specimen licence documents are **never deployed publicly** to `https://pharmasoft.pages.dev/`.

## Files
- `sample-form-20-21.png` — Clearly watermarked specimen Form 20 & Form 21 licence image for testing Step 3 local OCR cross-check.
- `sample-pharmacist-photo.png` — Placeholder passport photo for Step 3.
- `sample-distributor-bill.png` — Sample invoice image for testing Stock tab bill OCR import.
- `sample-stock-list.csv` — Sample medicine catalog for testing Stock tab CSV import.
- `sample-profile.json` — Matching field values to paste into Steps 1–3 so `sample-form-20-21.png` passes all checks.

## Matching Values
- **Pharmacy Name:** `Aarogya Care Medical Store`
- **Drug License Number:** `UP-LKO-2026-90123`
- **Form Type:** `Form 20 & 21`
- **License Valid Upto:** `2030-12-31`
- **Premises Address:** `Shop 12, Sector B, Hazratganj`
- **District:** `Lucknow`
- **Pincode:** `226001`
- **Pharmacist Name:** `Demo Test Pharmacist`
- **UPPC Reg. No.:** `UPPC-99104`
