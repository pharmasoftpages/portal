/**
 * Single source of truth for the printable A4 QR poster.
 * Renders a crisp 150-DPI A4 PNG (1240 x 1754 px) used identically for
 * the on-screen preview, PNG download, and A4 print output.
 */
export interface A4PosterOptions {
  pharmacyName: string;
  shareUrl: string;
  qrDataUrl: string;
  scanPrompt: string;
  lang: 'en' | 'hi';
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load QR image'));
    img.src = src;
  });
}

export async function renderA4PosterDataUrl(opts: A4PosterOptions): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = A4_POSTER_WIDTH;
  canvas.height = A4_POSTER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const W = A4_POSTER_WIDTH;
  const H = A4_POSTER_HEIGHT;
  const cx = W / 2;
  const hi = opts.lang === 'hi';
  const font = hi
    ? '"Noto Sans Devanagari", "Inter", system-ui, sans-serif'
    : '"Inter", system-ui, -apple-system, sans-serif';

  // Crisp white A4 background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Subtle top accent bar inside outer border
  const pad = 56;
  const cardX = pad;
  const cardY = pad;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;

  drawRoundRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#0f172a';
  ctx.stroke();

  // Clip top teal accent strip to inner border
  ctx.save();
  drawRoundRect(ctx, cardX + 3, cardY + 3, cardW - 6, cardH - 6, 29);
  ctx.clip();
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(cardX, cardY, cardW, 24);
  ctx.restore();

  // Pharmacy Name (top focal heading — no license number, no address clutter)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#0f172a';
  ctx.font = `800 66px ${font}`;
  const titleLines = wrapText(ctx, opts.pharmacyName || (hi ? 'आपकी फ़ार्मेसी' : 'Your Pharmacy'), cardW - 140, 2);
  const titleStartY = titleLines.length > 1 ? 215 : 245;
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, cx, titleStartY + idx * 80);
  });

  // Hero QR Code frame
  const qrBoxSize = 780;
  const qrBoxX = cx - qrBoxSize / 2;
  const qrBoxY = 390;

  drawRoundRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
  ctx.fillStyle = '#f8fafc';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#cbd5e1';
  ctx.stroke();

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
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 38px ${font}`;
  const promptLines = wrapText(ctx, opts.scanPrompt, cardW - 160, 2);
  const promptY = qrBoxY + qrBoxSize + 86;
  promptLines.forEach((line, idx) => {
    ctx.fillText(line, cx, promptY + idx * 50);
  });

  // Clean URL pill
  const urlText = opts.shareUrl.replace(/^https?:\/\//i, '');
  ctx.font = `600 30px "ui-monospace", "SFMono-Regular", Menlo, monospace`;
  const urlTextW = Math.min(ctx.measureText(urlText).width, cardW - 180);
  const pillW = urlTextW + 64;
  const pillH = 68;
  const pillX = cx - pillW / 2;
  const pillY = promptY + promptLines.length * 50 + 26;

  drawRoundRect(ctx, pillX, pillY, pillW, pillH, 999);
  ctx.fillStyle = '#f0fdfa';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#99f6e4';
  ctx.stroke();

  ctx.fillStyle = '#0f766e';
  const fitUrl = wrapText(ctx, urlText, pillW - 44, 1)[0] || urlText;
  ctx.fillText(fitUrl, cx, pillY + pillH / 2 + 2);

  // Subtle PharmaSoft Pages ad banner at bottom of A4 sheet
  const adW = cardW - 112;
  const adH = 228;
  const adX = cx - adW / 2;
  const adY = cardY + cardH - adH - 56;

  drawRoundRect(ctx, adX, adY, adW, adH, 24);
  ctx.fillStyle = '#0f172a';
  ctx.fill();

  ctx.fillStyle = '#2dd4bf';
  ctx.font = `800 22px ${font}`;
  ctx.fillText(hi ? 'PHARMASOFT PAGES द्वारा' : 'POWERED BY PHARMASOFT PAGES', cx, adY + 52);

  ctx.fillStyle = '#ffffff';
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

  ctx.fillStyle = '#94a3b8';
  ctx.font = `600 26px ${font}`;
  ctx.fillText('pharmasoft.pages.dev', cx, adY + (adLines.length > 1 ? 186 : 172));

  return canvas.toDataURL('image/png');
}
