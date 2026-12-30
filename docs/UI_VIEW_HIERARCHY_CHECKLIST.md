# Complete UI View Hierarchy & End-to-End Review Checklist

> Source of truth for reviewing **every route, layout, interactive state, element, and piece of text** in `/home/vishal/dev/FSDA` (`src/`).
> Check off each item across the **Review Matrix** below before signing off on any UI/CSS audit.

---

## 0. Mandatory Review Matrix (Apply to Every Checked View)

- **Viewports:** `360×800` (small Android) · `390×844` (standard mobile) · `412×915` (large Android) · `1280×800` (desktop)
- **Themes:** Light (`[data-theme="light"]`) · Dark (`[data-theme="dark"]`) · System auto-detect
- **Languages:** English (`en`) · Hindi (`hi`)
- **Scroll Coverage:** **Full-page** (top, every mid-scroll strip, bottom, and sticky headers/docks at mid-scroll) — never top-viewport only
- **Data States:** Empty (0 medicines, no photo, no map) · Populated (250+ medicines, long brand/salt names, photo, map embed, Hospital PTR + Retail) · Masked/Unverified (`maskSensitiveFields`, `blurPhoto`)
- **Authenticated Headless Default (Zero Tokens):** Always run `VITE_E2E_MOCK=1 npm run build` and serve `dist/` with `vite preview` for headless end-to-end verification of **all** authenticated owner tabs (`#profile?step=1..4`, `#stock`, `#qr`, `#templates`, `#designs`, `#template-preview`). Production builds omit `VITE_E2E_MOCK`, so `src/devFixture.ts` is tree-shaken out completely.
- **Visual Checks:** Zero horizontal overflow (`scrollWidth <= innerWidth`), zero text/ribbon/dock overlap, zero background bleed on sticky bars, proper padding symmetry, accessible contrast

---

## 1. Global Entry & Shell (`index.html`, `src/App.tsx`)

- [ ] `<html lang="en|hi" data-theme="light|dark">`
  - [ ] `<title>`: `PharmaSoft Pages — UPFSDA Pharmacy Directory & Counter QR`
  - [ ] Fonts loaded: `Manrope`, `Noto Sans Devanagari`
  - [ ] Theme/lang pre-hydration script runs without FOUC
- [ ] `<div id="root">`
  - [ ] **`<div class="app">`** (all views except `LandingPage` and `TemplatePreviewPage`)
    - [ ] `<header class="topbar no-print">`
      - [ ] `.brand` clickable button (`title`: `header.backHomeTitle`)
        - [ ] `.brand-badge` → `<BrandLogo size={24} />` (`svg` geometric `Ps+`)
        - [ ] `<h1>`: public pharmacy name (when `mode === 'public' && pharmacy_name`) OR `UPFSDA Pharmacy Directory`
        - [ ] `<p>`: `header.subtitle` (`· by pharmasoft.pages`)
      - [ ] `.header-actions`
        - [ ] `<nav class="tabs" aria-label={header.tabsAria}>` *(only when `owner && isSignedIn`)*
          - [ ] Tab `profile` (`header.tabProfile`)
          - [ ] Tab `stock` (`header.tabStock(n)`)
          - [ ] Tab `qr` (`header.tabQr`)
          - [ ] Tab `templates` (`डिज़ाइन` / `Designs`)
        - [ ] `<button class="btn lang-toggle">` (`header.langLabel`, `aria-label`: `header.langAria`)
        - [ ] `<button class="btn theme-toggle theme-icon-btn">` (Moon icon in light / Sun icon in dark, `aria-label` & `title`)
    - [ ] Global shared `<ContactFooter>` *(shown on owner portal, policy, dispute, delist — hidden on normal public storefront & preview)*
      - [ ] `footer.lp-footer.no-print`
      - [ ] Col 1: `<p class="lp-footer-desc">` (`footer.desc`)
      - [ ] Col 2: `<h4>` (`footer.colPortal`) · Home button/link (`footer.home`) · Optional `rightSlot` (`pub.ownerSignIn` / `footer.signIn`)
      - [ ] Col 3: `<h4>` (`footer.colCompliance`) · `#privacy` (`footer.privacy`) · `#terms` (`footer.terms`) · Optional Dispute button (`footer.dispute`)
      - [ ] Col 4: `<h4>` (`footer.colContact`) · WhatsApp link (`footer.whatsapp(num)`) · Email link (`pharmasoftpages@gmail.com`)
      - [ ] Bottom bar `.lp-footer-bottom`: `© 2026 pharmasoft.pages` · `footer.dataNote`

---

## 2. Complete Route Map (`src/router.ts`, `src/App.tsx`, `src/PolicyPage.tsx`, `src/DisputePage.tsx`)

- [ ] `/` — Landing Page (`LandingPage`)
- [ ] `/<slug>` or `/?u=<slug>` — Public Storefront (`StorefrontView`)
- [ ] `#profile?step=1` — Owner Step 1: Identity & Licence
- [ ] `#profile?step=2` — Owner Step 2: Location & Map
- [ ] `#profile?step=3` — Owner Step 3: Pharmacist & Photo
- [ ] `#profile?step=4` — Owner Step 4: Mobile Verify, Slug & Publish
- [ ] `#stock` (optional `?q=<search>`) — Owner Stock Import & Management
- [ ] `#qr` — Owner Custom Link & Counter QR Poster
- [ ] `#templates` (optional `?tier=all|free|paid`) — Owner Website Design Picker
- [ ] `#template-preview?tpl=<id>&device=desktop|mobile&q=<search>` — Full-page Template Preview
- [ ] `#privacy` / `#privacy.html` — Privacy Policy
- [ ] `#terms` / `#terms.html` — Terms of Service & Grievance Redressal
- [ ] `#dispute` (optional `?u=&sheetId=&license=`) — Report / Dispute Listing
- [ ] `#delist` — Delist Pharmacy Confirmation *(signed-in only)*

---

## 3. Landing Page (`/` — `src/LandingPage.tsx`, `src/styles/landing.css`)

- [ ] **Header `.lp-nav`**
  - [ ] `.lp-brand` (`FSDA Pharmacy pages` / `by pharmasoft.pages` / `pharmasoft.pages द्वारा`) — **no icon**
  - [ ] `.lp-nav-links`: `#checklist` · `#the-order` · `#qr-poster` · `#weekly-stock` · `#compare` · `#faq`
  - [ ] `.lp-nav-tools`: Language chip · Theme icon button (Moon/Sun) · Primary CTA (`nav.cta` / `nav.ctaBusy`)
- [ ] **Hero Section `#top.lp2-hero`**
  - [ ] `.lp2-eyebrow` · `<h1 class="lp2-title">` · `<p class="lp2-sub">`
  - [ ] Conditional alerts: `.lp-alert-error` (`errorMsg`) · `.lp-alert-ok` (`notice`)
  - [ ] `.lp2-claim-card`
    - [ ] Title (`hero.formTitle`) + segmented type toggle (`retail` / `hospital`)
    - [ ] `.lp2-slug-bar`: `pharmasoft.pages.dev/` + live slug preview
    - [ ] Inputs: Shop name (`namePlaceholder`) · City (`cityPlaceholder`)
    - [ ] Full-width Primary CTA (`ctaPrimary` / `ctaBusy`)
    - [ ] `.lp-start-foot`: `existing` + `signIn` button
    - [ ] `.lp-legal-note`: `legalPrefix` + `termsLink` (`#terms`) + `and` + `privacyLink` (`#privacy`)
  - [ ] `.lp2-hero-visual` (Phone + QR Showcase)
    - [ ] `.lp2-float-top` (`Weekly stock list live` / `साप्ताहिक स्टॉक सूची तैयार`)
    - [ ] `.lp2-float-mid` (`Licence & pharmacist visible` / `लाइसेंस और फ़ार्मासिस्ट दृश्य`)
    - [ ] `.lp2-qr-standee`: `UPFSDA QR` · `<SampleQr size={82} />` · `previewName` · `qrCaption`
    - [ ] `.lp2-phone`: notch · banner (`BrandLogo`, `previewName`, `previewCity`) · licence meta row · pharmacist row (`AK` avatar, sample) · stock list (`PTR + PTC` / `PTC`, rows with brand/generic/ptc/status pill) · footer URL (`previewUrl`)
    - [ ] `.lp2-float-bottom` (`Zero app install` / `कोई ऐप ज़रूरी नहीं`)
- [ ] **Trust Strip `.lp2-trust-bar`**
  - [ ] 5 `.lp2-trust-item` tiles (Globe, File, Qr, Shield, MapPin badges + title + sub)
- [ ] **Checklist Split `#checklist`**
  - [ ] Left: `.lp-kicker` · `<h2>` · `<p>` · numbered `.lp2-check-row` list · actions (Primary CTA + `#the-order` outline link)
  - [ ] Right `.lp2-doc-card`: tag (`hospitalTag`/`retailTag`) · `previewName` · `previewCity` · `.lp2-verified-pill` · 4 numbered `.lp2-doc-field` blocks (Licence, Pharmacist, Address, Counter URL) · `.lp-preview-table` (`colMed`, optional `colPtr`, `colPtc`, `colStatus`)
- [ ] **The Order `#the-order.lp-surface-band`**
  - [ ] Header (kicker, `<h2>`, `<p>`)
  - [ ] `.lp2-facts-strip` (4 `.lp2-fact-tile` label + value cards)
  - [ ] `.lp2-order-split`:
    - [ ] Left `.lp2-soft-card`: `order.notTitle` + check list (`notItems`)
    - [ ] Right `.lp2-soft-card-tint`: `who.kicker` · `who.title` · `.lp2-who-row` cards (`tag`, `title`, `desc`) · PDF link (`circular-upfsda.pdf`)
  - [ ] `.lp2-urgency-bar`: Shield badge · title + sub · Primary CTA + WhatsApp button
- [ ] **3-Step Flow `#steps`**
  - [ ] Header (kicker, `<h2>`, `<p>`)
  - [ ] `.lp2-steps-flow`: 3 `.lp2-step-node` cards (icon badge + connectors + `STEP n` + meta + `<h3>` + `<p>`)
  - [ ] Actions: `finalCta.cta` + WhatsApp button
- [ ] **Dark QR Poster Band `#qr-poster.lp2-dark-band`**
  - [ ] Left `.lp2-dark-copy`: amber kicker · `<h2>` · `<p>` · `.lp2-spec-pill` list · bright CTA + `#compare` ghost link
  - [ ] Right `.lp2-poster-gallery`: 3 `.lp2-poster-card` previews (`A4 / A5` light, `PNG` dark, `URL + QR` mint) each with `<SampleQr size={96} />` + `<strong>` + `<small>`
- [ ] **Weekly Stock Update `#weekly-stock`**
  - [ ] Header (kicker, `<h2>`, `<p>`)
  - [ ] Left `.lp2-method-list`: 3 `.lp2-method-row` items (Store, Upload, Camera icons + `<h3>` + `<p>`)
  - [ ] Right `.lp2-vis-panel`: `visTitle` · Retail column (`visRetailHead` + items) · Hospital column (`visHospitalHead` + items) · `.lp2-vis-note` (Lock icon + Google Sheet note)
- [ ] **Comparison Table `#compare.lp-surface-band`**
  - [ ] Header (kicker, `<h2>`, `<p>`)
  - [ ] `.lp2-compare-card` horizontal scroll wrapper + `.lp2-compare-table` (`headers`, highlighted `lp2-col-ours` column, `rows`)
- [ ] **Bilingual Callout `.lp2-bilingual-sec`**
  - [ ] `.lp2-bilingual-card`: kicker · `<h3>` · Primary CTA + language switch outline button · description `<p>`
- [ ] **2-Column FAQ `#faq.lp-surface-band`**
  - [ ] Left `.lp2-faq-intro`: kicker · `<h2>` · `<p>` · Primary CTA + WhatsApp button
  - [ ] Right `.lp-faq-list`: accordion `.lp-faq-item` buttons (`+`/`−`, `aria-expanded`, expandable `.lp-faq-a`)
- [ ] **Final CTA Banner `.lp2-final-sec`**
  - [ ] `.lp2-cta-banner`: `<h2>` · `<p>` · white CTA (`cta`/`ctaBusy`) + white-outline WhatsApp button
  - [ ] `.lp2-disclaimer`
- [ ] **`<ContactFooter>`** (Home scrolls top, `rightSlot` = `footer.signIn`)

---

## 4. Owner Portal (`src/App.tsx`, `src/styles/base.css`)

### 4.1 Global Owner Chrome & Alerts
- [ ] `.banner.error.no-print` (`errorMsg`)
- [ ] `.banner.ok.no-print` (`notice`)
- [ ] `.banner.warn.no-print` (`ownerPerms().ownerMessage`)
- [ ] Reset Card *(when `ownerPerms().requiresReset`)*: `actionBar.resetMsg` + `setupAgain`/`creating` button
- [ ] **Legacy Signed-Out Hero Fallback** *(when `!isSignedIn` inside dashboard)*: `<h2>`, `<p>`, CTA button, 3-step `.steps-grid`
- [ ] **Action Bar `.action-bar.no-print`** *(shown on `stock`, `qr`, `templates` — hidden on `profile`)*
  - [ ] Pharmacy name (or `defaultPharmacy`) · `unsaved` · `draftSaved`
  - [ ] Buttons: `enablePublicView` *(if `sharingWarning`)* · `saveDraft`/`saving` · `savePublish`/`publishing` · `signOut`

### 4.2 Profile Wizard (`#profile?step=1..4`)
- [ ] **Stepper `<nav class="wizard-stepper.no-print">`**: 4 `.wizard-step` buttons (`active` / `done` check SVG / number + label)
- [ ] **Step 1 (`?step=1`) — `.card`**
  - [ ] `<h3 class="section-title">` (`profile.s1Title`)
  - [ ] `pharmacy_name` text input
  - [ ] `pharmacy_type` select (`Hospital` / `Retail`)
  - [ ] `license_number` input + lock SVG (`LockIcon`) when locked + `.locked-note` (WhatsApp & Email icon buttons)
  - [ ] `license_form_type` select (`Form 20 & 21`, `Form 20`, `Form 21`, `Form 20B & 21B`)
  - [ ] `licensee_name` text input
  - [ ] `license_valid_upto` date input
  - [ ] Form 20/21 OCR file input + progress text (`checkingImg`) + `.banner.error` (`docCheckError`) + `.doc-check-panel` (`ok`/`warn`, check/cross list for license, reg, name, form types) + `lastCheck` fallback
  - [ ] `.wizard-nav`: `stepOf(1)` + Next button (`ArrowRight`)
- [ ] **Step 2 (`?step=2`) — `.card`**
  - [ ] `<h3 class="section-title">` (`profile.s2Title`)
  - [ ] `premises_address` text input
  - [ ] `district` text input with `<datalist id="up-districts-list">` (all 75 UP districts)
  - [ ] `pincode` numeric input (6 digits)
  - [ ] `store_hours` text input
  - [ ] **`<MapPicker>`** (`src/MapPicker.tsx`)
    - [ ] `.map-picker-actions`: `useMyLocation`/`locating` · `findAddress`/`searching` · conditional `clearPin` + `openGmaps`
    - [ ] `.map-picker-canvas` (Leaflet map + draggable teal SVG pin + OSM tiles)
    - [ ] `.map-picker-meta`: `clickToPin` OR `pinned lat, lng` + `dragHint` + `.map-picker-msg`
  - [ ] `.wizard-nav`: Back (`ArrowLeft`) + Next (`ArrowRight`)
- [ ] **Step 3 (`?step=3`) — `.card`**
  - [ ] `<h3 class="section-title">` (`profile.s3Title`)
  - [ ] `pharmacist_name` text input
  - [ ] `pharmacist_reg_no` input + lock SVG when locked + `.locked-note` (WhatsApp & Email icon buttons)
  - [ ] `store_phone` tel input
  - [ ] `passportPhoto` file input + `.thumb` image preview + Remove button
  - [ ] `.wizard-nav`: Back + Next
- [ ] **Step 4 (`?step=4`)**
  - [ ] **`<PharmacistVerifyCard>`** (`src/PharmacistVerifyCard.tsx`)
    - [ ] Title + subtitle (`subLive` / `subLocal`)
    - [ ] Mobile `tel` input + Generate/New Code/Wait button (cooldown)
    - [ ] Error banner (`.banner.error`)
    - [ ] Channel toggle buttons *(if Telegram configured)*: WhatsApp / Telegram
    - [ ] Status banner (`ok` / `error` / `warn`) + code `<code>`
    - [ ] QR `<img>` (`160×160`)
    - [ ] Instructions paragraph (WhatsApp or Telegram variant)
    - [ ] Action buttons: Share · Open · Copy Link / Copied · Check Status (live pending + cooldown)
  - [ ] Custom Link Card *(if `registryEnabled && !claimedUsername`)*: `qr.linkTitle` · `qr.chooseDesc` · live prefix label `pharmasoft.pages.dev/<slug>` · input
  - [ ] Action Card `.wizard-nav`: Back · `unlockHint` *(if unverified)* · Save Draft · Save & Publish (`btn.primary.lg`)

### 4.3 Stock Tab (`#stock`)
- [ ] **Import Card `.card`**
  - [ ] Title (`stock.importTitle`) + subtitle (`stock.importSub`)
  - [ ] File input (`.csv,.tsv,.xlsx,.xls,.ods,image/*`)
  - [ ] OCR progress banner (`.banner.warn`)
  - [ ] OCR review block: warning banner + editable `.table-wrap` (`brand_name`, `generic_name`, `manufacturer_name`, `ptr`, `ptc`, `stock_status`) + `addItems(n)` + Cancel
  - [ ] CSV/Excel column mapper: `.form-grid` selects (`STOCK_COLUMNS` + `skip`) + `importMedicines(n)` + Cancel
- [ ] **Medicines List Card `.card`**
  - [ ] Title (`stock.medicinesTitle(n)`)
  - [ ] Manual Add Form: `brand_name` (required) · `generic_name` · `manufacturer_name` · `ptr` · `ptc` · `stock_status` · `addMedicine` submit
  - [ ] `.table-wrap` table: columns (`colMedicine`, `colSalt`, `colManufacturer`, `colPtr`, `colPrice`, `colStock`, Remove button)
  - [ ] Empty state `<p class="muted center-state">` (`stock.empty`)

### 4.4 QR Poster Tab (`#qr`)
- [ ] **Custom Link Card `.card.no-print`** *(if `registryEnabled`)*
  - [ ] Title (`qr.linkTitle`)
  - [ ] Locked box `.locked-link-box` (`LockIcon` + `shareUrl` + `qr.lockedDesc`) **OR** Claim form (`qr.chooseDesc`, `autoFallback`, slug input, `claimLink`/`claiming` button)
  - [ ] Claiming progress bar `.progress-track > .progress-bar`
  - [ ] Publishing / Live / Timeout status lines
- [ ] **Publishing Wait Card `.publish-wait-card`** *(when `publishing` or `timeout`)*
  - [ ] Spinner (`.publish-spinner`) + `settingUpTitle` + `settingUpSub` **OR** timeout message + `checkAgain` button
- [ ] **Printable Poster Card `.card`** *(when `shareUrl && live`)*
  - [ ] `.poster`: `.pill` (`posterBadge`) · `<h2>` pharmacy name · licence line · address · QR `<img>` (`520px` generated) · `scanPrompt` · `.poster-url`
  - [ ] Action row `.no-print`: Copy Link · Open Live · Print Poster (`window.print()`) · Download PNG
- [ ] **Empty Prompt Card `.card.center-state`** *(when `!shareUrl`)*
- [ ] **Support Card `.card.support-card.no-print`** *(rendered at bottom of `profile`, `stock`, `qr`)*
  - [ ] Title (`support.title`) + description (`support.desc`) + WhatsApp icon button + Email icon button

### 4.5 Designs Tab (`#templates?tier=all|free|paid` — `src/TemplatePicker.tsx`, `src/styles/picker.css`)
- [ ] *Structural note:* In `src/App.tsx`, `<Show when={ownerTab() === 'templates'}>` currently sits right after `</Show>` closing `<Show when={isSignedIn()}>` — verify auth/rendering behavior on direct hash reload.
- [ ] **Picker Header `.tpl-picker-head`**
  - [ ] Title (`Choose Your Website Design` / `अपनी वेबसाइट का डिज़ाइन चुनें`) + subtitle
  - [ ] Tier filter `.tpl-filters` (`role="tablist"`): `All (20)` · `FREE (8)` · `Paid (12)`
- [ ] **Template Grid `.tpl-grid`** (20 `.tpl-card` items, `.selected` state)
  - [ ] Corner ribbon `.tpl-ribbon-free` (`FREE`) on 8 free templates
  - [ ] Price badge `.tpl-price-badge` (`₹499`–`₹899`) on 12 paid templates
  - [ ] Clickable wireframe preview `.tpl-mock` (5 styles: `banner`, `split`, `compact`, `editorial`, `modern`)
  - [ ] `.tpl-info`: `name`/`nameHi` + `.tpl-tag` + `.tpl-desc`
  - [ ] `.tpl-actions`: `Open Full Preview` button + (`Use This Design` / `Active Design` for FREE **OR** `Request Purchase` WA link + Email icon for Paid)

---

## 5. Template Preview Page (`#template-preview?tpl=<id>` — `src/TemplatePreviewPage.tsx`)

- [ ] `.tpl-preview-only` wrapper *(no app topbar, no `ContactFooter`)*
- [ ] `.tpl-corner-preview.no-print` ribbon (`PREVIEW` / `प्रीव्यू`) — hides on hover/pointer-down/touch/drag (`.is-hidden`)
- [ ] Embedded `<StorefrontView>` with `info.template_id = tpl().id`, real owner data, live search synced to `#template-preview?...&q=`
- [ ] Shared `.sf-micro-footer` (see Section 6.2)

---

## 6. Public Storefront & Shared Fallback (`src/App.tsx`, `src/StorefrontView.tsx`, `src/styles/storefront-shared.css`)

### 6.1 Public States (`src/App.tsx`)
- [ ] Loading card: `pub.loading`
- [ ] Error card: `.error-text` (`publicError`)
- [ ] Warning banner: `.banner.warn` (`publicPerms().publicMessage`)

### 6.2 Shared Storefront Footer (`StorefrontView.tsx`)
- [ ] `<footer class="sf-micro-footer no-print">` *(rendered below ALL 20 templates & fallback)*
  - [ ] `.sf-micro-links`: Privacy (`गोपनीयता`/`Privacy`) · Terms (`शर्तें`/`Terms`) · Report/Dispute (`आपत्ति दर्ज करें`/`Report / Dispute`) · Language chip (`EN`/`हिं`) · Theme icon button (Moon/Sun SVG)
  - [ ] `<p class="sf-micro-copy">`: `© 2026 pharmasoft.pages · जानकारी संबंधित फ़ार्मेसी द्वारा प्रदान की गई है` / EN equivalent

### 6.3 Generic Fallback Layouts (`StorefrontView.tsx` — 5 styles)
- [ ] `banner` (`.sf-banner-hero`, `.sf-banner-art` `CounterIllustration`, `.sf-subnav`, `.sf-body-split`, `MetaGrid`, `MapCard`, `StockSection`)
- [ ] `split` (`.sf-split-hero`, left identity + `PharmacistPortrait`, right map or art, `MetaGrid`, `StockSection`)
- [ ] `compact` (`.sf-compact-bar` with `MedicalCrossCrest`, `StockSection` on top, footer details + `MapCard`)
- [ ] `editorial` (`.sf-editorial-hero`, centered crest + badges + actions, `.sf-editorial-body`, `StockSection`)
- [ ] `modern` (`.sf-modern-hero`, overlapping `.sf-modern-float` search bar, `.sf-body-split`, `StockSection`)
- [ ] Shared fallback empty art (`EmptyShelfArt`) & sticky mobile bottom bar (`.pub-mobile-bar`: Stock, Directions, Call)

---

## 7. All 20 Bespoke Storefront Templates (`src/templates/*.tsx`)

> Every template below renders inside `<Suspense>` and **must** display: Pharmacy Name, Type, Unverified badge, Address, Drug Licence (+ Form Type & Valid Upto), Pharmacist Name (+ Reg No, Photo w/ blur support, Valid Upto), Licensee, Opening Hours, Last Updated, Call/Directions (hidden when masked), Search, Stock list (with PTR on Hospital), Empty/No-results states, Map embed, and the shared `.sf-micro-footer`.

### 7.1 Free Templates (8)

| # | Template ID | Component | CSS Module | Unique Structure / Interactive Elements to Check |
|---|---|---|---|---|
| 1 | `emerald-counter` | `CounterKiosk` | `counter-kiosk.css` | Hero (`ck-avatar`, `ck-hours`, `ck-quick-row`, mobile Licence button) · Sticky search + clear + horizontal chip tabs (`All`/`In`/`Low`/`Out`) · Stacked `.ck-med-card` list · Desktop sticky `.ck-sidebar` (`LicencePanel`) · Fixed mobile bottom `.ck-dock` (Stock, Licence, Map, Call) · Slide-up **Medicine Detail Sheet** (`ck-sheet`) · Slide-up **Licence & Inspector Sheet** (`ck-sheet-tall`) |
| 2 | `sage-botanical` | `BentoTrust` | `bento-trust.css` | Asymmetric Bento grid (`bt-tile-hero`, pair: `bt-tile-sage` pharmacist + `bt-tile-stat` big count, `bt-tile-lic` grid, `bt-tile-map`) · Search + clear + status chip tabs · Expandable `.bt-med-card` accordion rows (reveals Maker & PTR) · Floating mobile pill `.bt-dock` (Overview, Stock, Call) |
| 3 | `clinical-blue` | `ClinicalLedger` | `clinical-ledger.css` | Split header (`cl-header-main` + `cl-pharm-box`) · High-contrast inspector `.cl-audit-strip` · Optional `.cl-map-wrap` · Toolbar + search + status tabs · **Mobile card stack** (`<720px` `.cl-mobile-list`) vs **Desktop audit table** (`>=720px` `.cl-table-wrap`) |
| 4 | `slate-minimal` | `ApothecaryReader` | `apothecary-reader.css` | Editorial `.ar-header` (kicker, title, address, inline call/directions links) · Collapsible **Compliance Accordion** (`ar-acc-trigger` `aria-expanded`, `ar-licence-body` w/ photo, `<dl>`, map) · Large-type `.ar-catalog` search + clear button + `.ar-list` |
| 5 | `aqua-care` | `PulseTimeline` | `pulse-timeline.css` | Compact `.pt-hero` with pulse dot + circular `.pt-call-fab` + directions link · Horizontal snap-scroll `.pt-rail` facts strip · 3 clickable KPI counters (`.pt-kpi`: In/Low/Out) · Search · Timeline-accented `.pt-timeline` cards + `Show all` reset button + bottom map |
| 6 | `warm-ivory` | `WarmDirectory` | `warm-directory.css` | Centered heritage crest/photo `.wd-hero` + pill + buttons · 2×2 `.wd-facts` grid · Search + expandable `.wd-row` accordion items (reveals Maker & PTR) + bottom map |
| 7 | `indigo-trust` | `SidebarIndex` | `sidebar-index.css` | Split `.si-hero` (left copy/actions + right `.si-hero-meta`) · Search · Alphabetically sorted `.si-list` + **A–Z sticky jump rail** (`.si-az-rail`) + bottom map |
| 8 | `forest-clean` | `MarketShelf` | `market-shelf.css` | Compact `.ms-header` + `.ms-meta-strip` · Sticky rounded search + shelf filter pills (`.ms-pills`) · **2-column mobile product shelf grid** (`.ms-grid`) + `.ms-price-pill` + bottom map |

### 7.2 Paid Templates (12)

| # | Template ID | Component | CSS Module | Price | Unique Structure / Interactive Elements to Check |
|---|---|---|---|---|---|
| 9 | `amber-ticket` | `TicketStub` | `ticket-stub.css` | ₹499 | Perforated receipt `.ts-ticket` · Stamp + barcode graphic (`.ts-barcode`) · `.ts-tear` notches/dashes · Key-value compliance block · Collapsible **Show location map** toggle (`ts-more-btn`) · Slip-style `.ts-slip-list` |
| 10 | `cobalt-rail` | `SplitDrawer` | `split-drawer.css` | ₹499 | Compact top bar + Call pill · 3-way segmented tab switcher (`.sd-seg`: `Stock (n)` / `Licence` / `Map`) · Verify all **3 separate panes** independently (`sd-pane`, `sd-lic`, `sd-map-pane`) |
| 11 | `midnight-duty` | `NightShift` | `night-shift.css` | ₹599 | Dark-first high-contrast `.ns-shell` (check **both light & dark host themes!**) · Live pulse indicator · Dark frosted sticky `.ns-search-bar` · Emergency CTA row · Dark `.ns-card` list + bottom map |
| 12 | `crimson-metro` | `MetroLine` | `metro-line.css` | ₹499 | Transit-board `.ml-header` with bold top `.ml-stripe` · Red/black actions · Sticky search bar · Oversized price numerals `.ml-price` + status dot labels + bottom map |
| 13 | `olive-herb` | `BotanicalCard` | `botanical-card.css` | ₹599 | Double-bordered `.bc-frame > .bc-inner` · Facts grid · Search · `.bc-card` grid with pill-shaped generic salt tag (`.bc-salt-pill`) + bottom map |
| 14 | `graphite-grid` | `CompactDense` | `compact-dense.css` | ₹699 | Dense `.cd-head` (stacks vertically on mobile) · Inline search + count badge · Monospace tabular `.cd-row` list with status dot (`cd-dot`) + bottom map |
| 15 | `saffron-care` | `SunriseCare` | `sunrise-care.css` | ₹499 | Warm saffron `.sc-hero` + welcome `.sc-bubble` + chips · Inline `.sc-lic-line` strip · Search · Rounded `.sc-card` list + bottom map |
| 16 | `aurora-glass` | `GlassFloat` | `glass-float.css` | ₹799 | Gradient backdrop + translucent `.gf-glass` frosted cards (`gf-hero`, `gf-card`, `gf-empty`) · Verify backdrop blur readability in light & dark modes · Bottom map |
| 17 | `pearl-ward` | `HospitalWard` | `hospital-ward.css` | ₹699 | Clinical `.hw-head-band` + `.hw-badge-grid` · Search · Every `.hw-card` shows 3-column `.hw-compare` (**PTR / Price / Maker**) + bottom map |
| 18 | `plum-editorial` | `MagazineCover` | `magazine-cover.css` | ₹599 | Oversized serif `.mc-masthead` + top rule + `.mc-lead-grid` · Underline search · Refined `.mc-index` rows + bottom map |
| 19 | `ocean-deck` | `OceanDeck` | `ocean-deck.css` | ₹599 | Wave `.od-wave` hero · **Horizontal swipeable `.od-deck`** (`od-deck-card`, wide address card) · Search · `.od-item` list + bottom map |
| 20 | `carbon-mono` | `BoldMono` | `bold-mono.css` | ₹899 | Brutalist sharp-corner `.bm-shell` · Uppercase mono `.bm-grid-meta` · Emerald accent call button · Search · `.bm-row` grid + bottom map |

---

## 8. Legal, Dispute & Delist Pages (`src/PolicyPage.tsx`, `src/DisputePage.tsx`, `src/DelistPage.tsx`)

- [ ] **Privacy Policy (`#privacy`)**
  - [ ] Back button (`.spa-back-btn`)
  - [ ] Header: `Privacy Policy` / `गोपनीयता नीति` + Effective Date (`December 29, 2026 · PharmaSoft Pages`)
  - [ ] Intro paragraph + Sections **1 through 8** (EN & HI) with WhatsApp/Email links in section 8
  - [ ] Cross-link button `.policy-crosslink` → `Terms of Service`
- [ ] **Terms of Service (`#terms`)**
  - [ ] Back button
  - [ ] Header: `Terms of Service & Grievance Redressal` / `सेवा की शर्तें और शिकायत निवारण` + Effective Date
  - [ ] Intro paragraph + Sections **1 through 3** (EN & HI) with WhatsApp/Email links
  - [ ] Cross-link button → `Privacy Policy`
- [ ] **Dispute Page (`#dispute`)**
  - [ ] Back button
  - [ ] Header: `dispute.title` · `dispute.sub` · conditional `.spa-target-meta` (`listing`, `license`)
  - [ ] Form state: `reason` select (4 options) · `licenseNumber` input · `contact` required input · `note` textarea · error banner · `submit`/`sending` button · WhatsApp & Email secondary buttons
  - [ ] Submitted fallback state: `.banner.ok` + `returnToListing` button
- [ ] **Delist Page (`#delist`)**
  - [ ] Back button
  - [ ] Header: `delist.title(username)` *(check empty-username edge case!)* + `delist.sub`
  - [ ] Warning list `.spa-warning-list` (3 bullets)
  - [ ] Confirmation checkbox `.spa-checkbox`
  - [ ] Error banner + `btn.danger` (`confirmBtn`/`delisting`, disabled until checked) + Cancel button

---

## 9. Known Issues to Verify During Every Audit

- [ ] Direct hash `#designs` vs `#templates` routing check
- [ ] `/#delist` title when `username` is empty (`Delist “”?`)
- [ ] Numeric `stock_status` classification (`'0'` should not show green `In Stock`)
- [ ] Un-imported spreadsheet warning on `Save & Publish`
- [ ] `<Show when={ownerTab() === 'templates'}>` nesting inside `src/App.tsx` (placed after `isSignedIn()` close tag)
- [ ] `TemplatePicker` paid card overflow & `FREE` ribbon clearance at `360px`
- [ ] `StorefrontView` micro-footer clearance above fixed bottom docks (`.ck-dock`, `.bt-dock`, `.pub-mobile-bar`)
- [ ] All sticky search bars & headers when scrolled mid-page in **both** light and dark modes
