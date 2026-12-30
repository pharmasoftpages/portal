import { createMemo, createSignal } from 'solid-js';
import './styles/picker.css';
import { CornerRibbon } from './CornerRibbon';
import { type Lang } from './i18n';
import { getStatusPermissions } from './registry';
import { StorefrontView } from './StorefrontView';
import { getTemplateById } from './templates';
import { type StorefrontViewMode } from './templates/shared';
import { type PharmacyInfo, type StockItem } from './types';

interface Props {
  lang: Lang;
  tplId: string;
  search: string;
  view?: StorefrontViewMode;
  onNavigateView?: (view: StorefrontViewMode) => void;
  info: PharmacyInfo;
  stock: StockItem[];
  slug: string;
  formatDate: (iso: string) => string;
  mapEmbedUrl: string;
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
  onSearchChange: (q: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onOpenPolicy: (doc: 'privacy' | 'terms') => void;
  onDispute: () => void;
}

export function TemplatePreviewPage(props: Props) {
  const [hidden, setHidden] = createSignal(false);
  const tpl = () => getTemplateById(props.tplId);

  const filteredStock = createMemo(() => {
    const q = props.search.trim().toLowerCase();
    if (!q) return props.stock;
    return props.stock.filter(
      (i) =>
        i.brand_name.toLowerCase().includes(q) ||
        i.generic_name.toLowerCase().includes(q) ||
        i.manufacturer_name.toLowerCase().includes(q),
    );
  });

  return (
    <div class="tpl-preview-only">
      <CornerRibbon
        label={props.lang === 'hi' ? 'प्रीव्यू' : 'PREVIEW'}
        ariaLabel={props.lang === 'hi' ? 'प्रीव्यू' : 'Preview'}
        variant="preview"
        hidden={hidden()}
        onPointerEnter={() => setHidden(true)}
        onPointerLeave={() => setHidden(false)}
        onPointerDown={() => setHidden(true)}
        onPointerUp={() => setHidden(false)}
        onPointerCancel={() => setHidden(false)}
        onTouchStart={() => setHidden(true)}
        onTouchEnd={() => setHidden(false)}
        onDragOver={() => setHidden(true)}
        onDragLeave={() => setHidden(false)}
      />

      <StorefrontView
        info={{ ...props.info, template_id: tpl().id }}
        stock={props.stock}
        filteredStock={filteredStock()}
        search={props.search}
        onSearch={props.onSearchChange}
        view={props.view}
        onNavigate={props.onNavigateView}
        perms={getStatusPermissions('active')}
        slug={props.slug}
        lang={props.lang}
        labels={props.labels}
        formatDate={props.formatDate}
        mapEmbedUrl={props.mapEmbedUrl}
        theme={props.theme}
        onToggleTheme={props.onToggleTheme}
        onToggleLang={props.onToggleLang}
        onOpenPolicy={props.onOpenPolicy}
        onDispute={props.onDispute}
      />
    </div>
  );
}
