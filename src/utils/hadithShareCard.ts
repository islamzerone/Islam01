import { ISLAM01_LOGO_SRC } from '../components/IconGlyph';
import type { HadithItem, Lang } from '../types/islam01';
import { localizeHadithGrade, localizeRef } from './localize';

export type ShareCardThemeId = 'emerald' | 'ivory' | 'midnight' | 'sapphire' | 'olive';
export type ShareCardFormatId = 'portrait' | 'square' | 'story';
export type ShareCardArabicFontId = 'scheherazade' | 'amiri' | 'naskh';
export type ShareCardUrduFontId = 'nastaliq' | 'gulzar' | 'naskh';

export interface ShareCardTheme {
  id: ShareCardThemeId;
  nameEn: string;
  nameUr: string;
  bgTop: string;
  bgBottom: string;
  glowColor: string;
  panelFill: string;
  panelStroke: string;
  frameColor: string;
  accentColor: string;
  arabicColor: string;
  urduColor: string;
  mutedColor: string;
  swatch: string;
  isLight: boolean;
}

export const SHARE_CARD_THEMES: ShareCardTheme[] = [
  {
    id: 'emerald',
    nameEn: 'Emerald',
    nameUr: 'زمرد',
    bgTop: '#0b5c54',
    bgBottom: '#06202e',
    glowColor: 'rgba(243, 213, 138, 0.16)',
    panelFill: 'rgba(5, 24, 34, 0.24)',
    panelStroke: 'rgba(243, 213, 138, 0.18)',
    frameColor: 'rgba(243, 213, 138, 0.42)',
    accentColor: '#f3d58a',
    arabicColor: '#ffffff',
    urduColor: '#e8f3ed',
    mutedColor: 'rgba(228, 239, 233, 0.8)',
    swatch: 'linear-gradient(135deg, #0b5c54, #06202e)',
    isLight: false,
  },
  {
    id: 'ivory',
    nameEn: 'Parchment',
    nameUr: 'کلاسک ورق',
    bgTop: '#fdfbf5',
    bgBottom: '#efe5ce',
    glowColor: 'rgba(11, 93, 87, 0.08)',
    panelFill: 'rgba(255, 255, 255, 0.56)',
    panelStroke: 'rgba(154, 111, 18, 0.2)',
    frameColor: 'rgba(154, 111, 18, 0.36)',
    accentColor: '#8d620d',
    arabicColor: '#094742',
    urduColor: '#1f2830',
    mutedColor: '#57606a',
    swatch: 'linear-gradient(135deg, #fdfbf5, #e9dec5)',
    isLight: true,
  },
  {
    id: 'midnight',
    nameEn: 'Midnight Gold',
    nameUr: 'شبِ زریں',
    bgTop: '#19150e',
    bgBottom: '#080705',
    glowColor: 'rgba(243, 213, 138, 0.14)',
    panelFill: 'rgba(255, 244, 214, 0.04)',
    panelStroke: 'rgba(243, 213, 138, 0.2)',
    frameColor: 'rgba(235, 192, 90, 0.42)',
    accentColor: '#f5d78e',
    arabicColor: '#fcf8ec',
    urduColor: '#e6dcc5',
    mutedColor: 'rgba(228, 218, 194, 0.78)',
    swatch: 'linear-gradient(135deg, #272013, #080705)',
    isLight: false,
  },
  {
    id: 'sapphire',
    nameEn: 'Sapphire',
    nameUr: 'شاہی نیلم',
    bgTop: '#1a4999',
    bgBottom: '#08183a',
    glowColor: 'rgba(230, 192, 106, 0.16)',
    panelFill: 'rgba(6, 17, 44, 0.28)',
    panelStroke: 'rgba(240, 204, 120, 0.2)',
    frameColor: 'rgba(240, 204, 120, 0.4)',
    accentColor: '#f2cf7e',
    arabicColor: '#ffffff',
    urduColor: '#e7eef9',
    mutedColor: 'rgba(229, 236, 248, 0.8)',
    swatch: 'linear-gradient(135deg, #1a4999, #08183a)',
    isLight: false,
  },
  {
    id: 'olive',
    nameEn: 'Madinah Olive',
    nameUr: 'زیتونی',
    bgTop: '#243b2c',
    bgBottom: '#0d1912',
    glowColor: 'rgba(232, 201, 132, 0.14)',
    panelFill: 'rgba(9, 20, 14, 0.26)',
    panelStroke: 'rgba(232, 201, 132, 0.2)',
    frameColor: 'rgba(232, 201, 132, 0.38)',
    accentColor: '#ebd08d',
    arabicColor: '#faf8f1',
    urduColor: '#e5ece2',
    mutedColor: 'rgba(220, 232, 220, 0.78)',
    swatch: 'linear-gradient(135deg, #243b2c, #0d1912)',
    isLight: false,
  },
];

export const SHARE_CARD_FORMATS: {
  id: ShareCardFormatId;
  width: number;
  height: number;
  labelEn: string;
  labelUr: string;
}[] = [
  { id: 'portrait', width: 1080, height: 1350, labelEn: 'Post (4:5)', labelUr: 'پوسٹ (4:5)' },
  { id: 'square', width: 1080, height: 1080, labelEn: 'Square (1:1)', labelUr: 'اسکوائر (1:1)' },
  { id: 'story', width: 1080, height: 1920, labelEn: 'Story (9:16)', labelUr: 'اسٹوری (9:16)' },
];

export const SHARE_CARD_ARABIC_FONTS: {
  id: ShareCardArabicFontId;
  labelEn: string;
  labelUr: string;
  stack: string;
  loadFamily: string;
  weight: string;
  scaleFactor: number;
  lineRatio: number;
}[] = [
  {
    id: 'scheherazade',
    labelEn: 'Scheherazade',
    labelUr: 'شہرزاد',
    stack: '"Scheherazade New", "Amiri", "Noto Naskh Arabic", serif',
    loadFamily: 'Scheherazade New',
    weight: '700',
    scaleFactor: 1.08,
    lineRatio: 1.88,
  },
  {
    id: 'amiri',
    labelEn: 'Amiri Classic',
    labelUr: 'امیری خط',
    stack: '"Amiri", "Scheherazade New", "Noto Naskh Arabic", serif',
    loadFamily: 'Amiri',
    weight: '700',
    scaleFactor: 1.02,
    lineRatio: 1.92,
  },
  {
    id: 'naskh',
    labelEn: 'Naskh Clean',
    labelUr: 'نسخ صاف',
    stack: '"Noto Naskh Arabic", "Amiri", serif',
    loadFamily: 'Noto Naskh Arabic',
    weight: '700',
    scaleFactor: 0.96,
    lineRatio: 1.82,
  },
];

export const SHARE_CARD_URDU_FONTS: {
  id: ShareCardUrduFontId;
  labelEn: string;
  labelUr: string;
  stack: string;
  loadFamily: string;
  weight: string;
  scaleFactor: number;
  lineRatio: number;
}[] = [
  {
    id: 'nastaliq',
    labelEn: 'Nastaliq',
    labelUr: 'نستعلیق',
    stack: '"Noto Nastaliq Urdu", "Noto Naskh Arabic", serif',
    loadFamily: 'Noto Nastaliq Urdu',
    weight: '400',
    scaleFactor: 0.96,
    lineRatio: 2.38,
  },
  {
    id: 'gulzar',
    labelEn: 'Gulzar',
    labelUr: 'گلزار خط',
    stack: '"Gulzar", "Noto Nastaliq Urdu", "Noto Naskh Arabic", serif',
    loadFamily: 'Gulzar',
    weight: '400',
    scaleFactor: 1.02,
    lineRatio: 2.24,
  },
  {
    id: 'naskh',
    labelEn: 'Urdu Naskh',
    labelUr: 'سادہ نسخ',
    stack: '"Noto Naskh Arabic", "Amiri", serif',
    loadFamily: 'Noto Naskh Arabic',
    weight: '500',
    scaleFactor: 1.0,
    lineRatio: 1.94,
  },
];

let cachedLogoImg: HTMLImageElement | null = null;
let logoLoadPromise: Promise<HTMLImageElement | null> | null = null;

function loadBrandLogo(): Promise<HTMLImageElement | null> {
  if (cachedLogoImg && cachedLogoImg.complete && cachedLogoImg.naturalWidth > 0) {
    return Promise.resolve(cachedLogoImg);
  }
  if (logoLoadPromise) return logoLoadPromise;

  logoLoadPromise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    if (!ISLAM01_LOGO_SRC.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      cachedLogoImg = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = ISLAM01_LOGO_SRC;
  });
  return logoLoadPromise;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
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
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sx: number,
  sy: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.lineTo(0, 0);
  ctx.lineTo(38, 0);
  ctx.stroke();

  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(11, 26);
  ctx.lineTo(11, 11);
  ctx.lineTo(26, 11);
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(11, 11, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(21, 21, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTwelvePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  strokeColor: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.4;
  const s = radius / Math.SQRT2;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 6);
    ctx.strokeRect(-s, -s, s * 2, s * 2);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawMihrabArchCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;

  // Delicate pointed arch silhouette flanking the top crest
  ctx.beginPath();
  ctx.moveTo(cx - 110, topY + 18);
  ctx.bezierCurveTo(cx - 60, topY + 18, cx - 28, topY + 6, cx, topY - 12);
  ctx.bezierCurveTo(cx + 28, topY + 6, cx + 60, topY + 18, cx + 110, topY + 18);
  ctx.stroke();

  // Centered finial diamond
  ctx.save();
  ctx.translate(cx, topY - 18);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-4.5, -4.5, 9, 9);
  ctx.restore();
  ctx.restore();
}

function drawSubtleLatticePattern(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  strokeColor: string
) {
  ctx.save();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1;
  const step = 120;
  for (let x = step / 2; x < width; x += step) {
    for (let y = step / 2; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x + 10, y);
      ctx.lineTo(x, y + 10);
      ctx.lineTo(x - 10, y);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawFallbackMasjidEmblem(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.translate(x + size * 0.14, y + size * 0.14);
  const scale = (size * 0.72) / 24;
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, 4.6);
  ctx.bezierCurveTo(9.7, 6.3, 7.7, 8.3, 7.7, 10.6);
  ctx.lineTo(16.3, 10.6);
  ctx.bezierCurveTo(16.3, 8.3, 14.3, 6.3, 12, 4.6);
  ctx.fill();
  ctx.fillRect(7.2, 13.4, 9.6, 7.6);
  ctx.beginPath();
  ctx.moveTo(2, 21);
  ctx.lineTo(22, 21);
  ctx.stroke();
  ctx.restore();
}

export async function renderHadithShareCard(params: {
  item: HadithItem;
  themeId: ShareCardThemeId;
  formatId: ShareCardFormatId;
  arabicFontId?: ShareCardArabicFontId;
  urduFontId?: ShareCardUrduFontId;
  lang: Lang;
}): Promise<{ dataUrl: string; blob: Blob | null; width: number; height: number }> {
  const {
    item,
    themeId,
    formatId,
    arabicFontId = 'scheherazade',
    urduFontId = 'nastaliq',
    lang,
  } = params;

  const theme = SHARE_CARD_THEMES.find((t) => t.id === themeId) || SHARE_CARD_THEMES[0];
  const fmt = SHARE_CARD_FORMATS.find((f) => f.id === formatId) || SHARE_CARD_FORMATS[0];
  const arFont =
    SHARE_CARD_ARABIC_FONTS.find((f) => f.id === arabicFontId) || SHARE_CARD_ARABIC_FONTS[0];
  const urFont =
    SHARE_CARD_URDU_FONTS.find((f) => f.id === urduFontId) || SHARE_CARD_URDU_FONTS[0];

  // Explicitly pass Arabic & Urdu sample characters so browser activates split Unicode font subsets
  if (typeof document !== 'undefined' && 'fonts' in document) {
    const arSample = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ﷺ';
    const urSample = 'اردو ترجمہ حدیث نبوی ﷺ گ ہ ے';
    try {
      await Promise.all([
        document.fonts.ready,
        document.fonts.load(`${arFont.weight} 44px "${arFont.loadFamily}"`, arSample),
        document.fonts.load(`${urFont.weight} 34px "${urFont.loadFamily}"`, urSample),
        document.fonts.load('700 40px "Noto Naskh Arabic"', arSample),
        document.fonts.load('400 32px "Noto Nastaliq Urdu"', urSample),
        document.fonts.load('700 28px "Plus Jakarta Sans"', 'Islam01 Hadith'),
      ]);
    } catch {
      // Proceed cleanly with available fonts
    }
  }

  const logoImg = await loadBrandLogo();

  const width = fmt.width;
  const height = fmt.height;
  const isStory = formatId === 'story';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: '', blob: null, width, height };
  }

  // 1. Multi-layer atmospheric gradient + subtle geometric lattice + radial spiritual glow
  const bgGrad = ctx.createLinearGradient(0, 0, width * 0.55, height);
  bgGrad.addColorStop(0, theme.bgTop);
  bgGrad.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  drawSubtleLatticePattern(
    ctx,
    width,
    height,
    theme.isLight ? 'rgba(141, 98, 13, 0.035)' : 'rgba(243, 213, 138, 0.03)'
  );

  const radial = ctx.createRadialGradient(
    width / 2,
    height * 0.44,
    30,
    width / 2,
    height * 0.44,
    width * 0.68
  );
  radial.addColorStop(0, theme.glowColor);
  radial.addColorStop(1, 'transparent');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Delicate 12-point Islamic star rosette behind main manuscript
  drawTwelvePointStar(
    ctx,
    width / 2,
    height * 0.46,
    width * 0.29,
    theme.isLight ? 'rgba(141, 98, 13, 0.06)' : 'rgba(243, 213, 138, 0.05)'
  );

  // 2. Manuscript double-frame border, Mihrab arch crest & corner arabesques
  const padOuter = 44;
  const padInner = 60;
  ctx.strokeStyle = theme.frameColor;
  ctx.lineWidth = 2.2;
  drawRoundedRectPath(ctx, padOuter, padOuter, width - padOuter * 2, height - padOuter * 2, 36);
  ctx.stroke();

  ctx.strokeStyle = theme.isLight ? 'rgba(141, 98, 13, 0.16)' : 'rgba(255, 255, 255, 0.13)';
  ctx.lineWidth = 1;
  drawRoundedRectPath(ctx, padInner, padInner, width - padInner * 2, height - padInner * 2, 26);
  ctx.stroke();

  drawMihrabArchCrest(ctx, width / 2, padOuter + 44, theme.accentColor);
  drawCornerOrnament(ctx, padInner + 14, padInner + 14, 1, 1, theme.accentColor);
  drawCornerOrnament(ctx, width - padInner - 14, padInner + 14, -1, 1, theme.accentColor);
  drawCornerOrnament(ctx, padInner + 14, height - padInner - 14, 1, -1, theme.accentColor);
  drawCornerOrnament(
    ctx,
    width - padInner - 14,
    height - padInner - 14,
    -1,
    -1,
    theme.accentColor
  );

  // 3. Top Reference Header Zone (Book + Hadith Number + Grade)
  const headerY = isStory ? 168 : 138;
  const bookNameUr = item.bk ? localizeRef(item.bk, 'ur') : 'حدیثِ نبوی ﷺ';
  const bookNameEn = item.bk ? item.bk : 'Prophetic Hadith';
  const hadithNoLabel = item.n
    ? lang === 'ur'
      ? `حدیث ${item.n}`
      : `Hadith ${item.n}`
    : '';
  const gradeLabel = item.g ? localizeHadithGrade(item.g, lang) : '';
  const topHeaderParts = [
    lang === 'ur' ? bookNameUr : bookNameEn,
    hadithNoLabel,
    gradeLabel,
  ].filter(Boolean);
  const topHeaderText = topHeaderParts.join('  ·  ');

  ctx.save();
  ctx.fillStyle = theme.accentColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font =
    lang === 'ur'
      ? '700 26px "Noto Naskh Arabic", "Plus Jakarta Sans", sans-serif'
      : '700 22px "Plus Jakarta Sans", "Noto Naskh Arabic", sans-serif';
  ctx.direction = lang === 'ur' ? 'rtl' : 'ltr';
  ctx.fillText(topHeaderText, width / 2, headerY, width - 220);
  ctx.restore();

  // Ornamental divider under header
  const headerRuleY = headerY + 42;
  ctx.strokeStyle = theme.frameColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(154, headerRuleY);
  ctx.lineTo(width / 2 - 24, headerRuleY);
  ctx.moveTo(width / 2 + 24, headerRuleY);
  ctx.lineTo(width - 154, headerRuleY);
  ctx.stroke();

  ctx.save();
  ctx.translate(width / 2, headerRuleY);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = theme.accentColor;
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();

  // 4. Inner Sanctum Card Panel & Dynamic Calligraphy Sizing
  const footerTopY = height - (isStory ? 210 : 184);
  const panelTopY = headerRuleY + 30;
  const panelBottomY = footerTopY - 28;
  const panelX = 88;
  const panelW = width - panelX * 2;
  const panelH = panelBottomY - panelTopY;

  ctx.save();
  drawRoundedRectPath(ctx, panelX, panelTopY, panelW, panelH, 28);
  ctx.fillStyle = theme.panelFill;
  ctx.fill();
  ctx.strokeStyle = theme.panelStroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  const bodyPadY = isStory ? 44 : 32;
  const bodyTopY = panelTopY + bodyPadY;
  const bodyBottomY = panelBottomY - bodyPadY;
  const maxBodyHeight = bodyBottomY - bodyTopY;
  const textMaxWidth = panelW - 84;

  const arabicText = (item.ar || '').trim();
  const urduText = (item.ur || '').trim();
  const isUrduScript = /[\u0600-\u06FF]/.test(urduText);

  const basePresets = isStory
    ? [
        { arBase: 48, urBase: 35, dividerGap: 42 },
        { arBase: 42, urBase: 31, dividerGap: 36 },
        { arBase: 36, urBase: 27, dividerGap: 30 },
        { arBase: 31, urBase: 24, dividerGap: 26 },
        { arBase: 27, urBase: 21, dividerGap: 22 },
      ]
    : [
        { arBase: 42, urBase: 31, dividerGap: 34 },
        { arBase: 36, urBase: 27, dividerGap: 28 },
        { arBase: 31, urBase: 24, dividerGap: 24 },
        { arBase: 27, urBase: 21, dividerGap: 20 },
        { arBase: 23, urBase: 18, dividerGap: 18 },
      ];

  let chosenArSize = Math.round(basePresets[basePresets.length - 1].arBase * arFont.scaleFactor);
  let chosenUrSize = Math.round(basePresets[basePresets.length - 1].urBase * urFont.scaleFactor);
  let chosenDividerGap = basePresets[basePresets.length - 1].dividerGap;
  let arLines: string[] = [];
  let urLines: string[] = [];

  for (const preset of basePresets) {
    const arSize = Math.round(preset.arBase * arFont.scaleFactor);
    const urSize = Math.round(preset.urBase * urFont.scaleFactor);

    ctx.font = `${arFont.weight} ${arSize}px ${arFont.stack}`;
    const candidateAr = arabicText ? wrapCanvasText(ctx, arabicText, textMaxWidth) : [];

    ctx.font = isUrduScript
      ? `${urFont.weight} ${urSize}px ${urFont.stack}`
      : `500 ${Math.round(urSize * 0.88)}px "Plus Jakarta Sans", sans-serif`;
    const candidateUr = urduText ? wrapCanvasText(ctx, urduText, textMaxWidth) : [];

    const arH = candidateAr.length * arSize * arFont.lineRatio;
    const urLineRatio = isUrduScript ? urFont.lineRatio : 1.75;
    const urH = candidateUr.length * urSize * urLineRatio;
    const midGap = candidateAr.length && candidateUr.length ? preset.dividerGap * 2 : 0;

    arLines = candidateAr;
    urLines = candidateUr;
    chosenArSize = arSize;
    chosenUrSize = urSize;
    chosenDividerGap = preset.dividerGap;

    if (arH + urH + midGap <= maxBodyHeight) {
      break;
    }
  }

  const arLineH = chosenArSize * arFont.lineRatio;
  const urLineH = chosenUrSize * (isUrduScript ? urFont.lineRatio : 1.75);
  const hasBoth = arLines.length > 0 && urLines.length > 0;
  const midGapTotal = hasBoth ? chosenDividerGap * 2 : 0;

  while (
    arLines.length * arLineH + urLines.length * urLineH + midGapTotal > maxBodyHeight &&
    (arLines.length > 2 || urLines.length > 2)
  ) {
    if (urLines.length >= arLines.length && urLines.length > 2) {
      urLines = urLines.slice(0, urLines.length - 1);
      urLines[urLines.length - 1] = `${urLines[urLines.length - 1].replace(/[۔…\s]+$/, '')} …`;
    } else if (arLines.length > 2) {
      arLines = arLines.slice(0, arLines.length - 1);
      arLines[arLines.length - 1] = `${arLines[arLines.length - 1].replace(/[…\s]+$/, '')} …`;
    } else {
      break;
    }
  }

  const totalContentH = arLines.length * arLineH + urLines.length * urLineH + midGapTotal;
  let cursorY = bodyTopY + Math.max(0, (maxBodyHeight - totalContentH) / 2);

  // Draw Arabic Calligraphy Lines
  if (arLines.length > 0) {
    ctx.save();
    ctx.fillStyle = theme.arabicColor;
    if (!theme.isLight) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
    }
    ctx.font = `${arFont.weight} ${chosenArSize}px ${arFont.stack}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.direction = 'rtl';
    for (const line of arLines) {
      ctx.fillText(line, width / 2, cursorY, textMaxWidth);
      cursorY += arLineH;
    }
    ctx.restore();
  }

  // Draw Mid Ornamental Islamic Rosette Divider
  if (hasBoth) {
    const divY = cursorY + chosenDividerGap;
    ctx.strokeStyle = theme.frameColor;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 150, divY);
    ctx.lineTo(width / 2 - 24, divY);
    ctx.moveTo(width / 2 + 24, divY);
    ctx.lineTo(width / 2 + 150, divY);
    ctx.stroke();

    ctx.save();
    ctx.fillStyle = theme.accentColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '400 22px "Amiri", "Noto Naskh Arabic", serif';
    ctx.fillText('۞', width / 2, divY + 1);
    ctx.restore();

    cursorY += chosenDividerGap * 2;
  }

  // Draw Urdu / Translation Lines
  if (urLines.length > 0) {
    ctx.save();
    ctx.fillStyle = theme.urduColor;
    ctx.font = isUrduScript
      ? `${urFont.weight} ${chosenUrSize}px ${urFont.stack}`
      : `500 ${Math.round(chosenUrSize * 0.88)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.direction = isUrduScript ? 'rtl' : 'ltr';
    for (const line of urLines) {
      ctx.fillText(line, width / 2, cursorY, textMaxWidth);
      cursorY += urLineH;
    }
    ctx.restore();
  }

  // 5. Bottom Brand Footer Bar
  ctx.strokeStyle = theme.frameColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(106, footerTopY);
  ctx.lineTo(width - 106, footerTopY);
  ctx.stroke();

  const logoSize = 68;
  const logoX = 110;
  const logoY = footerTopY + 26;

  ctx.save();
  drawRoundedRectPath(ctx, logoX, logoY, logoSize, logoSize, 34);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = theme.accentColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();

  if (logoImg) {
    const scale = 1.18;
    const drawSize = logoSize * scale;
    const offset = (logoSize - drawSize) / 2;
    ctx.drawImage(logoImg, logoX + offset, logoY + offset, drawSize, drawSize);
  } else {
    drawFallbackMasjidEmblem(ctx, logoX, logoY, logoSize, '#0b5d57');
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.direction = 'ltr';
  ctx.fillStyle = theme.accentColor;
  ctx.font = '700 30px "Amiri", "Plus Jakarta Sans", serif';
  ctx.fillText('Islam01', logoX + logoSize + 18, logoY + 4);

  ctx.fillStyle = theme.mutedColor;
  ctx.font = '500 17px "Plus Jakarta Sans", "Noto Naskh Arabic", sans-serif';
  ctx.fillText('Quran · Hadith · Ibadaat', logoX + logoSize + 18, logoY + 42);
  ctx.restore();

  const footerRefTitle = item.bk
    ? lang === 'ur'
      ? localizeRef(item.bk, 'ur')
      : item.bk
    : lang === 'ur'
      ? 'حدیثِ مبارکہ'
      : 'Daily Hadith';
  const footerRefSub = item.ref
    ? localizeRef(item.ref, lang)
    : item.n
      ? `${lang === 'ur' ? 'حدیث نمبر' : 'Hadith'} #${item.n}`
      : '';

  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.direction = lang === 'ur' ? 'rtl' : 'ltr';
  ctx.fillStyle = theme.arabicColor;
  ctx.font = '700 22px "Noto Naskh Arabic", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(footerRefTitle, width - 110, logoY + 8, 430);

  if (footerRefSub) {
    ctx.fillStyle = theme.mutedColor;
    ctx.font = '500 17px "Noto Naskh Arabic", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(footerRefSub, width - 110, logoY + 38, 430);
  }
  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1)
  );

  return { dataUrl, blob, width, height };
}
