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
