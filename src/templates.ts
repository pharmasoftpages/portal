export type TemplateTier = 'free' | 'paid';
export type TemplateStyle = 'banner' | 'split' | 'compact' | 'editorial' | 'modern';

export interface TemplatePalette {
  primary: string;
  primaryDark: string;
  heroBg: string;
  heroText: string;
  accentSoft: string;
  surface: string;
  border: string;
  tableHead: string;
  tableHeadText: string;
  stripe: string;
  pageBg: string;
}

export interface StoreTemplate {
  id: string;
  name: string;
  nameHi: string;
  tier: TemplateTier;
  priceInr: number;
  style: TemplateStyle;
  tag: string;
  tagHi: string;
  desc: string;
  descHi: string;
  colors: TemplatePalette;
}

export const DEFAULT_TEMPLATE_ID = 'emerald-counter';

export const STORE_TEMPLATES: readonly StoreTemplate[] = [
  // ---- 8 FREE TEMPLATES ----
  {
    id: 'emerald-counter',
    name: 'Emerald Counter',
    nameHi: 'एमराल्ड काउंटर',
    tier: 'free',
    priceInr: 0,
    style: 'banner',
    tag: 'Classic',
    tagHi: 'क्लासिक',
    desc: 'Deep green hero banner, clean pharmacist card & striped stock table.',
    descHi: 'गहरा हरा बैनर, साफ़ फ़ार्मासिस्ट कार्ड और स्ट्राइप्ड स्टॉक टेबल।',
    colors: {
      primary: '#0f766e',
      primaryDark: '#0b5a54',
      heroBg: 'linear-gradient(135deg, #0b4f4a 0%, #0f766e 60%, #115e59 100%)',
      heroText: '#ffffff',
      accentSoft: '#e6f4f1',
      surface: '#ffffff',
      border: '#d5e3df',
      tableHead: '#0f766e',
      tableHeadText: '#ffffff',
      stripe: '#f3f9f7',
      pageBg: '#f6f9f8',
    },
  },
  {
    id: 'clinical-blue',
    name: 'Clinical Blue',
    nameHi: 'क्लिनिकल ब्लू',
    tier: 'free',
    priceInr: 0,
    style: 'split',
    tag: 'Hospital',
    tagHi: 'अस्पताल',
    desc: 'Crisp medical blue split header ideal for hospital & clinic pharmacies.',
    descHi: 'अस्पताल और क्लिनिक फ़ार्मेसी के लिए साफ़ मेडिकल ब्लू स्प्लिट हेडर।',
    colors: {
      primary: '#1d4ed8',
      primaryDark: '#1e40af',
      heroBg: 'linear-gradient(135deg, #1e3a8a 0%, #1d4ed8 100%)',
      heroText: '#ffffff',
      accentSoft: '#eff6ff',
      surface: '#ffffff',
      border: '#dbeafe',
      tableHead: '#1e40af',
      tableHeadText: '#ffffff',
      stripe: '#f5f9ff',
      pageBg: '#f4f7fc',
    },
  },
  {
    id: 'sage-botanical',
    name: 'Sage Botanical',
    nameHi: 'सेज बोटैनिकल',
    tier: 'free',
    priceInr: 0,
    style: 'banner',
    tag: 'Soft Green',
    tagHi: 'सॉफ्ट ग्रीन',
    desc: 'Warm herbal sage canvas with calm forest accents.',
    descHi: 'शांत हरे रंग और साफ़ स्टोरफ़्रंट लुक।',
    colors: {
      primary: '#2d6a4f',
      primaryDark: '#1b4332',
      heroBg: 'linear-gradient(135deg, #1b4332 0%, #2d6a4f 65%, #40916c 100%)',
      heroText: '#ffffff',
      accentSoft: '#ecf5f0',
      surface: '#ffffff',
      border: '#cfe2d8',
      tableHead: '#2d6a4f',
      tableHeadText: '#ffffff',
      stripe: '#f4faf6',
      pageBg: '#f2f7f3',
    },
  },
  {
    id: 'slate-minimal',
    name: 'Slate Minimal',
    nameHi: 'स्लेट मिनिमल',
    tier: 'free',
    priceInr: 0,
    style: 'compact',
    tag: 'Minimal',
    tagHi: 'मिनिमल',
    desc: 'Distraction-free slate layout focused on rapid medicine lookup.',
    descHi: 'तेज़ दवा खोज के लिए साफ़ और सरल स्लेट लेआउट।',
    colors: {
      primary: '#334155',
      primaryDark: '#1e293b',
      heroBg: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
      heroText: '#ffffff',
      accentSoft: '#f1f5f9',
      surface: '#ffffff',
      border: '#cbd5e1',
      tableHead: '#1e293b',
      tableHeadText: '#ffffff',
      stripe: '#f8fafc',
      pageBg: '#f4f6f8',
    },
  },
  {
    id: 'aqua-care',
    name: 'Aqua Care',
    nameHi: 'एक्वा केयर',
    tier: 'free',
    priceInr: 0,
    style: 'modern',
    tag: 'Fresh',
    tagHi: 'फ्रेश',
    desc: 'Bright cyan-teal care aesthetic built for high mobile readability.',
    descHi: 'मोबाइल पर साफ़ पठनीयता के लिए चमकीला सियान-टील डिज़ाइन।',
    colors: {
      primary: '#0e7490',
      primaryDark: '#155e75',
      heroBg: 'linear-gradient(135deg, #164e63 0%, #0891b2 100%)',
      heroText: '#ffffff',
      accentSoft: '#ecfeff',
      surface: '#ffffff',
      border: '#cffafe',
      tableHead: '#0e7490',
      tableHeadText: '#ffffff',
      stripe: '#f3fdff',
      pageBg: '#f2fafc',
    },
  },
  {
    id: 'warm-ivory',
    name: 'Warm Ivory',
    nameHi: 'वॉर्म आइवरी',
    tier: 'free',
    priceInr: 0,
    style: 'editorial',
    tag: 'Traditional',
    tagHi: 'पारंपरिक',
    desc: 'Inviting sand & terracotta palette suited for neighborhood chemists.',
    descHi: 'मोहल्ले के मेडिकल स्टोर के लिए गर्म आइवरी और टेराकोटा लुक।',
    colors: {
      primary: '#9a3412',
      primaryDark: '#7c2d12',
      heroBg: 'linear-gradient(135deg, #7c2d12 0%, #b45309 100%)',
      heroText: '#fffbeb',
      accentSoft: '#fff7ed',
      surface: '#ffffff',
      border: '#fed7aa',
      tableHead: '#9a3412',
      tableHeadText: '#ffffff',
      stripe: '#fffaf5',
      pageBg: '#faf6f0',
    },
  },
  {
    id: 'indigo-trust',
    name: 'Indigo Trust',
    nameHi: 'इंडिगो ट्रस्ट',
    tier: 'free',
    priceInr: 0,
    style: 'split',
    tag: 'Modern',
    tagHi: 'मॉडर्न',
    desc: 'Deep indigo professionalism with clear compliance metadata grid.',
    descHi: 'स्पष्ट लाइसेंस और फ़ार्मासिस्ट ग्रिड के साथ गहरा इंडिगो लुक।',
    colors: {
      primary: '#4338ca',
      primaryDark: '#3730a3',
      heroBg: 'linear-gradient(135deg, #312e81 0%, #4f46e5 100%)',
      heroText: '#ffffff',
      accentSoft: '#eef2ff',
      surface: '#ffffff',
      border: '#c7d2fe',
      tableHead: '#3730a3',
      tableHeadText: '#ffffff',
      stripe: '#f6f7ff',
      pageBg: '#f4f5fc',
    },
  },
  {
    id: 'forest-clean',
    name: 'Forest Clean',
    nameHi: 'फ़ॉरेस्ट क्लीन',
    tier: 'free',
    priceInr: 0,
    style: 'modern',
    tag: 'Storefront',
    tagHi: 'स्टोरफ़्रंट',
    desc: 'Balanced leaf-green header with crisp pharmacist & map focus.',
    descHi: 'लीफ-ग्रीन हेडर और मैप-फ़ोकस्ड स्टोरफ़्रंट।',
    colors: {
      primary: '#15803d',
      primaryDark: '#166534',
      heroBg: 'linear-gradient(135deg, #14532d 0%, #15803d 65%, #16a34a 100%)',
      heroText: '#ffffff',
      accentSoft: '#f0fdf4',
      surface: '#ffffff',
      border: '#bbf7d0',
      tableHead: '#166534',
      tableHeadText: '#ffffff',
      stripe: '#f5fef7',
      pageBg: '#f2f9f4',
    },
  },

  // ---- 12 DISTINCT PAID TEMPLATES (total: 20 bespoke mobile-first designs) ----
  {
    id: 'amber-ticket',
    name: 'Ticket Stub',
    nameHi: 'टिकट स्टब',
    tier: 'paid',
    priceInr: 499,
    style: 'compact',
    tag: 'Receipt',
    tagHi: 'रसीद',
    desc: 'Perforated pharmacy receipt layout with barcode header and slip-style stock rows.',
    descHi: 'बारकोड हेडर और रसीद-स्टाइल स्टॉक पंक्तियों वाला अनोखा लेआउट।',
    colors: { primary: '#b45309', primaryDark: '#92400e', heroBg: '#fffbeb', heroText: '#78350f', accentSoft: '#fef3c7', surface: '#fffdf7', border: '#fcd34d', tableHead: '#92400e', tableHeadText: '#ffffff', stripe: '#fffbeb', pageBg: '#f6f1e4' },
  },
  {
    id: 'cobalt-rail',
    name: 'Split Switcher',
    nameHi: 'स्प्लिट स्विचर',
    tier: 'paid',
    priceInr: 499,
    style: 'split',
    tag: 'App Tabs',
    tagHi: 'ऐप टैब',
    desc: 'Zero-clutter segmented tab switcher separating Stock, Licence & Map panes.',
    descHi: 'दवाएँ, लाइसेंस और नक्शा के लिए अलग-अलग साफ़ मोबाइल टैब।',
    colors: { primary: '#2563eb', primaryDark: '#1d4ed8', heroBg: '#1d4ed8', heroText: '#ffffff', accentSoft: '#dbeafe', surface: '#ffffff', border: '#bfdbfe', tableHead: '#1e40af', tableHeadText: '#ffffff', stripe: '#eff6ff', pageBg: '#f1f5fe' },
  },
  {
    id: 'midnight-duty',
    name: 'Night Duty 24×7',
    nameHi: 'नाइट ड्यूटी 24×7',
    tier: 'paid',
    priceInr: 599,
    style: 'modern',
    tag: 'Emergency',
    tagHi: 'इमरजेंसी',
    desc: 'Dark-first high-contrast design tailored for 24×7 and night-duty chemists.',
    descHi: '24×7 और नाइट ड्यूटी फ़ार्मेसी के लिए डार्क हाई-कंट्रास्ट डिज़ाइन।',
    colors: { primary: '#10b981', primaryDark: '#059669', heroBg: '#09090b', heroText: '#f4f4f5', accentSoft: '#064e3b', surface: '#18181b', border: '#27272a', tableHead: '#09090b', tableHeadText: '#6ee7b7', stripe: '#18181b', pageBg: '#09090b' },
  },
  {
    id: 'crimson-metro',
    name: 'Metro Board',
    nameHi: 'मेट्रो बोर्ड',
    tier: 'paid',
    priceInr: 499,
    style: 'compact',
    tag: 'Bold',
    tagHi: 'बोल्ड',
    desc: 'High-impact transit-board styling with oversized price numerals and crisp red rule.',
    descHi: 'बड़े प्राइस नंबर और शार्प रेड-ब्लैक ट्रांजिट बोर्ड स्टाइल।',
    colors: { primary: '#be123c', primaryDark: '#9f1239', heroBg: '#111827', heroText: '#ffffff', accentSoft: '#ffe4e6', surface: '#ffffff', border: '#111827', tableHead: '#be123c', tableHeadText: '#ffffff', stripe: '#fff1f2', pageBg: '#f8fafc' },
  },
  {
    id: 'olive-herb',
    name: 'Botanical Card',
    nameHi: 'बोटैनिकल कार्ड',
    tier: 'paid',
    priceInr: 599,
    style: 'editorial',
    tag: 'Ayush',
    tagHi: 'आयुष',
    desc: 'Double-bordered herbal card frame with pill-shaped generic salt tags.',
    descHi: 'डबल-बॉर्डर हर्बल फ़्रेम और पिल-स्टाइल साल्ट टैग।',
    colors: { primary: '#4d7c0f', primaryDark: '#3f6212', heroBg: '#f7fee7', heroText: '#1a2e05', accentSoft: '#ecfccb', surface: '#fefef9', border: '#bef264', tableHead: '#3f6212', tableHeadText: '#f7fee7', stripe: '#f7fee7', pageBg: '#f4f6ec' },
  },
  {
    id: 'graphite-grid',
    name: 'Compact Ledger',
    nameHi: 'कॉम्पैक्ट लेजर',
    tier: 'paid',
    priceInr: 699,
    style: 'compact',
    tag: 'Fast Lookup',
    tagHi: 'फ़ास्ट लुकअप',
    desc: 'Maximum medicine density per phone screen with monospace tabular pricing.',
    descHi: 'एक ही स्क्रीन पर ज़्यादा दवाएँ देखने के लिए कॉम्पैक्ट मोनोस्पेस लिस्ट।',
    colors: { primary: '#334155', primaryDark: '#0f172a', heroBg: '#0f172a', heroText: '#f8fafc', accentSoft: '#e2e8f0', surface: '#ffffff', border: '#cbd5e1', tableHead: '#1e293b', tableHeadText: '#f8fafc', stripe: '#f1f5f9', pageBg: '#eef2f6' },
  },
  {
    id: 'saffron-care',
    name: 'Sunrise Care',
    nameHi: 'सनराइज़ केयर',
    tier: 'paid',
    priceInr: 499,
    style: 'banner',
    tag: 'Family',
    tagHi: 'फ़ैमिली',
    desc: 'Warm saffron welcome banner with friendly rounded cards for family chemists.',
    descHi: 'फ़ैमिली केमिस्ट के लिए गर्म केसरिया स्वागत बैनर और राउंडेड कार्ड।',
    colors: { primary: '#ea580c', primaryDark: '#c2410c', heroBg: 'linear-gradient(135deg, #c2410c 0%, #f97316 100%)', heroText: '#fff7ed', accentSoft: '#ffedd5', surface: '#ffffff', border: '#fed7aa', tableHead: '#c2410c', tableHeadText: '#ffffff', stripe: '#fff7ed', pageBg: '#fdf6f0' },
  },
  {
    id: 'aurora-glass',
    name: 'Aurora Glass',
    nameHi: 'ऑरोरा ग्लास',
    tier: 'paid',
    priceInr: 799,
    style: 'modern',
    tag: 'Glass UI',
    tagHi: 'ग्लास UI',
    desc: 'Frosted translucent cards floating over a calm teal-violet mesh gradient.',
    descHi: 'टील-वायलेट ग्रेडिएंट पर फ़्रॉस्टेड ग्लास कार्ड्स वाला आधुनिक लुक।',
    colors: { primary: '#0d9488', primaryDark: '#0f766e', heroBg: 'linear-gradient(135deg, #0d9488 0%, #6366f1 100%)', heroText: '#ffffff', accentSoft: '#ccfbf1', surface: '#ffffff', border: '#99f6e4', tableHead: '#0f766e', tableHeadText: '#ffffff', stripe: '#f0fdfa', pageBg: '#edf6f9' },
  },
  {
    id: 'pearl-ward',
    name: 'Hospital Ward',
    nameHi: 'हॉस्पिटल वार्ड',
    tier: 'paid',
    priceInr: 699,
    style: 'split',
    tag: 'PTR / PTC',
    tagHi: 'PTR / PTC',
    desc: 'Side-by-side PTR, PTC & Manufacturer comparison block on every medicine card.',
    descHi: 'हर दवा कार्ड पर PTR, PTC और निर्माता की स्पष्ट तुलना।',
    colors: { primary: '#0369a1', primaryDark: '#075985', heroBg: '#0c4a6e', heroText: '#f0f9ff', accentSoft: '#e0f2fe', surface: '#ffffff', border: '#bae6fd', tableHead: '#0c4a6e', tableHeadText: '#ffffff', stripe: '#f0f9ff', pageBg: '#f0f6fa' },
  },
  {
    id: 'plum-editorial',
    name: 'Editorial Issue',
    nameHi: 'एडिटोरियल इश्यू',
    tier: 'paid',
    priceInr: 599,
    style: 'editorial',
    tag: 'Magazine',
    tagHi: 'मैगज़ीन',
    desc: 'Oversized serif masthead header with refined typographic index lines.',
    descHi: 'बड़ा सेरिफ़ मास्टहेड और शालीन टाइपोग्राफ़िक दवा इंडेक्स।',
    colors: { primary: '#7e22ce', primaryDark: '#6b21a8', heroBg: '#faf5ff', heroText: '#3b0764', accentSoft: '#f3e8ff', surface: '#ffffff', border: '#e9d5ff', tableHead: '#581c87', tableHeadText: '#ffffff', stripe: '#faf5ff', pageBg: '#f8f4fc' },
  },
  {
    id: 'ocean-deck',
    name: 'Ocean Deck',
    nameHi: 'ओशन डेक',
    tier: 'paid',
    priceInr: 599,
    style: 'banner',
    tag: 'Swipe Deck',
    tagHi: 'स्वाइप डेक',
    desc: 'Wave header paired with horizontal swipeable licence, pharmacist & hours deck.',
    descHi: 'वेव हेडर और स्वाइप होने वाला लाइसेंस, फ़ार्मासिस्ट और समय डेक।',
    colors: { primary: '#0284c7', primaryDark: '#0369a1', heroBg: 'linear-gradient(135deg, #075985 0%, #06b6d4 100%)', heroText: '#ffffff', accentSoft: '#e0f2fe', surface: '#ffffff', border: '#bae6fd', tableHead: '#075985', tableHeadText: '#ffffff', stripe: '#f0f9ff', pageBg: '#eef8fc' },
  },
  {
    id: 'carbon-mono',
    name: 'Swiss Mono',
    nameHi: 'स्विस मोनो',
    tier: 'paid',
    priceInr: 899,
    style: 'compact',
    tag: 'Architectural',
    tagHi: 'आर्किटेक्चरल',
    desc: 'Brutalist sharp-corner grid with bold emerald accent and monospace numerals.',
    descHi: 'शार्प बॉर्डर, एमराल्ड एक्सेंट और मोनोस्पेस अंकों वाला स्विस ग्रिड।',
    colors: { primary: '#059669', primaryDark: '#047857', heroBg: '#111111', heroText: '#ffffff', accentSoft: '#d1fae5', surface: '#ffffff', border: '#111111', tableHead: '#111111', tableHeadText: '#34d399', stripe: '#f4f4f5', pageBg: '#f4f4f5' },
  },
];

export function getTemplateById(id?: string | null): StoreTemplate {
  const clean = (id ?? '').trim().toLowerCase();
  const found = STORE_TEMPLATES.find((tpl) => tpl.id === clean);
  return found ?? STORE_TEMPLATES[0];
}

export function getTemplateCssVars(tpl: StoreTemplate): Record<string, string> {
  return {
    '--tpl-primary': tpl.colors.primary,
    '--tpl-primary-dark': tpl.colors.primaryDark,
    '--tpl-hero-bg': tpl.colors.heroBg,
    '--tpl-hero-text': tpl.colors.heroText,
    '--tpl-soft': tpl.colors.accentSoft,
    '--tpl-surface': tpl.colors.surface,
    '--tpl-border': tpl.colors.border,
    '--tpl-th-bg': tpl.colors.tableHead,
    '--tpl-th-text': tpl.colors.tableHeadText,
    '--tpl-stripe': tpl.colors.stripe,
    '--tpl-page-bg': tpl.colors.pageBg,
  };
}

export function titleCaseText(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return trimmed
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 2 && /^[a-zA-Z]+$/.test(word)) return word.toUpperCase();
      if (/^[A-Z0-9\-\/]+$/.test(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}
