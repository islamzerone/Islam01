import { ISLAM01_LOGO_SRC } from '../components/IconGlyph';
import type { Lang } from '../types/islam01';

export interface ZakatExportPayload {
  lang: Lang;
  currencyCode: string;
  currencySymbol: string;
  nisabBasis: 'silver' | 'gold' | 'custom';
  goldRatePerGram: number;
  silverRatePerGram: number;
  goldInputQty: number;
  goldUnit: 'value' | 'grams' | 'tola';
  goldValue: number;
  silverInputQty: number;
  silverUnit: 'value' | 'grams' | 'tola';
  silverValue: number;
  cashValue: number;
  investmentsValue: number;
  liabilitiesValue: number;
  totalAssets: number;
  netWealth: number;
  nisabThreshold: number;
  meetsNisab: boolean;
  zakatPayable: number;
}

function formatMoney(symbol: string, amount: number): string {
  const rounded = amount >= 100 ? Math.round(amount) : Math.round(amount * 100) / 100;
  return `${symbol} ${rounded.toLocaleString('en-US', {
    maximumFractionDigits: rounded >= 100 ? 0 : 2,
  })}`;
}

function formatIsoDate(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}

function formatMetalQtyLabel(
  qty: number,
  unit: 'value' | 'grams' | 'tola',
  lang: Lang
): string {
  if (qty <= 0) return '';
  if (unit === 'grams') return `${qty} ${lang === 'ur' ? 'گرام' : 'g'}`;
  if (unit === 'tola') return `${qty} ${lang === 'ur' ? 'تولہ' : 'tola'}`;
  return '';
}

export function buildZakatTextReport(data: ZakatExportPayload): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString(data.lang === 'ur' ? 'ur-PK' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const m = (v: number) => formatMoney(data.currencySymbol, v);

  const nisabLabelEn =
    data.nisabBasis === 'gold'
      ? 'Gold (87.48g)'
      : data.nisabBasis === 'custom'
        ? 'Custom Nisab'
        : 'Silver (612.36g)';
  const nisabLabelUr =
    data.nisabBasis === 'gold'
      ? 'سونا (87.48 گرام)'
      : data.nisabBasis === 'custom'
        ? 'کسٹم نصاب'
        : 'چاندی (612.36 گرام)';

  const goldQtyStr = formatMetalQtyLabel(data.goldInputQty, data.goldUnit, data.lang);
  const silverQtyStr = formatMetalQtyLabel(data.silverInputQty, data.silverUnit, data.lang);

  if (data.lang === 'ur') {
    return [
      '========================================',
      '          Islam01 — زکوٰۃ مالی خلاصہ',
      '========================================',
      `تاریخ: ${dateStr}`,
      `کرنسی: ${data.currencyCode} (${data.currencySymbol})`,
      `معیارِ نصاب: ${nisabLabelUr}`,
      ...(data.nisabBasis !== 'custom'
        ? [
            `سونے کا نرخ (فی گرام): ${m(data.goldRatePerGram)}`,
            `چاندی کا نرخ (فی گرام): ${m(data.silverRatePerGram)}`,
          ]
        : []),
      '----------------------------------------',
      'اثاثوں کی تفصیل:',
      `• سونا${goldQtyStr ? ` (${goldQtyStr})` : ''}: ${m(data.goldValue)}`,
      `• چاندی${silverQtyStr ? ` (${silverQtyStr})` : ''}: ${m(data.silverValue)}`,
      `• نقد رقم اور بینک بیلنس: ${m(data.cashValue)}`,
      `• سرمایہ کاری اور تجارتی مال: ${m(data.investmentsValue)}`,
      `کل اثاثے: ${m(data.totalAssets)}`,
      `منہا شدہ واجب الادا قرض: -${m(data.liabilitiesValue)}`,
      '----------------------------------------',
      `خالص قابلِ زکوٰۃ مال: ${m(data.netWealth)}`,
      `نصاب کی حد: ${m(data.nisabThreshold)}`,
      `حیثیت: ${
        data.netWealth === 0
          ? 'کوئی اثاثہ درج نہیں'
          : data.meetsNisab
            ? 'صاحبِ نصاب (زکوٰۃ فرض ہے)'
            : 'نصاب سے کم (زکوٰۃ فرض نہیں)'
      }`,
      '----------------------------------------',
      `واجب الادا سالانہ زکوٰۃ (2.5%): ${m(data.zakatPayable)}`,
      '========================================',
      'نوٹ: زکوٰۃ اس وقت واجب ہوتی ہے جب خالص قابلِ زکوٰۃ مال',
      'پورا ایک قمری سال (حول) نصاب کی حد یا اس سے زائد رہے۔',
      'تیار کردہ: Islam01',
    ].join('\n');
  }

  return [
    '========================================',
    '        Islam01 — Zakat Summary Report',
    '========================================',
    `Date: ${dateStr}`,
    `Currency: ${data.currencyCode} (${data.currencySymbol})`,
    `Nisab Basis: ${nisabLabelEn}`,
    ...(data.nisabBasis !== 'custom'
      ? [
          `Gold Rate / Gram: ${m(data.goldRatePerGram)}`,
          `Silver Rate / Gram: ${m(data.silverRatePerGram)}`,
        ]
      : []),
    '----------------------------------------',
    'Assets Breakdown:',
    `- Gold Holdings${goldQtyStr ? ` (${goldQtyStr})` : ''}: ${m(data.goldValue)}`,
    `- Silver Holdings${silverQtyStr ? ` (${silverQtyStr})` : ''}: ${m(data.silverValue)}`,
    `- Cash & Bank Balances: ${m(data.cashValue)}`,
    `- Investments & Business Stock: ${m(data.investmentsValue)}`,
    `Total Gross Assets: ${m(data.totalAssets)}`,
    `Less Deductible Liabilities: -${m(data.liabilitiesValue)}`,
    '----------------------------------------',
    `Net Zakatable Wealth: ${m(data.netWealth)}`,
    `Nisab Threshold: ${m(data.nisabThreshold)}`,
    `Status: ${
      data.netWealth === 0
        ? 'No assets entered'
        : data.meetsNisab
          ? 'Meets Nisab — Zakat Payable'
          : 'Below Nisab — No Zakat Due'
    }`,
    '----------------------------------------',
    `Annual Zakat Payable (2.5%): ${m(data.zakatPayable)}`,
    '========================================',
    'Reminder: Zakat is obligatory when net zakatable wealth remains',
    'at or above Nisab for one full lunar year (Hawl).',
    'Generated by Islam01',
  ].join('\n');
}

export function exportZakatTextFile(data: ZakatExportPayload): void {
  const text = buildZakatTextReport(data);
  const blob = new Blob([`\uFEFF${text}`], { type: 'text/plain;charset=utf-8' });
  triggerBlobDownload(blob, `islam01-zakat-summary-${formatIsoDate(new Date())}.txt`);
}

function loadBrandLogoImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 2200);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function createSinglePagePdfFromJpeg(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number
): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  // Standard A4 in PDF points (595.28 x 841.89)
  const pageWidth = 595.28;
  const pageHeight = 841.89;

  const contentStreamStr = `q\n${pageWidth.toFixed(2)} 0 0 ${pageHeight.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentStreamBytes = encoder.encode(contentStreamStr);

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    cursor += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    cursor += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // 1: Catalog
  offsets[1] = cursor;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = cursor;
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets[3] = cursor;
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (/DCTDecode)
  offsets[4] = cursor;
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream
  offsets[5] = cursor;
  pushStr(`5 0 obj\n<< /Length ${contentStreamBytes.length} >>\nstream\n`);
  pushBytes(contentStreamBytes);
  pushStr('endstream\nendobj\n');

  const xrefOffset = cursor;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const buffer = new ArrayBuffer(cursor);
  const out = new Uint8Array(buffer);
  let writePos = 0;
  for (const c of chunks) {
    out.set(c, writePos);
    writePos += c.length;
  }
  return out;
}

export async function exportZakatPdfFile(data: ZakatExportPayload): Promise<void> {
  const isUr = data.lang === 'ur';
  const now = new Date();
  const dateStr = now.toLocaleDateString(isUr ? 'ur-PK' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const m = (v: number) => formatMoney(data.currencySymbol, v);

  // Crisp A4 150-DPI Canvas (1240 x 1754)
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const fontLatin = '"Roboto", "Plus Jakarta Sans", system-ui, sans-serif';
  const fontBody = isUr
    ? `"Noto Naskh Arabic", "Noto Nastaliq Urdu", ${fontLatin}`
    : fontLatin;

  // Clean white paper canvas
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // Top Branded Banner (#0b5d57 -> #0a2f4a)
  const bannerH = 216;
  const headerGrad = ctx.createLinearGradient(0, 0, W, bannerH);
  headerGrad.addColorStop(0, '#0b5d57');
  headerGrad.addColorStop(1, '#0a2f4a');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 0, W, bannerH);

  // Gold bottom accent strip under header
  ctx.fillStyle = '#c89b3c';
  ctx.fillRect(0, bannerH, W, 6);

  // Load Islam01 logo & draw inside rounded white badge
  const logoImg = await loadBrandLogoImage(ISLAM01_LOGO_SRC);
  const logoSize = 112;
  const logoX = 72;
  const logoY = 52;

  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 24);
    ctx.clip();
    // Slight zoom matching MasjidBrandLogo (scale 1.24)
    const drawScale = 1.24;
    const sw = logoSize * drawScale;
    const sh = logoSize * drawScale;
    ctx.drawImage(
      logoImg,
      logoX - (sw - logoSize) / 2,
      logoY - (sh - logoSize) / 2,
      sw,
      sh
    );
    ctx.restore();
  } else {
    ctx.fillStyle = '#0b5d57';
    ctx.font = `700 40px ${fontLatin}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('01', logoX + logoSize / 2, logoY + logoSize / 2);
  }

  // Brand Title & Document Subtitle
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f3d58a';
  ctx.font = `700 50px "Amiri", "Roboto", serif`;
  ctx.fillText('Islam01', logoX + logoSize + 28, 108);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `600 24px ${fontBody}`;
  ctx.fillText(
    isUr ? 'زکوٰۃ مالی خلاصہ اور ریکارڈ' : 'Zakat Financial Summary & Record',
    logoX + logoSize + 28,
    148
  );

  // Date & Currency Pill in top-right of banner
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.84)';
  ctx.font = `500 21px ${fontBody}`;
  ctx.fillText(dateStr, W - 72, 96);
  ctx.fillStyle = '#f3d58a';
  ctx.font = `700 22px ${fontLatin}`;
  ctx.fillText(`${data.currencyCode} (${data.currencySymbol})`, W - 72, 134);

  // Zakat Payable Summary Hero Card
  const padX = 72;
  const contentW = W - padX * 2;
  let y = bannerH + 56;

  drawRoundedRect(ctx, padX, y, contentW, 290, 24);
  ctx.fillStyle = '#f4f8f7';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#cfe0dc';
  ctx.stroke();

  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.textAlign = isUr ? 'right' : 'left';
  const labelAnchorX = isUr ? W - padX - 36 : padX + 36;

  ctx.fillStyle = '#50616b';
  ctx.font = `600 22px ${fontBody}`;
  ctx.fillText(
    isUr ? 'واجب الادا سالانہ زکوٰۃ (2.5%)' : 'Annual Zakat Payable (2.5%)',
    labelAnchorX,
    y + 54
  );

  // Status text on opposite side
  ctx.textAlign = isUr ? 'left' : 'right';
  const statusAnchorX = isUr ? padX + 36 : W - padX - 36;
  ctx.fillStyle =
    data.netWealth === 0 ? '#64748b' : data.meetsNisab ? '#0b5d57' : '#b45309';
  ctx.font = `700 21px ${fontBody}`;
  ctx.fillText(
    data.netWealth === 0
      ? isUr
        ? 'کوئی اثاثہ درج نہیں'
        : 'No assets entered'
      : data.meetsNisab
        ? isUr
          ? 'صاحبِ نصاب · زکوٰۃ فرض ہے'
          : 'Meets Nisab · Zakat Due'
        : isUr
          ? 'نصاب سے کم · زکوٰۃ فرض نہیں'
          : 'Below Nisab · No Zakat Due',
    statusAnchorX,
    y + 54
  );

  // Large Zakat Payable Number
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = data.meetsNisab && data.zakatPayable > 0 ? '#0b5d57' : '#111827';
  ctx.font = `700 72px ${fontLatin}`;
  ctx.fillText(m(data.zakatPayable), padX + 36, y + 148);

  // Progress bar toward Nisab
  const barX = padX + 36;
  const barY = y + 184;
  const barW = contentW - 72;
  const barH = 14;
  drawRoundedRect(ctx, barX, barY, barW, barH, 7);
  ctx.fillStyle = '#dde7e4';
  ctx.fill();

  const pct =
    data.nisabThreshold > 0
      ? Math.min(1, Math.max(0, data.netWealth / data.nisabThreshold))
      : 0;
  if (pct > 0) {
    drawRoundedRect(ctx, barX, barY, Math.max(14, barW * pct), barH, 7);
    ctx.fillStyle = data.meetsNisab ? '#0b5d57' : '#94a3b8';
    ctx.fill();
  }

  // Net Wealth & Nisab Threshold below bar
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.textAlign = isUr ? 'right' : 'left';
  ctx.fillStyle = '#334155';
  ctx.font = `600 22px ${fontBody}`;
  ctx.fillText(
    `${isUr ? 'خالص قابلِ زکوٰۃ مال:' : 'Net Zakatable Wealth:'} ${m(data.netWealth)}`,
    labelAnchorX,
    y + 248
  );

  ctx.textAlign = isUr ? 'left' : 'right';
  ctx.fillText(
    `${isUr ? 'نصاب کی حد:' : 'Nisab Threshold:'} ${m(data.nisabThreshold)}`,
    statusAnchorX,
    y + 248
  );

  // Breakdown Section Header
  y += 348;
  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.textAlign = isUr ? 'right' : 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 28px ${fontBody}`;
  ctx.fillText(
    isUr ? 'مالی تفصیلات اور حساب' : 'Assets & Calculation Breakdown',
    isUr ? W - padX : padX,
    y
  );

  y += 26;

  const nisabBasisText =
    data.nisabBasis === 'gold'
      ? isUr
        ? 'سونا (87.48 گرام)'
        : 'Gold Standard (87.48g)'
      : data.nisabBasis === 'custom'
        ? isUr
          ? 'کسٹم نصاب'
          : 'Custom Nisab Amount'
        : isUr
          ? 'چاندی (612.36 گرام)'
          : 'Silver Standard (612.36g)';

  const goldQtyStr = formatMetalQtyLabel(data.goldInputQty, data.goldUnit, data.lang);
  const silverQtyStr = formatMetalQtyLabel(data.silverInputQty, data.silverUnit, data.lang);

  const rows: { label: string; value: string; bold?: boolean; highlight?: boolean }[] = [
    {
      label: isUr ? 'معیارِ نصاب' : 'Nisab Standard',
      value: nisabBasisText,
    },
    ...(data.nisabBasis !== 'custom'
      ? [
          {
            label: isUr ? 'موجودہ نرخ (سونا / چاندی فی گرام)' : 'Rates Used (Gold / Silver per g)',
            value: `${m(data.goldRatePerGram)}  /  ${m(data.silverRatePerGram)}`,
          },
        ]
      : []),
    {
      label: `${isUr ? 'سونے کے اثاثے' : 'Gold Holdings'}${goldQtyStr ? ` (${goldQtyStr})` : ''}`,
      value: m(data.goldValue),
    },
    {
      label: `${isUr ? 'چاندی کے اثاثے' : 'Silver Holdings'}${silverQtyStr ? ` (${silverQtyStr})` : ''}`,
      value: m(data.silverValue),
    },
    {
      label: isUr ? 'نقد رقم اور بینک بیلنس' : 'Cash & Bank Balances',
      value: m(data.cashValue),
    },
    {
      label: isUr ? 'سرمایہ کاری اور تجارتی مال' : 'Investments & Business Stock',
      value: m(data.investmentsValue),
    },
    {
      label: isUr ? 'کل مجموعی اثاثے' : 'Total Gross Assets',
      value: m(data.totalAssets),
      bold: true,
    },
    {
      label: isUr ? 'منہا شدہ واجب الادا قرض / اخراجات' : 'Less: Short-Term Liabilities / Debts',
      value: data.liabilitiesValue > 0 ? `- ${m(data.liabilitiesValue)}` : m(0),
    },
    {
      label: isUr ? 'خالص قابلِ زکوٰۃ مال' : 'Net Zakatable Wealth',
      value: m(data.netWealth),
      bold: true,
    },
    {
      label: isUr ? 'نصاب کی مقررہ حد' : 'Applicable Nisab Threshold',
      value: m(data.nisabThreshold),
    },
    {
      label: isUr ? 'واجب الادا زکوٰۃ (2.5%)' : 'Final Zakat Payable (2.5%)',
      value: m(data.zakatPayable),
      bold: true,
      highlight: true,
    },
  ];

  const rowH = 68;
  const tableH = rows.length * rowH;

  drawRoundedRect(ctx, padX, y, contentW, tableH, 20);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#dbe2ea';
  ctx.stroke();

  rows.forEach((row, idx) => {
    const ry = y + idx * rowH;
    ctx.save();
    drawRoundedRect(ctx, padX, y, contentW, tableH, 20);
    ctx.clip();

    if (row.highlight) {
      ctx.fillStyle = '#e8f3f1';
      ctx.fillRect(padX, ry, contentW, rowH);
    } else if (idx % 2 === 1) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(padX, ry, contentW, rowH);
    }

    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(padX, ry);
      ctx.lineTo(padX + contentW, ry);
      ctx.strokeStyle = '#e5e9f0';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();

    const textY = ry + 42;
    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.textAlign = isUr ? 'right' : 'left';
    ctx.fillStyle = row.highlight ? '#0b5d57' : row.bold ? '#0f172a' : '#334155';
    ctx.font = `${row.bold ? 700 : 500} 22px ${fontBody}`;
    ctx.fillText(row.label, isUr ? W - padX - 28 : padX + 28, textY);

    ctx.direction = 'ltr';
    ctx.textAlign = isUr ? 'left' : 'right';
    ctx.fillStyle = row.highlight ? '#0b5d57' : '#0f172a';
    ctx.font = `${row.bold ? 700 : 600} 23px ${fontLatin}`;
    ctx.fillText(row.value, isUr ? padX + 28 : W - padX - 28, textY);
  });

  // Fiqh Reminder Box
  y += tableH + 46;
  drawRoundedRect(ctx, padX, y, contentW, 134, 18);
  ctx.fillStyle = '#fdfaf2';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#e7d7ad';
  ctx.stroke();

  ctx.direction = isUr ? 'rtl' : 'ltr';
  ctx.textAlign = isUr ? 'right' : 'left';
  ctx.fillStyle = '#7a5c14';
  ctx.font = `700 20px ${fontBody}`;
  ctx.fillText(
    isUr ? 'شرعی یاددہانی (نصاب اور حول)' : 'Shariah Reminder (Nisab & Hawl)',
    isUr ? W - padX - 26 : padX + 26,
    y + 42
  );

  ctx.fillStyle = '#5c4d26';
  ctx.font = `500 19px ${fontBody}`;
  if (isUr) {
    ctx.fillText(
      'زکوٰۃ تب فرض ہوتی ہے جب خالص قابلِ زکوٰۃ مال نصاب (87.48 گرام سونا یا 612.36 گرام چاندی)',
      W - padX - 26,
      y + 78
    );
    ctx.fillText(
      'کے برابر یا اس سے زائد ہو اور اس پر ایک پورا قمری سال گزر چکا ہو۔',
      W - padX - 26,
      y + 108
    );
  } else {
    ctx.fillText(
      'Zakat becomes obligatory when net zakatable wealth remains at or above Nisab',
      padX + 26,
      y + 78
    );
    ctx.fillText(
      '(87.48g gold or 612.36g silver) for one complete lunar year (Hawl).',
      padX + 26,
      y + 108
    );
  }

  // Footer
  ctx.direction = 'ltr';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748b';
  ctx.font = `500 19px ${fontLatin}`;
  ctx.fillText(
    `Islam01 · Personal Zakat Financial Record · ${formatIsoDate(now)}`,
    W / 2,
    H - 54
  );

  // Convert Canvas to JPEG binary and wrap as standard A4 PDF 1.4
  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  const base64 = dataUrl.split(',')[1] || '';
  const binaryStr = atob(base64);
  const jpegBytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    jpegBytes[i] = binaryStr.charCodeAt(i);
  }

  const pdfBytes = createSinglePagePdfFromJpeg(jpegBytes, W, H);
  const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
  triggerBlobDownload(pdfBlob, `islam01-zakat-summary-${formatIsoDate(now)}.pdf`);
}
