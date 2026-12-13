import { ISLAM01_LOGO_SRC } from '../components/IconGlyph';
import type { BookmarkItem, Lang } from '../types/islam01';
import { localizeRef } from './localize';

export type BookmarksPdfScope = 'all' | 'quran' | 'hadith';

interface PdfPageImage {
  jpegBytes: Uint8Array;
  width: number;
  height: number;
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

function loadBrandLogoImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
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

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const cleanParagraphs = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (cleanParagraphs.length === 0) return [];
  const lines: string[] = [];

  for (const para of cleanParagraphs) {
    const words = para.split(' ');
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width > maxWidth) {
          let slice = '';
          for (const ch of word) {
            if (ctx.measureText(slice + ch).width > maxWidth && slice) {
              lines.push(slice);
              slice = ch;
            } else {
              slice += ch;
            }
          }
          current = slice;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function canvasToJpegBytes(canvas: HTMLCanvasElement, quality = 0.9): Uint8Array {
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataUrl.split(',')[1] || '';
  const binaryStr = atob(base64);
  const bytes = new Uint8Array(binaryStr.length);
  for (let i = 0; i < binaryStr.length; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return bytes;
}

function createMultiPagePdfFromJpegs(pages: PdfPageImage[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  // Standard A4 in PDF points (595.28 x 841.89)
  const pageWidth = 595.28;
  const pageHeight = 841.89;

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

  const pageObjectIds = pages.map((_, idx) => 3 + idx * 3);

  // 1: Catalog
  offsets[1] = cursor;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets[2] = cursor;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );

  // Page triples: Page -> Image XObject -> Content Stream
  pages.forEach((p, idx) => {
    const pageObjId = 3 + idx * 3;
    const imgObjId = pageObjId + 1;
    const contentObjId = pageObjId + 2;
    const contentStreamStr = `q\n${pageWidth.toFixed(2)} 0 0 ${pageHeight.toFixed(2)} 0 0 cm\n/Im${idx} Do\nQ\n`;
    const contentStreamBytes = encoder.encode(contentStreamStr);

    offsets[pageObjId] = cursor;
    pushStr(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] /Resources << /XObject << /Im${idx} ${imgObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );

    offsets[imgObjId] = cursor;
    pushStr(
      `${imgObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(p.jpegBytes);
    pushStr('\nendstream\nendobj\n');

    offsets[contentObjId] = cursor;
    pushStr(`${contentObjId} 0 obj\n<< /Length ${contentStreamBytes.length} >>\nstream\n`);
    pushBytes(contentStreamBytes);
    pushStr('\nendstream\nendobj\n');
  });

  const totalObjects = 3 + pages.length * 3;
  const xrefOffset = cursor;
  pushStr(`xref\n0 ${totalObjects}\n0000000000 65535 f \n`);
  for (let i = 1; i < totalObjects; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  const buffer = new ArrayBuffer(cursor);
  const out = new Uint8Array(buffer);
  let writePos = 0;
  for (const c of chunks) {
    out.set(c, writePos);
    writePos += c.length;
  }
  return out;
}

interface RenderBlockSectionHeader {
  kind: 'section';
  title: string;
  count: number;
  accent: string;
}

interface RenderBlockEntry {
  kind: 'entry';
  indexNum: number;
  item: BookmarkItem;
  arLines: string[];
  trLines: string[];
  trIsRtl: boolean;
  cardHeight: number;
}

type RenderBlock = RenderBlockSectionHeader | RenderBlockEntry;

export async function exportBookmarksPdfFile(params: {
  bookmarks: BookmarkItem[];
  lang: Lang;
  scope?: BookmarksPdfScope;
}): Promise<{ count: number }> {
  const { bookmarks, lang, scope = 'all' } = params;
  const isUr = lang === 'ur';

  const scoped =
    scope === 'all' ? bookmarks : bookmarks.filter((bm) => bm.type === scope);
  if (scoped.length === 0) {
    throw new Error('No bookmarks available to export.');
  }

  // Ensure Arabic & Urdu webfont subsets are activated before measuring or painting
  if (typeof document !== 'undefined' && 'fonts' in document) {
    const arSample = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﷺ';
    const urSample = 'اردو ترجمہ حدیث نبوی ﷺ گ ہ ے';
    try {
      await Promise.all([
        document.fonts.ready,
        document.fonts.load('700 28px "Scheherazade New"', arSample),
        document.fonts.load('700 28px "Amiri"', arSample),
        document.fonts.load('700 26px "Noto Naskh Arabic"', arSample),
        document.fonts.load('400 22px "Noto Naskh Arabic"', urSample),
        document.fonts.load('700 24px "Plus Jakarta Sans"', 'Islam01 Saved Collection'),
      ]);
    } catch {
      // Proceed with available fonts
    }
  }

  const logoImg = await loadBrandLogoImage(ISLAM01_LOGO_SRC);
  const now = new Date();
  const dateStr = now.toLocaleDateString(isUr ? 'ur-PK' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // A4 150-DPI Canvas (1240 x 1754)
  const W = 1240;
  const H = 1754;
  const padX = 68;
  const contentW = W - padX * 2;
  const cardInnerPadX = 32;
  const textMaxW = contentW - cardInnerPadX * 2;
  const footerReserve = 94;
  const maxContentY = H - footerReserve;

  const fontLatin = '"Plus Jakarta Sans", "Roboto", system-ui, sans-serif';
  const fontArabic = '"Scheherazade New", "Amiri", "Noto Naskh Arabic", serif';
  const fontUrdu = '"Noto Naskh Arabic", "Noto Nastaliq Urdu", serif';
  const fontBody = isUr ? `${fontUrdu}, ${fontLatin}` : fontLatin;

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = W;
  measureCanvas.height = H;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const quranItems = scoped.filter((b) => b.type === 'quran');
  const hadithItems = scoped.filter((b) => b.type === 'hadith');

  const arFontSize = 29;
  const arLineH = 54;
  const trFontSizeUr = 22;
  const trLineHUr = 41;
  const trFontSizeEn = 20;
  const trLineHEn = 32;

  const buildEntryBlock = (bm: BookmarkItem, indexNum: number): RenderBlockEntry => {
    mCtx.font = `700 ${arFontSize}px ${fontArabic}`;
    const rawArLines = bm.arabic ? wrapTextLines(mCtx, bm.arabic, textMaxW) : [];

    const trText = (bm.translation || '').trim();
    const trIsRtl = /[\u0600-\u06FF]/.test(trText);
    mCtx.font = trIsRtl
      ? `400 ${trFontSizeUr}px ${fontUrdu}`
      : `400 ${trFontSizeEn}px ${fontLatin}`;
    const rawTrLines = trText ? wrapTextLines(mCtx, trText, textMaxW) : [];

    // Cap extreme single entries to fit cleanly within one A4 content body
    const arLines = rawArLines.slice(0, 14);
    if (rawArLines.length > 14 && arLines.length > 0) {
      arLines[arLines.length - 1] = `${arLines[arLines.length - 1]} …`;
    }
    const trLines = rawTrLines.slice(0, 18);
    if (rawTrLines.length > 18 && trLines.length > 0) {
      trLines[trLines.length - 1] = `${trLines[trLines.length - 1]} …`;
    }

    const headerBarH = 56;
    const topPadAfterHeader = 22;
    const arH = arLines.length * arLineH;
    const midRuleH = arLines.length > 0 && trLines.length > 0 ? 22 : 0;
    const trH = trLines.length * (trIsRtl ? trLineHUr : trLineHEn);
    const bottomPad = 24;

    const cardHeight = headerBarH + topPadAfterHeader + arH + midRuleH + trH + bottomPad;

    return {
      kind: 'entry',
      indexNum,
      item: bm,
      arLines,
      trLines,
      trIsRtl,
      cardHeight,
    };
  };

  const blocks: RenderBlock[] = [];
  if (quranItems.length > 0) {
    blocks.push({
      kind: 'section',
      title: isUr ? 'محفوظ قرآنی آیات' : 'Bookmarked Quran Verses',
      count: quranItems.length,
      accent: '#0b5d57',
    });
    quranItems.forEach((bm, idx) => blocks.push(buildEntryBlock(bm, idx + 1)));
  }

  if (hadithItems.length > 0) {
    blocks.push({
      kind: 'section',
      title: isUr ? 'محفوظ احادیثِ مبارکہ' : 'Saved Hadith Collection',
      count: hadithItems.length,
      accent: '#8d620d',
    });
    hadithItems.forEach((bm, idx) => blocks.push(buildEntryBlock(bm, idx + 1)));
  }

  const docTitle =
    scope === 'quran'
      ? isUr
        ? 'قرآنی آیات کا محفوظ ذخیرہ'
        : 'Bookmarked Quran Verses'
      : scope === 'hadith'
        ? isUr
          ? 'احادیثِ مبارکہ کا محفوظ ذخیرہ'
          : 'Saved Hadith Collection'
        : isUr
          ? 'قرآن و حدیث کا محفوظ ذخیرہ'
          : 'Saved Quran & Hadith Collection';

  const drawCoverHeader = (ctx: CanvasRenderingContext2D): number => {
    const bannerH = 204;
    const headerGrad = ctx.createLinearGradient(0, 0, W, bannerH);
    headerGrad.addColorStop(0, '#0b5d57');
    headerGrad.addColorStop(1, '#0a2f4a');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, W, bannerH);

    ctx.fillStyle = '#c89b3c';
    ctx.fillRect(0, bannerH, W, 5);

    const logoSize = 104;
    const logoX = padX;
    const logoY = 50;

    drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 24);
      ctx.clip();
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
      ctx.font = `700 38px ${fontLatin}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('01', logoX + logoSize / 2, logoY + logoSize / 2);
    }

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f3d58a';
    ctx.font = `700 46px "Amiri", ${fontLatin}`;
    ctx.fillText('Islam01', logoX + logoSize + 26, 98);

    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.font = `700 25px ${fontBody}`;
    ctx.fillText(docTitle, logoX + logoSize + 26, 138);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.font = `500 20px ${fontBody}`;
    ctx.fillText(dateStr, W - padX, 94);

    ctx.fillStyle = '#f3d58a';
    ctx.font = `700 21px ${fontBody}`;
    ctx.fillText(
      isUr
        ? `کل محفوظ اندراجات: ${scoped.length}`
        : `Total Saved: ${scoped.length}`,
      W - padX,
      134
    );

    // Compact summary bar below cover banner
    const barY = bannerH + 26;
    const barH = 60;
    drawRoundedRect(ctx, padX, barY, contentW, barH, 16);
    ctx.fillStyle = '#f4f8f7';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#d3e1dd';
    ctx.stroke();

    const summaryParts = [
      quranItems.length > 0
        ? isUr
          ? `قرآنی آیات: ${quranItems.length}`
          : `Quran Verses: ${quranItems.length}`
        : '',
      hadithItems.length > 0
        ? isUr
          ? `احادیث: ${hadithItems.length}`
          : `Saved Hadiths: ${hadithItems.length}`
        : '',
      isUr ? 'ذاتی مطالعہ ریکارڈ' : 'Personal Study Archive',
    ].filter(Boolean);

    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0b5d57';
    ctx.font = `700 20px ${fontBody}`;
    ctx.fillText(summaryParts.join('   ·   '), W / 2, barY + barH / 2);

    return barY + barH + 28;
  };

  const drawContinuationHeader = (ctx: CanvasRenderingContext2D): number => {
    ctx.fillStyle = '#f8fafb';
    ctx.fillRect(0, 0, W, 94);
    ctx.fillStyle = '#0b5d57';
    ctx.fillRect(0, 0, W, 6);

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#0b5d57';
    ctx.font = `700 24px "Amiri", ${fontLatin}`;
    ctx.fillText('Islam01', padX, 52);

    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#475569';
    ctx.font = `600 19px ${fontBody}`;
    ctx.fillText(docTitle, W - padX, 52);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, 94);
    ctx.lineTo(W - padX, 94);
    ctx.stroke();

    return 122;
  };

  // Paginate blocks onto logical canvas pages so we know total page count first
  interface PagePlan {
    isFirst: boolean;
    items: { block: RenderBlock; y: number }[];
  }

  const pagePlans: PagePlan[] = [];
  let currentPlan: PagePlan = { isFirst: true, items: [] };
  let cursorY = 204 + 26 + 60 + 28; // matches drawCoverHeader return

  const startNewPage = () => {
    pagePlans.push(currentPlan);
    currentPlan = { isFirst: false, items: [] };
    cursorY = 122; // matches drawContinuationHeader return
  };

  for (let i = 0; i < blocks.length; i++) {
    const blk = blocks[i];
    if (blk.kind === 'section') {
      const secH = 54;
      const nextEntry = blocks[i + 1];
      const neededWithNext =
        nextEntry && nextEntry.kind === 'entry'
          ? secH + Math.min(nextEntry.cardHeight, 260)
          : secH;

      if (cursorY + neededWithNext > maxContentY && currentPlan.items.length > 0) {
        startNewPage();
      }
      currentPlan.items.push({ block: blk, y: cursorY });
      cursorY += secH;
    } else {
      if (cursorY + blk.cardHeight > maxContentY && currentPlan.items.length > 0) {
        startNewPage();
      }
      currentPlan.items.push({ block: blk, y: cursorY });
      cursorY += blk.cardHeight + 22;
    }
  }
  if (currentPlan.items.length > 0 || pagePlans.length === 0) {
    pagePlans.push(currentPlan);
  }

  const totalPages = pagePlans.length;
  const renderedPages: PdfPageImage[] = [];

  for (let pIdx = 0; pIdx < totalPages; pIdx++) {
    const plan = pagePlans[pIdx];
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    // Clean crisp paper background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);

    if (plan.isFirst) {
      drawCoverHeader(ctx);
    } else {
      drawContinuationHeader(ctx);
    }

    for (const entry of plan.items) {
      if (entry.block.kind === 'section') {
        const { title, count, accent } = entry.block;
        const sy = entry.y;
        ctx.save();
        ctx.direction = isUr ? 'rtl' : 'ltr';
        ctx.textAlign = isUr ? 'right' : 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = accent;
        ctx.font = `700 26px ${fontBody}`;
        ctx.fillText(title, isUr ? W - padX : padX, sy + 22);

        ctx.textAlign = isUr ? 'left' : 'right';
        ctx.fillStyle = '#64748b';
        ctx.font = `600 19px ${fontBody}`;
        ctx.fillText(
          isUr ? `${count} اندراجات` : `${count} ${count === 1 ? 'entry' : 'entries'}`,
          isUr ? padX : W - padX,
          sy + 22
        );

        ctx.strokeStyle = accent === '#0b5d57' ? '#cfe0dc' : '#e6d8b3';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX, sy + 44);
        ctx.lineTo(W - padX, sy + 44);
        ctx.stroke();
        ctx.restore();
      } else {
        const { indexNum, item, arLines, trLines, trIsRtl, cardHeight } = entry.block;
        const cy = entry.y;
        const isQuran = item.type === 'quran';

        // Outer card frame
        drawRoundedRect(ctx, padX, cy, contentW, cardHeight, 20);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = isQuran ? '#d3e1dd' : '#e5dcc3';
        ctx.stroke();

        // Subtle tinted header strip inside card
        ctx.save();
        drawRoundedRect(ctx, padX, cy, contentW, cardHeight, 20);
        ctx.clip();
        ctx.fillStyle = isQuran ? '#f4f8f7' : '#fbf8ef';
        ctx.fillRect(padX, cy, contentW, 56);
        ctx.strokeStyle = isQuran ? '#e0ebe8' : '#efe7d2';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, cy + 56);
        ctx.lineTo(padX + contentW, cy + 56);
        ctx.stroke();
        ctx.restore();

        // Header badge + title + reference
        const localizedTitle = localizeRef(item.title, lang) || (isQuran ? 'Quran' : 'Hadith');
        const localizedRef = localizeRef(item.reference, lang);
        const badgeText = String(indexNum).padStart(2, '0');

        ctx.save();
        if (isUr) {
          const badgeX = W - padX - 66;
          drawRoundedRect(ctx, badgeX, cy + 12, 42, 32, 16);
          ctx.fillStyle = isQuran ? '#0b5d57' : '#8d620d';
          ctx.fill();

          ctx.direction = 'ltr';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 16px ${fontLatin}`;
          ctx.fillText(badgeText, badgeX + 21, cy + 28);

          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.fillStyle = '#0f172a';
          ctx.font = `700 20px ${fontBody}`;
          ctx.fillText(localizedTitle, badgeX - 14, cy + 28, contentW * 0.48);

          if (localizedRef) {
            ctx.textAlign = 'left';
            ctx.fillStyle = isQuran ? '#0b5d57' : '#8d620d';
            ctx.font = `600 17px ${fontBody}`;
            ctx.fillText(localizedRef, padX + 24, cy + 28, contentW * 0.36);
          }
        } else {
          const badgeX = padX + 24;
          drawRoundedRect(ctx, badgeX, cy + 12, 42, 32, 16);
          ctx.fillStyle = isQuran ? '#0b5d57' : '#8d620d';
          ctx.fill();

          ctx.direction = 'ltr';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#ffffff';
          ctx.font = `700 16px ${fontLatin}`;
          ctx.fillText(badgeText, badgeX + 21, cy + 28);

          ctx.textAlign = 'left';
          ctx.fillStyle = '#0f172a';
          ctx.font = `700 20px ${fontLatin}`;
          ctx.fillText(localizedTitle, badgeX + 56, cy + 28, contentW * 0.48);

          if (localizedRef) {
            ctx.textAlign = 'right';
            ctx.fillStyle = isQuran ? '#0b5d57' : '#8d620d';
            ctx.font = `600 17px ${fontLatin}`;
            ctx.fillText(localizedRef, W - padX - 24, cy + 28, contentW * 0.36);
          }
        }
        ctx.restore();

        let bodyY = cy + 56 + 22;

        // Arabic text
        if (arLines.length > 0) {
          ctx.save();
          ctx.direction = 'rtl';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          ctx.fillStyle = isQuran ? '#094742' : '#0f172a';
          ctx.font = `700 ${arFontSize}px ${fontArabic}`;
          for (const line of arLines) {
            ctx.fillText(line, W - padX - cardInnerPadX, bodyY, textMaxW);
            bodyY += arLineH;
          }
          ctx.restore();
        }

        // Divider between Arabic and translation
        if (arLines.length > 0 && trLines.length > 0) {
          ctx.save();
          ctx.strokeStyle = '#e5e9f0';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(padX + cardInnerPadX, bodyY + 9);
          ctx.lineTo(W - padX - cardInnerPadX, bodyY + 9);
          ctx.stroke();
          ctx.restore();
          bodyY += 22;
        }

        // Translation text
        if (trLines.length > 0) {
          ctx.save();
          ctx.direction = trIsRtl ? 'rtl' : 'ltr';
          ctx.textAlign = trIsRtl ? 'right' : 'left';
          ctx.textBaseline = 'top';
          ctx.fillStyle = '#334155';
          ctx.font = trIsRtl
            ? `400 ${trFontSizeUr}px ${fontUrdu}`
            : `400 ${trFontSizeEn}px ${fontLatin}`;
          const txAnchor = trIsRtl ? W - padX - cardInnerPadX : padX + cardInnerPadX;
          const lineStep = trIsRtl ? trLineHUr : trLineHEn;
          for (const line of trLines) {
            ctx.fillText(line, txAnchor, bodyY, textMaxW);
            bodyY += lineStep;
          }
          ctx.restore();
        }
      }
    }

    // Consistent Page Footer
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX, H - 72);
    ctx.lineTo(W - padX, H - 72);
    ctx.stroke();

    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#64748b';
    ctx.font = `500 17px ${fontLatin}`;
    ctx.fillText(`Islam01 · Quran · Hadith · Ibadaat · ${formatIsoDate(now)}`, padX, H - 42);

    ctx.direction = isUr ? 'rtl' : 'ltr';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#475569';
    ctx.font = `600 17px ${fontBody}`;
    ctx.fillText(
      isUr ? `صفحہ ${pIdx + 1} از ${totalPages}` : `Page ${pIdx + 1} of ${totalPages}`,
      W - padX,
      H - 42
    );

    renderedPages.push({
      jpegBytes: canvasToJpegBytes(canvas, 0.9),
      width: W,
      height: H,
    });
  }

  const pdfBytes = createMultiPagePdfFromJpegs(renderedPages);
  const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
  const slug =
    scope === 'quran'
      ? 'bookmarked-verses'
      : scope === 'hadith'
        ? 'saved-hadiths'
        : 'saved-collection';
  triggerBlobDownload(pdfBlob, `islam01-${slug}-${formatIsoDate(now)}.pdf`);

  return { count: scoped.length };
}
