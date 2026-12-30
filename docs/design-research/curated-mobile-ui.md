# Curated Mobile-First UI/UX Reference Catalog

> **Scope & Honesty Note:** This file tracks **real, verified mobile-first UI/UX patterns** researched for the **UPFSDA Pharmacy Counter QR** storefront (`pharmasoft.pages.dev`). It intentionally contains **only verified sources and concrete mobile anatomy** — no fabricated entries, no fake screenshot URLs, and no placeholder fluff. To add real visual captures from Mobbin / Refero / Dribbble / Codrops, drop PNG/JPG files into `docs/design-research/shots/` and reference them in the table below.

---

## Core Constraint: Mobile Counter-QR Reality
- **Primary viewport:** `360px – 420px` phone screen opened via iOS Camera / Android Lens in-app webview at a pharmacy billing counter.
- **Two real visitor intents:**
  1. **Patient / Buyer:** *"Is my medicine in stock? What is the price (PTC)? Where is the shop? Call button?"*
  2. **Drug Inspector:** *"Pharmacy Name, Form 20/21 Drug Licence No., Licensee, Premises Address, Appointed Pharmacist + Photo + UPPC No., Last Updated, PTR/PTC (Hospital)."*
- **Non-negotiables:**
  - Zero sideways-scrolling cramped tables on phones (card rows on mobile, table on wide screens).
  - Minimum `14px` (`0.875rem`) readable text everywhere (elderly patients + outdoor glare).
  - Clear visual separation between **Brand Name** (bold primary) and **Generic / Salt** (secondary muted).
  - Full Light + Dark mode parity & EN/HI bilingual parity.

---

## Curated Real-World Apps & Design Systems (Verified References)

| # | App / System | Source Category | Signature Mobile-First Pattern | How to Replicate for UPFSDA Pharmacy Storefront | Local Shot |
|---|---|---|---|---|---|
| 1 | **Tata 1mg** | Production Pharmacy App | Search-forward top header + high-frequency pill actions + collapsible accordions + strong **Brand vs. Salt** typography contrast + generic substitute green highlights | Make sticky medicine search the #1 above-the-fold focus; tuck compliance details into clean expandable cards or bottom sheet; bold Brand, subtle Salt | `shots/` (add) |
| 2 | **Apollo 24\|7** | Production Pharmacy App | Institutional clinical trust palette (clean white + calm blue), prominent *"Find Nearest Pharmacy"* omnichannel strip, one-tap action cards | Clean header badge (`Licensed Pharmacy` / `Verification Pending`), integrated Google Maps / Directions card, calm reassuring surfaces | `shots/` (add) |
| 3 | **Truemeds** | Production Pharmacy App | Inline comparison clarity & bottom-sheet info drawers; high-clarity pricing emphasis with soft green badges | Clear `PTR` vs. `PTC` side-by-side chips for Hospital pharmacies; tap medicine card to open bottom sheet with full manufacturer & salt details | `shots/` (add) |
| 4 | **Practo** | Telehealth / Hybrid App | Dual-intent symptom/medicine search, human-in-the-loop doctor/pharmacist headshot card | Pharmacist photo + UPPC registration rendered as a trustworthy human card right near the Call action | `shots/` (add) |
| 5 | **Alto Pharmacy** | Minimal Digital Pharmacy | Calming neutral canvas, generous whitespace, human-centric reassurance copy, modern consumer-app dashboard feel | Soft off-white/slate canvas, large readable card spacing, warm micro-copy instead of harsh regulatory form text | `shots/` (add) |
| 6 | **Shopify Dawn** | Mobile-First E-Commerce Reference | Zero-jQuery fast load, sticky bottom action bar, drawer-style filters, predictive thumb-reach search | Instant-load static storefront, sticky thumb-zone bottom bar (`Stock · Licence · Map · Call`), filter drawer instead of inline clutter | `shots/` (add) |
| 7 | **Material Design 3 (M3)** | Design System | Dynamic semantic color from single brand accent, bottom app bar, FAB, rounded tonal surfaces, bottom sheets | Generate crisp accessible surface/tint tokens per template; use tonal pill badges and mobile bottom sheets | `shots/` (add) |
| 8 | **Apple HIG** | Mobile UX Standard | Minimum `44×44pt` touch targets, smooth sheet modals, clean edge spacing, effortless readability | Enforce `>= 44px` tap targets on Call, Directions, Search, Filter chips, and Back actions | `shots/` (add) |
| 9 | **Radix UI Patterns** | Accessible Primitives | Focus-safe mobile dialogs, sheets, popovers, accordions | Accessible `aria-expanded` accordions for Licence / Form 20/21 / Hours details and clean keyboard/screen-reader semantics | `shots/` (add) |
| 10 | **QR Menu / Catalog Web Apps** | Counter QR UX Pattern | Zero-onboarding entry, smart hide/show sticky frosted search (`backdrop-filter: blur(12px)`), horizontal snap-scroll category pills with right-edge peek | Instant QR entry with zero login walls; sticky frosted search bar; horizontal snap-scroll status chips (`All · In Stock · Low · Out`) | `shots/` (add) |
| 11 | **Codrops Bento / Asymmetric Grids** | Editorial & Layout Lab | Full-width hero card followed by asymmetric `6/6` or `4/8` mobile tile splits | Modular mobile bento overview: `Hours` + `Updated` side-by-side compact tiles, full-width `Licence` tile, full-width `Map` tile | `shots/` (add) |
| 12 | **Codrops Snap-Scroll Carousels** | Mobile Real-Estate Pattern | `scroll-snap-type: x mandatory` horizontal card carousels saving vertical space | Swipeable info strip (`Licence · Pharmacist · Hours · Location`) on compact mobile templates | `shots/` (add) |
| 13 | **Codrops Frosted Depth Layers** | Surface & Motion Pattern | Translucent cards with `backdrop-filter`, delicate `1px` borders, soft layered shadows, subtle spring transitions | Elevated glass search bar overlapping hero edge; tactile tap feedback on medicine cards and action dock | `shots/` (add) |
| 14 | **SiteInspire / Siiimple Minimal Medical** | Curated Minimal Directories | Restrained neutral + single accent palette, crisp editorial serif/sans pairing, heavy whitespace | Dedicated minimal directory template for high-legibility inspection compliance | `shots/` (add) |

---

## Verified Reference URLs (Browse to Drop Screenshots into `shots/`)
- **Mobbin** (real production mobile app flows): https://mobbin.com
- **Refero** (searchable real UI patterns): https://refero.design
- **Codrops** (interactive CSS/grid/mobile demos): https://tympanus.net/codrops/
- **SiteInspire** (curated minimal web/mobile): https://www.siteinspire.com
- **Siiimple** (minimal light/medical): https://siiimple.com
- **Minimal Gallery**: https://minimal.gallery
- **Shopify Dawn** (mobile-first retail theme): https://themes.shopify.com/themes/dawn/styles/default
- **Material 3**: https://m3.material.io
- **Apple HIG**: https://developer.apple.com/design/human-interface-guidelines/

---

## Template Implementation Status (All 20 Listed Templates Built & Mobile-First)
### 8 FREE Templates
1. **Emerald Counter (`emerald-counter`)** — `CounterKiosk.tsx`
2. **Clinical Blue (`clinical-blue`)** — `ClinicalLedger.tsx`
3. **Sage Botanical (`sage-botanical`)** — `BentoTrust.tsx`
4. **Slate Minimal (`slate-minimal`)** — `ApothecaryReader.tsx`
5. **Aqua Care (`aqua-care`)** — `PulseTimeline.tsx`
6. **Warm Ivory (`warm-ivory`)** — `WarmDirectory.tsx`
7. **Indigo Trust (`indigo-trust`)** — `SidebarIndex.tsx`
8. **Forest Clean (`forest-clean`)** — `MarketShelf.tsx`

### 12 Paid Templates
9. **Ticket Stub (`amber-ticket`)** — `TicketStub.tsx` (perforated receipt + barcode header)
10. **Split Switcher (`cobalt-rail`)** — `SplitDrawer.tsx` (segmented `Stock | Licence | Map` tabs)
11. **Night Duty 24×7 (`midnight-duty`)** — `NightShift.tsx` (dark-first emergency chemist)
12. **Metro Board (`crimson-metro`)** — `MetroLine.tsx` (bold transit-board pricing)
13. **Botanical Card (`olive-herb`)** — `BotanicalCard.tsx` (double-bordered herbal frame)
14. **Compact Ledger (`graphite-grid`)** — `CompactDense.tsx` (high-density monospace lookup)
15. **Sunrise Care (`saffron-care`)** — `SunriseCare.tsx` (warm rounded welcome header)
16. **Aurora Glass (`aurora-glass`)** — `GlassFloat.tsx` (frosted translucent cards)
17. **Hospital Ward (`pearl-ward`)** — `HospitalWard.tsx` (`PTR | PTC | Maker` comparison block)
18. **Editorial Issue (`plum-editorial`)** — `MagazineCover.tsx` (oversized serif masthead)
19. **Ocean Deck (`ocean-deck`)** — `OceanDeck.tsx` (wave header + horizontal info deck)
20. **Swiss Mono (`carbon-mono`)** — `BoldMono.tsx` (sharp brutalist monospace grid)

> **Status:** All **20** templates (`8 FREE`, `12 Paid`) in `src/templates.ts` are separate mobile-first React/Solid components (`src/templates/`). Zero color-swap filler entries remain.
