export type PricelistOptionKey = 'DOL' | 'SD' | 'VSD_ABB' | 'VSD_CUE';

export interface PricelistCatalogData {
  DOL: { 1: number[][]; 2: number[][] };
  SD: { 1: number[][]; 2: number[][] };
  VSD: { 1: number[][]; 2: number[][] };
  INV?: {
    abb?: Array<[number, string, number]>;
    cue?: Array<[number, string, number]>;
  };
}

interface ThemePalette {
  rgb: [number, number, number];
  tintRgba: string;
  tintDeepRgba: string;
  zebraRgb: [number, number, number];
  borderRgb: [number, number, number];
}

interface PricelistTemplateConfig {
  key: PricelistOptionKey;
  pillTitle: string;
  subtitle: string;
  description: string;
  featuresLeft: string[];
  featuresRight: string[];
  terms: string[];
  theme: ThemePalette;
  showDiagram: boolean;
  diagramLeft?: boolean;
  codePrefix: string;
  codeUsesSlashSingle: boolean;
  invBrand?: 'abb' | 'cue';
}

const THEMES: Record<'navy' | 'maroon' | 'charcoal', ThemePalette> = {
  navy: {
    rgb: [13, 59, 94],
    tintRgba: 'rgba(13, 55, 90, 0.78)',
    tintDeepRgba: 'rgba(9, 39, 66, 0.88)',
    zebraRgb: [241, 245, 249],
    borderRgb: [203, 213, 225],
  },
  maroon: {
    rgb: [122, 14, 32],
    tintRgba: 'rgba(116, 12, 30, 0.80)',
    tintDeepRgba: 'rgba(84, 8, 22, 0.90)',
    zebraRgb: [250, 242, 244],
    borderRgb: [224, 198, 203],
  },
  charcoal: {
    rgb: [36, 40, 44],
    tintRgba: 'rgba(30, 34, 38, 0.82)',
    tintDeepRgba: 'rgba(20, 23, 26, 0.92)',
    zebraRgb: [243, 244, 246],
    borderRgb: [209, 213, 219],
  },
};

const TEMPLATES: Record<PricelistOptionKey, PricelistTemplateConfig> = {
  DOL: {
    key: 'DOL',
    pillTitle: 'Direct On-Line (DOL)',
    subtitle: 'Compact & Reliable Basic Starter Panel',
    description:
      'Panel kontrol pemompaan ekonomis untuk pengoperasian pompa motor secara langsung (full voltage). Dirancang simpel, handal, dan dilengkapi sistem proteksi dasar untuk menjaga keamanan operasional motor pompa.',
    featuresLeft: [
      'Desain Ekonomis & Ringkas',
      'Mode Operasi Auto / Manual',
      'Proteksi Beban Lebih',
      'Proteksi Short Circuit',
    ],
    featuresRight: ['Proteksi Hilang Fasa', 'Indikator Status Visual'],
    terms: [
      'CB Motor, MCB, WLC menggunakan Brand Chint',
      'Untuk Daya > 15kW direkomendasikan menggunakan Panel Star Delta',
      'Harga tidak termasuk Kabel Power, Kabel motor, Kabel sensor, Skid & Sensor',
      'Harga tidak termasuk PPN 11%',
      'Harga tidak termasuk pengiriman',
      'Harga tidak termasuk test & comissioning',
    ],
    theme: THEMES.navy,
    showDiagram: true,
    diagramLeft: false,
    codePrefix: 'DOL',
    codeUsesSlashSingle: true,
  },
  SD: {
    key: 'SD',
    pillTitle: 'Star Delta',
    subtitle: 'Reduced Voltage Motor Starter Panel',
    description:
      'Panel kontrol untuk mengoperasikan pompa motor kapasitas menengah hingga besar dengan metode pengasutan tegangan berkurang (reduced voltage starter). Efektif menekan lonjakan arus awal (inrush current) saat start-up guna menjaga kestabilan sistem kelistrikan.',
    featuresLeft: [
      'Desain Ekonomis & Ringkas',
      'Mode Operasi Auto / Manual',
      'Proteksi Beban Lebih',
      'Proteksi Short Circuit',
    ],
    featuresRight: ['Proteksi Hilang Fasa', 'Indikator Status Visual'],
    terms: [
      'CB Motor, MCB, WLC menggunakan Brand Chint',
      'Harga tidak termasuk Kabel Power, Kabel motor, Kabel sensor, Skid & Sensor',
      'Harga tidak termasuk PPN 11%',
      'Harga tidak termasuk pengiriman',
      'Harga tidak termasuk test & comissioning',
    ],
    theme: THEMES.maroon,
    showDiagram: true,
    diagramLeft: true,
    codePrefix: 'SD',
    codeUsesSlashSingle: false,
  },
  VSD_ABB: {
    key: 'VSD_ABB',
    pillTitle: 'Variable Speed Drive (VSD) - ABB',
    subtitle: 'Smart Pressure & Flow Control System',
    description:
      'Panel kontrol otomatis berbasis VSD untuk mengatur kecepatan pompa secara presisi sesuai kebutuhan. Menjaga tekanan air konstan, mencegah water hammer, serta menghemat listrik hingga 30-50%.',
    featuresLeft: [
      'Constant Pressure Control',
      'Hemat Energi (30-50%)',
      'Soft Start & Stop',
      'Proteksi Lengkap',
    ],
    featuresRight: ['Auto Sleep & Wake-Up', 'User-Friendly Display'],
    terms: [
      'VSD menggunakan Brand ABB (ACS 380/580)',
      'CB Motor, MCB, WLC menggunakan Brand Chint',
      'Untuk Daya > 15kW dapat menggunakan 2x single pump',
      'Harga tidak termasuk Kabel Power, Kabel motor, Kabel sensor, Skid & Sensor',
      'Harga tidak termasuk PPN 11%',
      'Harga tidak termasuk pengiriman',
      'Harga tidak termasuk test & comissioning',
    ],
    theme: THEMES.charcoal,
    showDiagram: false,
    codePrefix: 'VSD',
    codeUsesSlashSingle: false,
    invBrand: 'abb',
  },
  VSD_CUE: {
    key: 'VSD_CUE',
    pillTitle: 'Variable Speed Drive (VSD) - CUE',
    subtitle: 'Smart Pressure & Flow Control System',
    description:
      'Panel kontrol otomatis berbasis VSD untuk mengatur kecepatan pompa secara presisi sesuai kebutuhan. Menjaga tekanan air konstan, mencegah water hammer, serta menghemat listrik hingga 30-50%.',
    featuresLeft: [
      'Constant Pressure Control',
      'Hemat Energi (30-50%)',
      'Soft Start & Stop',
      'Proteksi Lengkap',
    ],
    featuresRight: ['Auto Sleep & Wake-Up', 'User-Friendly Display'],
    terms: [
      'VSD menggunakan Brand CUE (Grundfos)',
      'CB Motor, MCB, WLC menggunakan Brand Chint',
      'Untuk Daya > 15kW dapat menggunakan 2x single pump',
      'Harga tidak termasuk Kabel Power, Kabel motor, Kabel sensor, Skid & Sensor',
      'Harga tidak termasuk PPN 11%',
      'Harga tidak termasuk pengiriman',
      'Harga tidak termasuk test & comissioning',
    ],
    theme: THEMES.charcoal,
    showDiagram: false,
    codePrefix: 'VSD',
    codeUsesSlashSingle: false,
    invBrand: 'cue',
  },
};

function fmtCommaPrice(n: number): string {
  const val = Math.max(0, Math.round(Number(n) || 0));
  return String(val).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function fmtKwLabel(kVal: number): string {
  return String(kVal);
}

function formatPartNumber(prefix: string, useSlashSingle: boolean, series: 1 | 2, kVal: number): string {
  const scaled = kVal >= 10 ? kVal / 10 : kVal;
  const kwCode = Number.isInteger(scaled)
    ? `${scaled}P0`
    : String(Number(scaled.toFixed(3))).replace('.', 'P');
  if (series === 1 && useSlashSingle) {
    return `SC-${prefix}/S-1P-${kwCode}`;
  }
  return `SC-${prefix}-${series}P-${kwCode}`;
}

function lookupInvUnitPrice(
  catalog: PricelistCatalogData,
  brand: 'abb' | 'cue' | undefined,
  kVal: number,
): number {
  if (!brand || !catalog.INV) return 0;
  const list = catalog.INV[brand] || [];
  const target = Number(kVal) || 0;
  const found = list.find((r) => Math.abs((Number(r[0]) || 0) - target) < 0.001);
  return found ? Math.max(0, Number(found[2]) || 0) : 0;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function buildTintedBannerDataUrl(
  img: HTMLImageElement | null,
  theme: ThemePalette,
): string | null {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1050;
    canvas.height = 310;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = `rgb(${theme.rgb[0]}, ${theme.rgb[1]}, ${theme.rgb[2]})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (img && img.width > 0 && img.height > 0) {
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (canvas.width - dw) / 2;
      const dy = (canvas.height - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
    grad.addColorStop(0, theme.tintDeepRgba);
    grad.addColorStop(0.65, theme.tintRgba);
    grad.addColorStop(1, theme.tintDeepRgba);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return null;
  }
}

function buildCleanLogoDataUrl(img: HTMLImageElement | null): { dataUrl: string; ratio: number } | null {
  if (!img || !img.width || !img.height) return null;
  try {
    const w = img.width;
    const h = img.height;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const visited = new Uint8Array(w * h);
    const isNearWhite = (idx: number) => {
      const p = idx * 4;
      if (data[p + 3] < 20) return true;
      return data[p] > 235 && data[p + 1] > 235 && data[p + 2] > 235;
    };

    // Flood-fill only from outer corners so inner white dome quadrants remain solid white
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;
    const pushIfWhite = (x: number, y: number) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      const idx = y * w + x;
      if (visited[idx]) return;
      if (isNearWhite(idx)) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      pushIfWhite(x, 0);
      pushIfWhite(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      pushIfWhite(0, y);
      pushIfWhite(w - 1, y);
    }

    while (head < tail) {
      const cur = queue[head++];
      data[cur * 4 + 3] = 0;
      const cx = cur % w;
      const cy = (cur - cx) / w;
      pushIfWhite(cx + 1, cy);
      pushIfWhite(cx - 1, cy);
      pushIfWhite(cx, cy + 1);
      pushIfWhite(cx, cy - 1);
    }

    // Crop tight around opaque pixels for balanced sizing
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (data[(y * w + x) * 4 + 3] > 10) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    if (maxX <= minX || maxY <= minY) {
      return { dataUrl: canvas.toDataURL('image/png'), ratio: w / h };
    }

    const cw = maxX - minX + 1;
    const ch = maxY - minY + 1;
    const cropped = document.createElement('canvas');
    cropped.width = cw;
    cropped.height = ch;
    const cctx = cropped.getContext('2d');
    if (!cctx) return { dataUrl: canvas.toDataURL('image/png'), ratio: w / h };
    cctx.drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
    return { dataUrl: cropped.toDataURL('image/png'), ratio: cw / ch };
  } catch {
    return null;
  }
}

function buildCleanDiagramDataUrl(img: HTMLImageElement | null): { dataUrl: string; ratio: number } | null {
  if (!img || !img.width || !img.height) return null;
  try {
    const w = img.width;
    const h = img.height;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);

    const data = ctx.getImageData(0, 0, w, h).data;
    let minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        const a = data[p + 3];
        const isContent = a > 20 && (data[p] < 246 || data[p + 1] < 246 || data[p + 2] < 246);
        if (isContent) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX <= minX || maxY <= minY) {
      return { dataUrl: canvas.toDataURL('image/png'), ratio: w / h };
    }
    const pad = 4;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad);
    maxY = Math.min(h - 1, maxY + pad);
    const cw = maxX - minX + 1;
    const ch = maxY - minY + 1;

    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const octx = out.getContext('2d');
    if (!octx) return { dataUrl: canvas.toDataURL('image/png'), ratio: w / h };
    octx.fillStyle = '#ffffff';
    octx.fillRect(0, 0, cw, ch);
    octx.drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
    return { dataUrl: out.toDataURL('image/jpeg', 0.94), ratio: cw / ch };
  } catch {
    return null;
  }
}

function buildWhiteBadgesSprite(img: HTMLImageElement | null): { dataUrl: string; ratio: number } | null {
  if (!img || !img.width || !img.height) return null;
  try {
    const w = img.width;
    const h = img.height;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    let minX = w, minY = h, maxX = -1, maxY = -1;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4;
        const a = data[p + 3];
        if (a < 10) {
          data[p + 3] = 0;
          continue;
        }
        const lum = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2];
        if (lum <= 75) {
          data[p + 3] = 0;
        } else {
          const alphaNorm = Math.min(1, (lum - 75) / (230 - 75));
          data[p] = 255;
          data[p + 1] = 255;
          data[p + 2] = 255;
          data[p + 3] = Math.round(alphaNorm * a);
          if (data[p + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);

    if (maxX <= minX || maxY <= minY) {
      return { dataUrl: canvas.toDataURL('image/png'), ratio: w / h };
    }
    const pad = 2;
    minX = Math.max(0, minX - pad);
    minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad);
    maxY = Math.min(h - 1, maxY + pad);
    const cw = maxX - minX + 1;
    const ch = maxY - minY + 1;
    const out = document.createElement('canvas');
    out.width = cw;
    out.height = ch;
    const octx = out.getContext('2d');
    if (!octx) return { dataUrl: canvas.toDataURL('image/png'), ratio: w / h };
    octx.drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
    return { dataUrl: out.toDataURL('image/png'), ratio: cw / ch };
  } catch {
    return null;
  }
}

function drawCheckmark(doc: any, x: number, y: number, rgb: [number, number, number]) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
  doc.setLineWidth(0.55);
  doc.line(x, y - 1.2, x + 0.9, y - 0.1);
  doc.line(x + 0.9, y - 0.1, x + 2.6, y - 2.3);
  doc.setLineWidth(0.2);
}

function drawPanelDiagram(
  doc: any,
  x: number,
  y: number,
  w: number,
  h: number,
  themeRgb: [number, number, number],
  diagram: { dataUrl: string; ratio: number } | null,
) {
  doc.setFillColor(themeRgb[0], themeRgb[1], themeRgb[2]);
  doc.rect(x, y, 1.3, 4.2, 'F');
  doc.setTextColor(themeRgb[0], themeRgb[1], themeRgb[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text('Panel Components:', x + 3, y + 3.2);

  if (!diagram) return;
  const availW = w;
  const availH = Math.max(30, h - 6.5);
  let drawW = availW;
  let drawH = drawW / diagram.ratio;
  if (drawH > availH) {
    drawH = availH;
    drawW = drawH * diagram.ratio;
  }
  const drawX = x + (availW - drawW) / 2;
  const drawY = y + 6.5 + (availH - drawH) / 2;
  doc.addImage(diagram.dataUrl, 'JPEG', drawX, drawY, drawW, drawH);
}

function measureTermsHeight(doc: any, w: number, terms: string[]): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  const maxTextW = w - 12;
  let totalH = 19.2;
  for (const item of terms) {
    const lines = doc.splitTextToSize(item, maxTextW);
    totalH += lines.length * 3.45 + 1.0;
  }
  return Math.max(46, Math.ceil(totalH + 3.5));
}

function drawTermsBox(
  doc: any,
  x: number,
  y: number,
  w: number,
  h: number,
  terms: string[],
  themeRgb: [number, number, number],
) {
  doc.setFillColor(themeRgb[0], themeRgb[1], themeRgb[2]);
  doc.roundedRect(x, y, w, h, 2.2, 2.2, 'F');

  // Left yellow accent bar
  doc.setFillColor(245, 184, 0);
  doc.rect(x + 4, y + 4.2, 1.3, 4.2, 'F');

  // Three subtle decorative dots on top right
  doc.setFillColor(226, 232, 240);
  doc.circle(x + w - 12, y + 6.2, 1.1, 'F');
  doc.setFillColor(148, 163, 184);
  doc.circle(x + w - 8.5, y + 6.2, 1.1, 'F');
  doc.setFillColor(100, 116, 139);
  doc.circle(x + w - 5, y + 6.2, 1.1, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Terms & Conditions:', x + 7.2, y + 7.5);

  doc.setFontSize(8.2);
  doc.text('Standard edition:', x + 4.5, y + 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  let ty = y + 19.2;
  const maxTextW = w - 12;
  for (const item of terms) {
    doc.text('•', x + 4.8, ty);
    const lines = doc.splitTextToSize(item, maxTextW);
    doc.text(lines, x + 8.2, ty);
    ty += lines.length * 3.45 + 1.0;
  }
}

function drawFooter(
  doc: any,
  themeRgb: [number, number, number],
  pageNum: number,
  badgesSprite: { dataUrl: string; ratio: number } | null,
) {
  const fy = 272;
  const fh = 25;
  doc.setFillColor(themeRgb[0], themeRgb[1], themeRgb[2]);
  doc.rect(0, fy, 210, fh, 'F');

  const year = new Date().getFullYear();
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('Falentra', 8, fy + 8);
  doc.text('Service & Engineering Center', 8, fy + 13.5);
  doc.setFontSize(8);
  doc.text(`Department © ${year}`, 8, fy + 18.8);

  // Right heading: SERVICE EXCELLENCE | 01
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  const pageTag = `| ${String(pageNum).padStart(2, '0')}`;
  doc.text('SERVICE EXCELLENCE', 191, fy + 9.8, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(pageTag, 202, fy + 9.2, { align: 'right' });

  if (badgesSprite) {
    const maxW = 128;
    const maxH = 10;
    let bw = maxW;
    let bh = bw / badgesSprite.ratio;
    if (bh > maxH) {
      bh = maxH;
      bw = bh * badgesSprite.ratio;
    }
    doc.addImage(badgesSprite.dataUrl, 'PNG', 202 - bw, fy + 12.2, bw, bh);
  }
}

function drawTable(
  doc: any,
  x: number,
  y: number,
  title: string,
  rows: Array<{ partNo: string; spec: string; price: number }>,
  rowH: number,
  theme: ThemePalette,
): number {
  const colW = [35, 27, 33];
  const totalW = colW[0] + colW[1] + colW[2];
  const headH = 6.8;

  doc.setTextColor(theme.rgb[0], theme.rgb[1], theme.rgb[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(title, x, y - 2.2);

  // Header
  doc.setFillColor(theme.rgb[0], theme.rgb[1], theme.rgb[2]);
  doc.rect(x, y, totalW, headH, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(7.6);
  doc.text('Part Number', x + colW[0] / 2, y + 4.5, { align: 'center' });
  doc.text('Specification', x + colW[0] + colW[1] / 2, y + 4.5, { align: 'center' });
  doc.text('Pricelist', x + colW[0] + colW[1] + colW[2] / 2, y + 4.5, { align: 'center' });

  doc.setDrawColor(theme.borderRgb[0], theme.borderRgb[1], theme.borderRgb[2]);
  doc.setLineWidth(0.2);
  doc.line(x + colW[0], y, x + colW[0], y + headH);
  doc.line(x + colW[0] + colW[1], y, x + colW[0] + colW[1], y + headH);

  let curY = y + headH;
  const fontSize = rowH < 5 ? 7.2 : 7.8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);

  rows.forEach((row, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(theme.zebraRgb[0], theme.zebraRgb[1], theme.zebraRgb[2]);
      doc.rect(x, curY, totalW, rowH, 'F');
    } else {
      doc.setFillColor(255, 255, 255);
      doc.rect(x, curY, totalW, rowH, 'F');
    }

    doc.setDrawColor(theme.borderRgb[0], theme.borderRgb[1], theme.borderRgb[2]);
    doc.rect(x, curY, totalW, rowH, 'S');
    doc.line(x + colW[0], curY, x + colW[0], curY + rowH);
    doc.line(x + colW[0] + colW[1], curY, x + colW[0] + colW[1], curY + rowH);

    const textY = curY + rowH * 0.68;
    doc.setTextColor(21, 30, 50);
    doc.text(row.partNo, x + 2.2, textY);
    doc.text(row.spec, x + colW[0] + 2.4, textY);

    const priceX = x + colW[0] + colW[1];
    doc.text('Rp', priceX + 2.4, textY);
    doc.text(fmtCommaPrice(row.price), priceX + colW[2] - 2.2, textY, { align: 'right' });

    curY += rowH;
  });

  return curY;
}

export async function generateFullPricelistPdf(
  catalog: PricelistCatalogData,
  selected: PricelistOptionKey[],
): Promise<Uint8Array> {
  const J = (window as unknown as { jspdf?: { jsPDF: any } }).jspdf?.jsPDF;
  if (!J) throw new Error('Library jsPDF belum termuat.');
  if (!selected.length) throw new Error('Pilih minimal 1 jenis panel.');

  const [heroImg, logoImg, diagramImg, badgesImg] = await Promise.all([
    loadImage('/assets/aistudio/steptodown.com586699_eb3ee732.jpg'),
    loadImage('/assets/aistudio/image_75082444.png'),
    loadImage('/assets/aistudio/image_94082e53.png'),
    loadImage('/assets/aistudio/image_40dc9da9.png'),
  ]);
  const cleanLogo = buildCleanLogoDataUrl(logoImg);
  const cleanDiagram = buildCleanDiagramDataUrl(diagramImg);
  const cleanBadges = buildWhiteBadgesSprite(badgesImg);

  const doc = new J({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const bannerCache = new Map<ThemePalette, string | null>();

  selected.forEach((optKey, pageIdx) => {
    if (pageIdx > 0) doc.addPage();
    const cfg = TEMPLATES[optKey];
    const theme = cfg.theme;

    if (!bannerCache.has(theme)) {
      bannerCache.set(theme, buildTintedBannerDataUrl(heroImg, theme));
    }
    const bannerData = bannerCache.get(theme);

    // 1. Top Banner (0..62mm)
    if (bannerData) {
      doc.addImage(bannerData, 'JPEG', 0, 0, 210, 62);
    } else {
      doc.setFillColor(theme.rgb[0], theme.rgb[1], theme.rgb[2]);
      doc.rect(0, 0, 210, 62, 'F');
    }

    // Yellow vertical accent bar
    doc.setFillColor(245, 184, 0);
    doc.rect(9, 10, 2.7, 27.5, 'F');

    // Main title
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('ELECTRICAL PANEL', 14.8, 19);
    doc.setFontSize(30);
    doc.text('PRICELIST', 14.8, 33.5);

    // Pill badge
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    const pillW = Math.max(54, doc.getTextWidth(cfg.pillTitle) + 18);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(14, 38.5, pillW, 7.6, 3.8, 3.8, 'F');
    doc.setTextColor(21, 30, 50);
    doc.text(cfg.pillTitle, 14 + pillW / 2, 43.7, { align: 'center' });

    // Subtitle under pill
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.text(cfg.subtitle, 19.5, 52.8);

    // Right brand mark using uploaded logo
    if (cleanLogo) {
      const logoH = 20.5;
      const logoW = logoH * cleanLogo.ratio;
      doc.addImage(cleanLogo.dataUrl, 'PNG', 178 - logoW / 2, 9.5, logoW, logoH);
    }
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.text('CV. FAMILI', 178, 38, { align: 'center' });
    doc.setFont('helvetica', 'bolditalic');
    doc.setFontSize(8.2);
    doc.text('Member of', 178, 43.3, { align: 'center' });
    doc.text('Falentra Group', 178, 47.5, { align: 'center' });

    // 2. Product Description & Features (69..99mm)
    doc.setTextColor(theme.rgb[0], theme.rgb[1], theme.rgb[2]);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.2);
    doc.text('Deskripsi Produk', 8, 70);
    doc.text('Features', 107, 70);

    doc.setTextColor(21, 30, 50);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    const descLines = doc.splitTextToSize(cfg.description, 93);
    doc.text(descLines, 8, 75.5);

    const featStartY = 75.5;
    cfg.featuresLeft.forEach((ft, i) => {
      const fy = featStartY + i * 5.0;
      drawCheckmark(doc, 107.2, fy, theme.rgb);
      doc.setTextColor(21, 30, 50);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.text(ft, 111.5, fy);
    });
    cfg.featuresRight.forEach((ft, i) => {
      const fy = featStartY + i * 6.0;
      drawCheckmark(doc, 158, fy, theme.rgb);
      doc.setTextColor(21, 30, 50);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      const lines = doc.splitTextToSize(ft, 40);
      doc.text(lines, 162.2, fy);
    });

    // 3. Build Single & Double Booster Pricing Rows from live catalog
    const seriesSource =
      optKey === 'DOL' ? catalog.DOL : optKey === 'SD' ? catalog.SD : catalog.VSD;

    const buildRows = (series: 1 | 2) => {
      const raw = (seriesSource && seriesSource[series]) || [];
      return raw.map((r) => {
        const kVal = Number(r[0]) || 0;
        const basePrice = Math.max(0, Number(r[1]) || 0);
        const invPrice = cfg.invBrand
          ? lookupInvUnitPrice(catalog, cfg.invBrand, kVal) * series
          : 0;
        return {
          partNo: formatPartNumber(cfg.codePrefix, cfg.codeUsesSlashSingle, series, kVal),
          spec: `${series} x ${fmtKwLabel(kVal)} kW`,
          price: basePrice + invPrice,
        };
      });
    };

    const singleRows = buildRows(1);
    const doubleRows = buildRows(2);
    const maxRows = Math.max(singleRows.length, doubleRows.length);

    const tableStartY = 105.5;
    let rowH: number;
    if (cfg.showDiagram) {
      rowH = maxRows > 18 ? 4.65 : maxRows > 12 ? 5.95 : 6.8;
    } else {
      const targetBottom = 260;
      rowH = maxRows > 0
        ? Math.min(6.4, Math.max(4.4, (targetBottom - (tableStartY + 6.8)) / maxRows))
        : 5.8;
    }

    const endLeftY = drawTable(doc, 8, tableStartY, 'Single Pumps', singleRows, rowH, theme);
    const endRightY = drawTable(
      doc,
      107,
      tableStartY,
      'Double Booster Pumps',
      doubleRows,
      rowH,
      theme,
    );

    // 4. Terms & Conditions + Panel Components Diagram
    const termsH = measureTermsHeight(doc, 95, cfg.terms);
    if (cfg.showDiagram) {
      const minAfterTables = Math.max(endLeftY, endRightY) + 8;
      const bottomBlockY = Math.max(minAfterTables, 263 - termsH);
      if (bottomBlockY + termsH <= 268) {
        if (cfg.diagramLeft) {
          drawPanelDiagram(doc, 8, bottomBlockY, 95, termsH, theme.rgb, cleanDiagram);
          drawTermsBox(doc, 107, bottomBlockY, 95, termsH, cfg.terms, theme.rgb);
        } else {
          drawTermsBox(doc, 8, bottomBlockY, 95, termsH, cfg.terms, theme.rgb);
          drawPanelDiagram(doc, 107, bottomBlockY, 95, termsH, theme.rgb, cleanDiagram);
        }
      } else {
        drawFooter(doc, theme.rgb, pageIdx + 1, cleanBadges);
        doc.addPage();
        drawTermsBox(doc, 8, 16, 95, termsH, cfg.terms, theme.rgb);
        drawPanelDiagram(doc, 107, 16, 95, termsH, theme.rgb, cleanDiagram);
        drawFooter(doc, theme.rgb, pageIdx + 1, cleanBadges);
        return;
      }
    } else {
      const vsdBottomAnchor = Math.max(endLeftY, 260);
      const vsdTermsY = Math.max(endRightY + 9, vsdBottomAnchor - termsH);
      if (vsdTermsY + termsH <= 268) {
        drawTermsBox(doc, 107, vsdTermsY, 95, termsH, cfg.terms, theme.rgb);
      } else {
        drawFooter(doc, theme.rgb, pageIdx + 1, cleanBadges);
        doc.addPage();
        drawTermsBox(doc, 8, 16, 95, termsH, cfg.terms, theme.rgb);
        drawFooter(doc, theme.rgb, pageIdx + 1, cleanBadges);
        return;
      }
    }

    // 5. Footer
    drawFooter(doc, theme.rgb, pageIdx + 1, cleanBadges);
  });

  return new Uint8Array(doc.output('arraybuffer'));
}
