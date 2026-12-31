import { Show } from 'solid-js';
import './styles/picker.css';
import { type Lang } from './i18n';
import { getStatusPermissions } from './registry';
import { StorefrontView } from './StorefrontView';
import { getTemplateById } from './templates';
import { type PharmacyInfo, type StockItem } from './types';

interface Props {
  lang: Lang;
  info: PharmacyInfo;
  stock: StockItem[];
  slug: string;
  shareUrl: string;
  theme: 'light' | 'dark';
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
  onBrowseDesigns: () => void;
  onFullPreview: (tplId: string) => void;
}

export function PageOverviewTab(props: Props) {
  const hi = () => props.lang === 'hi';
  const activeTpl = () => getTemplateById(props.info.template_id);
  const previewPerms = () => getStatusPermissions('active');

  return (
    <section class="card page-overview no-print">
      <div class="page-overview-head">
        <div>
          <h3 class="section-title" style={{ margin: '0 0 4px' }}>
            {hi() ? 'आपकी वेबसाइट' : 'Your Website'}
          </h3>
          <p class="muted" style={{ margin: 0 }}>
            {hi() ? 'सक्रिय डिज़ाइन:' : 'Active design:'}{' '}
            <strong>{hi() ? activeTpl().nameHi : activeTpl().name}</strong>{' '}
            <span class="page-tier-pill">
              {activeTpl().tier === 'free'
                ? 'FREE'
                : `₹${activeTpl().priceInr.toLocaleString('en-IN')}`}
            </span>
          </p>
        </div>

        <div class="row-inline" style={{ margin: 0 }}>
          <button type="button" class="btn primary" onClick={props.onBrowseDesigns}>
            {hi() ? 'डिज़ाइन मार्केटप्लेस देखें' : 'Browse Designs'}
          </button>
          <button
            type="button"
            class="btn"
            onClick={() => props.onFullPreview(activeTpl().id)}
          >
            {hi() ? 'पूरा प्रीव्यू' : 'Full Preview'}
          </button>
          <Show when={props.shareUrl}>
            <a class="btn" href={props.shareUrl} target="_blank" rel="noreferrer">
              {hi() ? 'लाइव साइट खोलें' : 'Open Live Site'}
            </a>
          </Show>
        </div>
      </div>

      <div class="page-partial-preview" aria-label={hi() ? 'लाइव वेबसाइट प्रीव्यू' : 'Live website preview'}>
        <div class="page-partial-preview-inner">
          <StorefrontView
            info={{ ...props.info, template_id: activeTpl().id }}
            stock={props.stock.slice(0, 6)}
            filteredStock={props.stock.slice(0, 6)}
            search=""
            onSearch={() => undefined}
            perms={previewPerms()}
            slug={props.slug || 'your-pharmacy'}
            lang={props.lang}
            labels={props.labels}
            formatDate={props.formatDate}
            mapEmbedUrl={props.mapEmbedUrl}
            theme={props.theme}
            view="home"
          />
        </div>
        <div class="page-partial-fade">
          <button
            type="button"
            class="btn primary"
            onClick={() => props.onFullPreview(activeTpl().id)}
          >
            {hi() ? 'पूरा प्रीव्यू खोलें' : 'Open Full Preview'}
          </button>
        </div>
      </div>
    </section>
  );
}
