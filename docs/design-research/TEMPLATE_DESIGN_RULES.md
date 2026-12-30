# Storefront Template Design Rules (Strict)

Every pharmacy storefront template in `src/templates/` MUST satisfy every rule in this document. No exceptions, no fallback compliance bands, and no bolted-on shared boxes.

---

## 1. Self-Contained Architecture (Zero Bolted-On Compliance Panels)
- **NO** external/shared wrapper components (like the removed `UpfsdaCompliance.tsx`) may ever be rendered below or beside a template in `src/StorefrontView.tsx`.
- Every template MUST integrate **all mandatory UPFSDA fields natively** inside its own layout, typography, colors, and card/section hierarchy.
- **NO duplicate disclosure cards:** Never display the same licence, pharmacist, or map details in two different sections on the same view.
- Use `getComplianceFields(props)` from `src/templates/shared.ts` for pure data derivation (masking, date formatting, address/map URL generation) — never for shared UI markup.

---

## 2. Mandatory UPFSDA Store Fields (11/11 Required)
Every template MUST render all 11 fields below inside its own design:

| # | Field (`props.info.*` / prop) | Masking / Visibility Rule |
|---|-------------------------------|---------------------------|
| 1 | `license_number` | Mask via `maskValue()` when `props.perms.maskSensitiveFields` is true. |
| 2 | `license_form_type` | Hide completely when `maskSensitiveFields` is true. |
| 3 | `license_valid_upto` | Format via `props.formatDate()`. Hide completely when `maskSensitiveFields` is true. |
| 4 | `licensee_name` | Title-case via `titleCaseText()`. Mask via `maskValue()` when `maskSensitiveFields` is true. |
| 5 | `pharmacist_name` | Title-case via `titleCaseText()`. |
| 6 | `pharmacist_reg_no` | Mask via `maskValue()` when `maskSensitiveFields` is true. |
| 7 | `pharmacist_photo_url` | Render `<img>` when present; apply `.blurred` class when `props.perms.blurPhoto` is true. |
| 8 | `pharmacist_valid_upto` | Format via `props.formatDate()`. Hide completely when `maskSensitiveFields` is true. |
| 9 | `store_hours` | Render when non-empty. |
| 10 | `last_updated` | Format via `props.formatDate()`. |
| 11 | `mapEmbedUrl` | Render `<iframe>` (`loading="lazy"`, `referrerpolicy="no-referrer-when-downgrade"`) and external directions link (`target="_blank" rel="noopener noreferrer"`) only when `!maskSensitiveFields && mapsUrl`. |

Additionally, always render:
- `pharmacy_name` (title-cased, fallback `props.labels.defaultPharmacy`)
- `pharmacy_type` suffix (`props.labels.pharmacySuffix(props.info.pharmacy_type)`)
- Verification status pill (`props.labels.unverified`)
- Full address (`formatFullAddress(props.info)`, masked if `maskSensitiveFields`)
- Call (`tel:...`) and Get Directions CTAs (hidden when `maskSensitiveFields`)

---

## 3. Mandatory Stock Item Fields
Every stock row/card rendered by a template MUST display:
- `brand_name`
- `generic_name`
- `manufacturer_name`
- `ptc` (formatted with `formatRupee(item.ptc)`)
- `ptr` (when `props.info.pharmacy_type === 'Hospital'`)
- `stock_status` (classified with `classifyStockStatus(item.stock_status)`)

Search input MUST match `brand_name`, `generic_name`, and `manufacturer_name` via `filterStockItems()`.

---

## 4. Mobile-First & Theme Parity
- Design for **`360px`–`390px` width first** (QR scans happen on phones).
- Support **both Light and Dark modes** (`:root[data-theme='dark']`). Never hardcode light-only or dark-only text/background colors that fail contrast.
- **No horizontal overflow** on mobile. Verify search inputs, tabs, chips, and price columns fit inside `390px`.
- Keep bottom content clear of any fixed/sticky bottom navigation bars (add matching bottom padding).
- Minimum font size floor: **`>= 0.875rem` (`14px`)** everywhere. Never use `10px`/`11px`/`12px` labels.

---

## 5. SPA Hash-Routing Safety
- **NEVER** use `<a href="#section-id">` for in-page navigation or scrolling. This overwrites `window.location.hash` and triggers the SPA router back to home.
- Always use `<button type="button" onClick={() => document.getElementById('...')?.scrollIntoView({ behavior: 'smooth' })}>`.
- Preserve preview isolation: `#template-preview?tpl=<id>` must render **only** the client storefront (plus the hover/touch-to-hide corner `PREVIEW` ribbon). No main-site header, footer, or toolbar.

---

## 6. Clean UI & Localization
- **Zero emojis or dingbat glyphs** (`✓`, `✕`, `↗`, etc.) anywhere in `src/`. Use clean inline SVGs (`aria-hidden="true"`).
- **100% bilingual (Hindi & English):** All user-facing labels must come from `props.labels` or `props.lang === 'hi' ? '...' : '...'`.
- **Distinct visual identity:** Every new template must have a genuinely distinct layout/structure (not a color swap of an existing template) and a unique CSS class prefix (e.g., `pt-`, `wd-`, `si-`).
- Scope template search input CSS explicitly (e.g., `.my-shell .my-search`) so global `input[type='search']` rules do not break padding.

---

## 7. Pre-Merge Verification Checklist
Before marking any new or edited template complete:
1. All **11 UPFSDA fields** verified present in template TSX source (and **no** `UpfsdaCompliance` / external wrapper used).
2. `brand_name`, `generic_name`, `manufacturer_name`, `ptc`, `ptr` (Hospital), and `stock_status` rendered.
3. Zero `<a href="#...">` hash links inside `src/templates/`.
4. Zero emojis/dingbats (excluding legal `©`).
5. All font sizes `>= 0.875rem`.
6. `npm test` passes.
7. `npm run build` (`tsc --noEmit && vite build`) passes cleanly.
8. Visually inspected on **`390×844`** in both Light and Dark modes (no clipping, overlap, or overflow).
