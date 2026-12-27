# 6-Step Onboarding Flow (Saved for Later)

Reference flow for the UPFSDA pharmacy onboarding wizard (not yet implemented in `src/App.tsx`).

## Steps

1. **Shop basics**
   - Pharmacy / shop name (example captured: `shivam`).
2. **Address** (`/start/address`)
   - Map pin / `Use my location`
   - Shop / building / market
   - Sector / area
   - PIN code
   - City
3. **Drug licence** (`/start/licence`)
   - Required `Form 20` & `Form 21` uploads (`image/*,application/pdf`)
   - Form 20 & Form 21 licence numbers
   - `Valid till` date
   - Licence holder name
   - Optional shop signboard photo
4. **Pharmacists** (`/start/pharmacists`)
   - Photo, name
   - Qualification (`D.Pharm` / `B.Pharm` / `M.Pharm` / `Pharm.D`)
   - Council (default: `UP Pharmacy Council`)
   - Registration no.
   - Mobile number
   - Optional valid-till date
   - `Named on licence` checkbox
   - Status card actions: `Resend SMS` (replace with `$0` option below), `WhatsApp link`, `I have their permission`, `Edit`, `Add another pharmacist`
5. **Web address** (`/start/web`)
   - Slug availability check + suggestions (e.g., `-sec-18`, `-201301`, `-26`)
   - Short permanent QR link note
6. **Review** (`/start/review`)
   - Checklist cards with `Edit` links
   - `Weekly stock (Add after submitting)`
   - `I have their permission`
   - Responsibility attestation checkbox
   - `Submit for verification`

## `$0` Pharmacist Approval Options (No Paid SMS)

1. **WhatsApp deep-link (`wa.me`) — Recommended:** `https://wa.me/91<mobile>?text=...` opens the owner's own WhatsApp pre-filled with a message/link. Zero API keys, zero quota, zero cost.
2. **Pharmacist Google Sign-In / email link:** Free approval link via Apps Script `MailApp` (100/day free quota) or Google Sign-In identity check.
3. **Self-attestation checkbox:** Owner checks a declaration box confirming pharmacist consent. Zero messaging, instant go-live (weaker audit trail).
4. **Owner's own `sms:` URI:** Opens the owner's phone SMS app pre-filled (uses owner's own SIM SMS pack).

**Recommended combo:** `wa.me` deep-link (**1**) + self-attestation checkbox (**3**).

## Schema Impact When Implementing

Current `src/types.ts` stores flat `PharmacyInfo` (9 fields, 1 pharmacist) + `Stock_And_Pricing`. Adding this wizard requires:
- Extending `PharmacyInfo` / `Pharmacy_Info` (address/geo, Form 20/21 fields & uploads, signboard photo, slug)
- Supporting multiple pharmacists (either a new `Pharmacists` tab or JSON column) while staying backward-compatible with existing Sheets.
