/**
 * Single source of truth for the printable A4 QR poster and its 20 free templates.
 * Renders a crisp 150-DPI A4 PNG (1240 x 1754 px) used identically for
 * the on-screen preview, PNG download, and A4 print output.
 */
export interface A4PosterOptions {
  pharmacyName: string;
  shareUrl: string;
  qrDataUrl: string;
  scanPrompt: string;
  lang: 'en' | 'hi';
  templateId?: string;
  /** Optional downscale factor (e.g. 0.25) for fast marketplace thumbnails. */
  scale?: number;
}

export type QrFrameStyle =
  | 'rounded'
  | 'double'
  | 'minimal'
  | 'corner-marks'
  | 'header-band'
  | 'pill-border'
  | 'ticket'
  | 'arch'
  | 'grid-bg'
  | 'offset-card';

export interface QrPosterTemplate {
  id: string;
  name: string;
  nameHi: string;
  frame: QrFrameStyle;
  bg: string;
  cardBg: string;
  border: string;
  accent: string;
  accentSoft: string;
  accentSoftBorder: string;
  text: string;
  qrBoxBg: string;
  qrBoxBorder: string;
  adBg: string;
  adAccent: string;
  adText: string;
  adMuted: string;
  headerBandBg?: string;
  headerBandText?: string;
}

export const DEFAULT_QR_TEMPLATE_ID = 'classic-teal';

export const QR_TEMPLATES: readonly QrPosterTemplate[] = [
  {
    id: 'classic-teal',
    name: 'Classic Teal',
    nameHi: 'क्लासिक टील',
    frame: 'rounded',
    bg: '#ffffff',
    cardBg: '#ffffff',
    border: '#0f172a',
    accent: '#0f766e',
    accentSoft: '#f0fdfa',
    accentSoftBorder: '#99f6e4',
    text: '#0f172a',
    qrBoxBg: '#f8fafc',
    qrBoxBorder: '#cbd5e1',
    adBg: '#0f172a',
    adAccent: '#2dd4bf',
    adText: '#ffffff',
    adMuted: '#94a3b8',
  },
  {
    id: 'midnight-emerald',
    name: 'Midnight Emerald',
    nameHi: 'मिडनाइट एमरल्ड',
    frame: 'rounded',
    bg: '#06110e',
    cardBg: '#0d1f1a',
    border: '#1f4d40',
    accent: '#34d399',
    accentSoft: '#112e26',
    accentSoftBorder: '#2a6b59',
    text: '#f0fdf4',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#34d399',
    adBg: '#052e23',
    adAccent: '#6ee7b7',
    adText: '#ffffff',
    adMuted: '#a7f3d0',
  },
  {
    id: 'clinical-blue',
    name: 'Clinical Blue',
    nameHi: 'क्लिनिकल ब्लू',
    frame: 'header-band',
    bg: '#f1f5f9',
    cardBg: '#ffffff',
    border: '#cbd5e1',
    accent: '#1d4ed8',
    accentSoft: '#eff6ff',
    accentSoftBorder: '#bfdbfe',
    text: '#0f172a',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#93c5fd',
    adBg: '#1e3a8a',
    adAccent: '#93c5fd',
    adText: '#ffffff',
    adMuted: '#bfdbfe',
    headerBandBg: '#1d4ed8',
    headerBandText: '#ffffff',
  },
  {
    id: 'warm-sand',
    name: 'Warm Sand',
    nameHi: 'वॉर्म सैंड',
    frame: 'double',
    bg: '#faf6ef',
    cardBg: '#fffdf9',
    border: '#78350f',
    accent: '#b45309',
    accentSoft: '#fef3c7',
    accentSoftBorder: '#fcd34d',
    text: '#292524',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#d6d3d1',
    adBg: '#292524',
    adAccent: '#fbbf24',
    adText: '#fafaf9',
    adMuted: '#d6d3d1',
  },
  {
    id: 'obsidian-gold',
    name: 'Obsidian Gold',
    nameHi: 'ऑब्सीडियन गोल्ड',
    frame: 'double',
    bg: '#09090b',
    cardBg: '#121215',
    border: '#ca8a04',
    accent: '#eab308',
    accentSoft: '#1f1b0d',
    accentSoftBorder: '#a16207',
    text: '#fefce8',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#eab308',
    adBg: '#1c1917',
    adAccent: '#facc15',
    adText: '#ffffff',
    adMuted: '#a8a29e',
  },
  {
    id: 'minimal-slate',
    name: 'Minimal Slate',
    nameHi: 'मिनिमल स्लेट',
    frame: 'minimal',
    bg: '#ffffff',
    cardBg: '#ffffff',
    border: '#e2e8f0',
    accent: '#334155',
    accentSoft: '#f1f5f9',
    accentSoftBorder: '#cbd5e1',
    text: '#0f172a',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#e2e8f0',
    adBg: '#f8fafc',
    adAccent: '#0f172a',
    adText: '#0f172a',
    adMuted: '#475569',
  },
  {
    id: 'sage-botanical',
    name: 'Sage Botanical',
    nameHi: 'सेज बोटैनिकल',
    frame: 'arch',
    bg: '#eef4ef',
    cardBg: '#fbfdfb',
    border: '#3f6212',
    accent: '#15803d',
    accentSoft: '#dcfce7',
    accentSoftBorder: '#86efac',
    text: '#14532d',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#bbf7d0',
    adBg: '#14532d',
    adAccent: '#86efac',
    adText: '#ffffff',
    adMuted: '#bbf7d0',
  },
  {
    id: 'coral-pulse',
    name: 'Coral Pulse',
    nameHi: 'कोरल पल्स',
    frame: 'header-band',
    bg: '#fff7f5',
    cardBg: '#ffffff',
    border: '#fed7d7',
    accent: '#e11d48',
    accentSoft: '#fff1f2',
    accentSoftBorder: '#fecdd3',
    text: '#1f2937',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#fda4af',
    adBg: '#881337',
    adAccent: '#fda4af',
    adText: '#ffffff',
    adMuted: '#fecdd3',
    headerBandBg: '#e11d48',
    headerBandText: '#ffffff',
  },
  {
    id: 'blueprint-grid',
    name: 'Blueprint Grid',
    nameHi: 'ब्लूप्रिंट ग्रिड',
    frame: 'grid-bg',
    bg: '#eff6ff',
    cardBg: '#ffffff',
    border: '#1e40af',
    accent: '#1e40af',
    accentSoft: '#dbeafe',
    accentSoftBorder: '#93c5fd',
    text: '#0f172a',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#60a5fa',
    adBg: '#0f172a',
    adAccent: '#60a5fa',
    adText: '#ffffff',
    adMuted: '#93c5fd',
  },
  {
    id: 'royal-plum',
    name: 'Royal Plum',
    nameHi: 'रॉयल प्लम',
    frame: 'arch',
    bg: '#faf5ff',
    cardBg: '#ffffff',
    border: '#6b21a8',
    accent: '#7e22ce',
    accentSoft: '#f3e8ff',
    accentSoftBorder: '#d8b4fe',
    text: '#3b0764',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#d8b4fe',
    adBg: '#3b0764',
    adAccent: '#e9d5ff',
    adText: '#ffffff',
    adMuted: '#c084fc',
  },
  {
    id: 'ticket-amber',
    name: 'Amber Ticket',
    nameHi: 'एम्बर टिकट',
    frame: 'ticket',
    bg: '#fffbeb',
    cardBg: '#ffffff',
    border: '#d97706',
    accent: '#b45309',
    accentSoft: '#fef3c7',
    accentSoftBorder: '#fbbf24',
    text: '#1c1917',
    qrBoxBg: '#fffdf7',
    qrBoxBorder: '#f59e0b',
    adBg: '#1c1917',
    adAccent: '#fbbf24',
    adText: '#ffffff',
    adMuted: '#d6d3d1',
  },
  {
    id: 'ocean-deep',
    name: 'Ocean Deep',
    nameHi: 'ओशन डीप',
    frame: 'header-band',
    bg: '#042f2e',
    cardBg: '#0b3f3d',
    border: '#14b8a6',
    accent: '#2dd4bf',
    accentSoft: '#0f514f',
    accentSoftBorder: '#2dd4bf',
    text: '#f0fdfa',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#5eead4',
    adBg: '#02201f',
    adAccent: '#5eead4',
    adText: '#ffffff',
    adMuted: '#99f6e4',
    headerBandBg: '#0d9488',
    headerBandText: '#ffffff',
  },
  {
    id: 'corner-focus',
    name: 'Corner Focus',
    nameHi: 'कॉर्नर फ़ोकस',
    frame: 'corner-marks',
    bg: '#ffffff',
    cardBg: '#ffffff',
    border: '#0f172a',
    accent: '#059669',
    accentSoft: '#ecfdf5',
    accentSoftBorder: '#6ee7b7',
    text: '#0f172a',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#e2e8f0',
    adBg: '#0f172a',
    adAccent: '#34d399',
    adText: '#ffffff',
    adMuted: '#94a3b8',
  },
  {
    id: 'indigo-night',
    name: 'Indigo Night',
    nameHi: 'इंडिगो नाइट',
    frame: 'corner-marks',
    bg: '#0f172a',
    cardBg: '#1e293b',
    border: '#6366f1',
    accent: '#818cf8',
    accentSoft: '#1e1b4b',
    accentSoftBorder: '#4f46e5',
    text: '#f8fafc',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#818cf8',
    adBg: '#020617',
    adAccent: '#a5b4fc',
    adText: '#ffffff',
    adMuted: '#94a3b8',
  },
  {
    id: 'bold-mono',
    name: 'Bold Mono',
    nameHi: 'बोल्ड मोनो',
    frame: 'offset-card',
    bg: '#f4f4f5',
    cardBg: '#ffffff',
    border: '#18181b',
    accent: '#18181b',
    accentSoft: '#f4f4f5',
    accentSoftBorder: '#a1a1aa',
    text: '#09090b',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#18181b',
    adBg: '#09090b',
    adAccent: '#e4e4e7',
    adText: '#ffffff',
    adMuted: '#a1a1aa',
  },
  {
    id: 'mint-fresh',
    name: 'Mint Fresh',
    nameHi: 'मिंट फ़्रेश',
    frame: 'pill-border',
    bg: '#ecfdf5',
    cardBg: '#ffffff',
    border: '#10b981',
    accent: '#047857',
    accentSoft: '#d1fae5',
    accentSoftBorder: '#6ee7b7',
    text: '#064e3b',
    qrBoxBg: '#f0fdf4',
    qrBoxBorder: '#6ee7b7',
    adBg: '#064e3b',
    adAccent: '#6ee7b7',
    adText: '#ffffff',
    adMuted: '#a7f3d0',
  },
  {
    id: 'sunrise-orange',
    name: 'Sunrise Care',
    nameHi: 'सनराइज़ केयर',
    frame: 'header-band',
    bg: '#fff7ed',
    cardBg: '#ffffff',
    border: '#fb923c',
    accent: '#ea580c',
    accentSoft: '#ffedd5',
    accentSoftBorder: '#fdba74',
    text: '#431407',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#fdba74',
    adBg: '#7c2d12',
    adAccent: '#fdba74',
    adText: '#ffffff',
    adMuted: '#fed7aa',
    headerBandBg: '#ea580c',
    headerBandText: '#ffffff',
  },
  {
    id: 'rose-quartz',
    name: 'Rose Quartz',
    nameHi: 'रोज़ क्वार्ट्ज़',
    frame: 'pill-border',
    bg: '#fdf2f8',
    cardBg: '#ffffff',
    border: '#db2777',
    accent: '#be185d',
    accentSoft: '#fce7f3',
    accentSoftBorder: '#f9a8d4',
    text: '#500724',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#f472b6',
    adBg: '#500724',
    adAccent: '#f9a8d4',
    adText: '#ffffff',
    adMuted: '#fbcfe8',
  },
  {
    id: 'cyan-medical',
    name: 'Cyan Medical',
    nameHi: 'सियान मेडिकल',
    frame: 'grid-bg',
    bg: '#ecfeff',
    cardBg: '#ffffff',
    border: '#0891b2',
    accent: '#0e7490',
    accentSoft: '#cffafe',
    accentSoftBorder: '#67e8f9',
    text: '#083344',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#22d3ee',
    adBg: '#164e63',
    adAccent: '#67e8f9',
    adText: '#ffffff',
    adMuted: '#a5f3fc',
  },
  {
    id: 'charcoal-lime',
    name: 'Charcoal Lime',
    nameHi: 'चारकोल लाइम',
    frame: 'offset-card',
    bg: '#111827',
    cardBg: '#1f2937',
    border: '#84cc16',
    accent: '#a3e635',
    accentSoft: '#1a2e05',
    accentSoftBorder: '#65a30d',
    text: '#f9fafb',
    qrBoxBg: '#ffffff',
    qrBoxBorder: '#a3e635',
    adBg: '#030712',
    adAccent: '#a3e635',
    adText: '#ffffff',
    adMuted: '#d1d5db',
  },
];

export function getQrTemplateById(id?: string): QrPosterTemplate {
  const norm = (id ?? '').trim().toLowerCase();
  return QR_TEMPLATES.find((t) => t.id === norm) ?? QR_TEMPLATES[0];
}

export const A4_POSTER_WIDTH = 1240;
export const A4_POSTER_HEIGHT = 1754;

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
        break;
      }
      current = word;
    }
  }
  if (current) {
    let last = current;
    if (ctx.measureText(last).width > maxWidth) {
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -1);
      }
      last = `${last}…`;
    }
    lines.push(last);
  }
  return lines.slice(0, maxLines);
}

const qrImageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  const cached = qrImageCache.get(src);
  if (cached) return cached;
  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      qrImageCache.delete(src);
      reject(new Error('Failed to load QR image'));
    };
    img.src = src;
  });
  qrImageCache.set(src, p);
  return p;
}

export async function renderA4PosterDataUrl(opts: A4PosterOptions): Promise<string> {
  const tpl = getQrTemplateById(opts.templateId);
  const scale = opts.scale && opts.scale > 0 && opts.scale <= 1 ? opts.scale : 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(A4_POSTER_WIDTH * scale);
  canvas.height = Math.round(A4_POSTER_HEIGHT * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  if (scale !== 1) ctx.scale(scale, scale);

  const W = A4_POSTER_WIDTH;
  const H = A4_POSTER_HEIGHT;
  const cx = W / 2;
  const hi = opts.lang === 'hi';
  const font = hi
    ? '"Noto Sans Devanagari", "Inter", system-ui, sans-serif'
    : '"Inter", system-ui, -apple-system, sans-serif';

  // Background fill
  ctx.fillStyle = tpl.bg;
  ctx.fillRect(0, 0, W, H);

  if (tpl.frame === 'grid-bg') {
    ctx.strokeStyle = tpl.accentSoftBorder;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const pad = 56;
  const cardX = pad;
  const cardY = pad;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;
  const cardR = tpl.frame === 'pill-border' ? 64 : tpl.frame === 'arch' ? 48 : tpl.frame === 'offset-card' ? 20 : 32;

  // Offset shadow block for bold-mono / charcoal-lime
  if (tpl.frame === 'offset-card') {
    drawRoundRect(ctx, cardX + 16, cardY + 16, cardW, cardH, cardR);
    ctx.fillStyle = tpl.accent;
    ctx.fill();
  }

  // Main card
  drawRoundRect(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.fillStyle = tpl.cardBg;
  ctx.fill();
  if (tpl.frame === 'minimal') {
    ctx.lineWidth = 3;
    ctx.strokeStyle = tpl.border;
    ctx.stroke();
  } else if (tpl.frame === 'ticket') {
    ctx.save();
    ctx.setLineDash([22, 16]);
    ctx.lineWidth = 6;
    ctx.strokeStyle = tpl.border;
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.lineWidth = 6;
    ctx.strokeStyle = tpl.border;
    ctx.stroke();
  }

  if (tpl.frame === 'double') {
    drawRoundRect(ctx, cardX + 22, cardY + 22, cardW - 44, cardH - 44, Math.max(12, cardR - 14));
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = tpl.accent;
    ctx.stroke();
  }

  // Header chrome
  let titleStartBase = 235;
  if (tpl.frame === 'header-band') {
    const bandH = 310;
    ctx.save();
    drawRoundRect(ctx, cardX + 3, cardY + 3, cardW - 6, cardH - 6, Math.max(8, cardR - 3));
    ctx.clip();
    ctx.fillStyle = tpl.headerBandBg || tpl.accent;
    ctx.fillRect(cardX, cardY, cardW, bandH);
    ctx.restore();
    titleStartBase = 212;
  } else if (tpl.frame === 'arch') {
    ctx.save();
    drawRoundRect(ctx, cardX + 3, cardY + 3, cardW - 6, cardH - 6, Math.max(8, cardR - 3));
    ctx.clip();
    ctx.fillStyle = tpl.accent;
    ctx.beginPath();
    ctx.ellipse(cx, cardY, cardW * 0.65, 110, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    titleStartBase = 248;
  } else if (tpl.frame !== 'minimal' && tpl.frame !== 'corner-marks') {
    ctx.save();
    drawRoundRect(ctx, cardX + 3, cardY + 3, cardW - 6, cardH - 6, Math.max(8, cardR - 3));
    ctx.clip();
    ctx.fillStyle = tpl.accent;
    ctx.fillRect(cardX, cardY, cardW, 24);
    ctx.restore();
  }

  // Pharmacy Name (top focal heading — no license number, no address clutter)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = tpl.frame === 'header-band' ? (tpl.headerBandText || '#ffffff') : tpl.text;
  ctx.font = `800 66px ${font}`;
  const rawName = (opts.pharmacyName || '').trim();
  const displayName = rawName
    ? hi
      ? rawName
      : rawName.replace(/\b([a-z])/g, (c) => c.toUpperCase())
    : hi
      ? 'आपकी फ़ार्मेसी'
      : 'Your Pharmacy';
  const titleLines = wrapText(ctx, displayName, cardW - 140, 2);
  const titleStartY = titleLines.length > 1 ? titleStartBase - 28 : titleStartBase;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, cx, titleStartY + idx * 80);
  });

  // Hero QR Code frame
  const qrBoxSize = 780;
  const qrBoxX = cx - qrBoxSize / 2;
  const qrBoxY = 400;

  drawRoundRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, tpl.frame === 'offset-card' ? 18 : 36);
  ctx.fillStyle = tpl.qrBoxBg;
  ctx.fill();
  ctx.lineWidth = tpl.frame === 'corner-marks' ? 2 : 4;
  ctx.strokeStyle = tpl.qrBoxBorder;
  ctx.stroke();

  if (tpl.frame === 'corner-marks') {
    const m = 68;
    const o = -16;
    ctx.strokeStyle = tpl.accent;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    const corners: [number, number, number, number][] = [
      [qrBoxX - o, qrBoxY - o, 1, 1],
      [qrBoxX + qrBoxSize + o, qrBoxY - o, -1, 1],
      [qrBoxX - o, qrBoxY + qrBoxSize + o, 1, -1],
      [qrBoxX + qrBoxSize + o, qrBoxY + qrBoxSize + o, -1, -1],
    ];
    for (const [x, y, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(x + dx * m, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * m);
      ctx.stroke();
    }
  }

  const qrImg = await loadImage(opts.qrDataUrl);
  const qrInnerPad = 36;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    qrImg,
    qrBoxX + qrInnerPad,
    qrBoxY + qrInnerPad,
    qrBoxSize - qrInnerPad * 2,
    qrBoxSize - qrInnerPad * 2,
  );
  ctx.imageSmoothingEnabled = true;

  // Short scan prompt
  ctx.fillStyle = tpl.text;
  ctx.font = `700 38px ${font}`;
  const promptLines = wrapText(ctx, opts.scanPrompt, cardW - 160, 2);
  const promptY = qrBoxY + qrBoxSize + 84;
  promptLines.forEach((line, idx) => {
    ctx.fillText(line, cx, promptY + idx * 50);
  });

  // Clean URL pill
  const urlText = opts.shareUrl.replace(/^https?:\/\//i, '');
  ctx.font = '600 30px "ui-monospace", "SFMono-Regular", Menlo, monospace';
  const urlTextW = Math.min(ctx.measureText(urlText).width, cardW - 180);
  const pillW = urlTextW + 64;
  const pillH = 68;
  const pillX = cx - pillW / 2;
  const pillY = promptY + promptLines.length * 50 + 24;

  drawRoundRect(ctx, pillX, pillY, pillW, pillH, 999);
  ctx.fillStyle = tpl.accentSoft;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = tpl.accentSoftBorder;
  ctx.stroke();

  ctx.fillStyle = tpl.accent;
  const fitUrl = wrapText(ctx, urlText, pillW - 44, 1)[0] || urlText;
  ctx.fillText(fitUrl, cx, pillY + pillH / 2 + 2);

  // Subtle PharmaSoft Pages ad banner at bottom of A4 sheet
  const adW = cardW - 112;
  const adH = 224;
  const adX = cx - adW / 2;
  const adY = cardY + cardH - adH - 56;

  drawRoundRect(ctx, adX, adY, adW, adH, tpl.frame === 'offset-card' ? 14 : 24);
  ctx.fillStyle = tpl.adBg;
  ctx.fill();

  if (tpl.frame === 'minimal') {
    ctx.lineWidth = 2;
    ctx.strokeStyle = tpl.border;
    ctx.stroke();
  }

  ctx.fillStyle = tpl.adAccent;
  ctx.font = `800 22px ${font}`;
  ctx.fillText(hi ? 'PHARMASOFT PAGES द्वारा' : 'POWERED BY PHARMASOFT PAGES', cx, adY + 52);

  ctx.fillStyle = tpl.adText;
  ctx.font = `800 34px ${font}`;
  const adHeadline = hi
    ? 'अपनी फ़ार्मेसी की वेबसाइट 2 मिनट में लाइव करें'
    : 'Get your own pharmacy website live in 2 minutes';
  const adLines = wrapText(ctx, adHeadline, adW - 88, 2);
  if (adLines.length === 1) {
    ctx.fillText(adLines[0], cx, adY + 114);
  } else {
    ctx.fillText(adLines[0], cx, adY + 98);
    ctx.fillText(adLines[1], cx, adY + 138);
  }

  ctx.fillStyle = tpl.adMuted;
  ctx.font = `600 26px ${font}`;
  ctx.fillText('pharmasoft.pages.dev', cx, adY + (adLines.length > 1 ? 186 : 172));

  return canvas.toDataURL('image/png');
}
