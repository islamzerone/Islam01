export interface KidsQaidaTile {
  id: string;
  ar: string;
  nameUr: string;
  nameEn: string;
  soundHint: string;
}

export interface KidsQaidaLesson {
  id: string;
  number: number;
  titleUr: string;
  titleEn: string;
  subtitleUr: string;
  subtitleEn: string;
  tipUr: string;
  tipEn: string;
  tiles: KidsQaidaTile[];
}

export type KidsDuaCategory = 'all' | 'daily' | 'home' | 'masjid' | 'manners';

export interface KidsDuaItem {
  id: string;
  category: Exclude<KidsDuaCategory, 'all'>;
  titleUr: string;
  titleEn: string;
  momentUr: string;
  momentEn: string;
  ar: string;
  ur: string;
  en: string;
  ref: string;
}

export interface KidsNamazStep {
  step: number;
  titleUr: string;
  titleEn: string;
  postureUr: string;
  postureEn: string;
  ar: string;
  ur: string;
  en: string;
}

export interface KidsNamazRakatItem {
  id: string;
  ur: string;
  en: string;
  fard: number;
  breakdownUr: string;
  breakdownEn: string;
  niyyahUr: string;
  niyyahEn: string;
}

export interface KidsNamazDhikr {
  id: string;
  titleUr: string;
  titleEn: string;
  countUr: string;
  countEn: string;
  ar: string;
  ur: string;
  en: string;
}

export type KidsHadithCategory = 'all' | 'manners' | 'family' | 'faith' | 'learning';

export interface KidsHadithItem {
  id: string;
  category: Exclude<KidsHadithCategory, 'all'>;
  titleUr: string;
  titleEn: string;
  ar: string;
  ur: string;
  en: string;
  moralUr: string;
  moralEn: string;
  ref: string;
}

export interface KidsShortSurah {
  id: string;
  surahNumber: number;
  titleUr: string;
  titleEn: string;
  ar: string;
  ur: string;
  en: string;
}

export interface KidsMakharijGroup {
  id: string;
  titleUr: string;
  titleEn: string;
  descUr: string;
  descEn: string;
  letters: { ar: string; nameEn: string; nameUr: string }[];
}

export const KIDS_QAIDA_LESSONS: KidsQaidaLesson[] = [
  {
    id: 'lesson-1-huruf',
    number: 1,
    titleUr: 'حروفِ تہجی (۲۹ حروف)',
    titleEn: 'Arabic Alphabet (29 Letters)',
    subtitleUr: 'بنیادی حروف — سننے کے لیے ہر حرف پر ٹیپ کریں',
    subtitleEn: 'Single letters — tap any letter to hear its pronunciation',
    tipUr: 'ہر حرف کو صاف اور واضح آواز کے ساتھ پڑھیں۔',
    tipEn: 'Pronounce each letter clearly and listen closely to the sound.',
    tiles: [
      { id: 'alif', ar: 'ا', nameUr: 'الف', nameEn: 'Alif', soundHint: 'A' },
      { id: 'ba', ar: 'ب', nameUr: 'با', nameEn: 'Baa', soundHint: 'B' },
      { id: 'ta', ar: 'ت', nameUr: 'تا', nameEn: 'Taa', soundHint: 'T' },
      { id: 'tha', ar: 'ث', nameUr: 'ثا', nameEn: 'Thaa', soundHint: 'Th' },
      { id: 'jeem', ar: 'ج', nameUr: 'جیم', nameEn: 'Jeem', soundHint: 'J' },
      { id: 'ha', ar: 'ح', nameUr: 'حا', nameEn: 'Haa', soundHint: 'H' },
      { id: 'kha', ar: 'خ', nameUr: 'خا', nameEn: 'Khaa', soundHint: 'Kh' },
      { id: 'dal', ar: 'د', nameUr: 'دال', nameEn: 'Daal', soundHint: 'D' },
      { id: 'dhal', ar: 'ذ', nameUr: 'ذال', nameEn: 'Dhaal', soundHint: 'Dh' },
      { id: 'ra', ar: 'ر', nameUr: 'را', nameEn: 'Raa', soundHint: 'R' },
      { id: 'za', ar: 'ز', nameUr: 'زا', nameEn: 'Zaa', soundHint: 'Z' },
      { id: 'seen', ar: 'س', nameUr: 'سین', nameEn: 'Seen', soundHint: 'S' },
      { id: 'sheen', ar: 'ش', nameUr: 'شین', nameEn: 'Sheen', soundHint: 'Sh' },
      { id: 'sad', ar: 'ص', nameUr: 'صاد', nameEn: 'Saad', soundHint: 'S (heavy)' },
      { id: 'dad', ar: 'ض', nameUr: 'ضاد', nameEn: 'Daad', soundHint: 'D (heavy)' },
      { id: 'tah', ar: 'ط', nameUr: 'طا', nameEn: 'Taa (heavy)', soundHint: 'T (heavy)' },
      { id: 'zah', ar: 'ظ', nameUr: 'ظا', nameEn: 'Zaa (heavy)', soundHint: 'Z (heavy)' },
      { id: 'ain', ar: 'ع', nameUr: 'عین', nameEn: 'Ain', soundHint: 'A (throat)' },
      { id: 'ghain', ar: 'غ', nameUr: 'غین', nameEn: 'Ghain', soundHint: 'Gh' },
      { id: 'fa', ar: 'ف', nameUr: 'فا', nameEn: 'Faa', soundHint: 'F' },
      { id: 'qaf', ar: 'ق', nameUr: 'قاف', nameEn: 'Qaaf', soundHint: 'Q' },
      { id: 'kaf', ar: 'ك', nameUr: 'کاف', nameEn: 'Kaaf', soundHint: 'K' },
      { id: 'lam', ar: 'ل', nameUr: 'لام', nameEn: 'Laam', soundHint: 'L' },
      { id: 'meem', ar: 'م', nameUr: 'میم', nameEn: 'Meem', soundHint: 'M' },
      { id: 'noon', ar: 'ن', nameUr: 'نون', nameEn: 'Noon', soundHint: 'N' },
      { id: 'waw', ar: 'و', nameUr: 'واؤ', nameEn: 'Waaw', soundHint: 'W' },
      { id: 'haa', ar: 'ه', nameUr: 'ہا', nameEn: 'Haa', soundHint: 'H' },
      { id: 'hamza', ar: 'ء', nameUr: 'ہمزہ', nameEn: 'Hamza', soundHint: "'" },
      { id: 'ya', ar: 'ي', nameUr: 'یا', nameEn: 'Yaa', soundHint: 'Y' },
    ],
  },
  {
    id: 'lesson-2-murakkabat',
    number: 2,
    titleUr: 'مرکبات (جڑے ہوئے حروف)',
    titleEn: 'Joined Letters (Murakkabat)',
    subtitleUr: 'جب دو یا تین حروف آپس میں مل کر آتے ہیں',
    subtitleEn: 'See how Arabic letters connect inside words',
    tipUr: 'نقطوں اور شکلوں سے حروف کو پہچاننے کی مشق کریں۔',
    tipEn: 'Look closely at the dots and shapes to recognize joined letters.',
    tiles: [
      { id: 'm-1', ar: 'لَا', nameUr: 'لام الف', nameEn: 'Laam Alif', soundHint: 'Laa' },
      { id: 'm-2', ar: 'بَا', nameUr: 'با الف', nameEn: 'Baa Alif', soundHint: 'Baa' },
      { id: 'm-3', ar: 'تَا', nameUr: 'تا الف', nameEn: 'Taa Alif', soundHint: 'Taa' },
      { id: 'm-4', ar: 'بَتَ', nameUr: 'با تا', nameEn: 'Ba Ta', soundHint: 'Ba-Ta' },
      { id: 'm-5', ar: 'نَصَرَ', nameUr: 'ن ص ر', nameEn: 'Na-Sa-Ra', soundHint: 'Nasara' },
      { id: 'm-6', ar: 'كَتَبَ', nameUr: 'ک ت ب', nameEn: 'Ka-Ta-Ba', soundHint: 'Kataba' },
      { id: 'm-7', ar: 'خَلَقَ', nameUr: 'خ ل ق', nameEn: 'Kha-La-Qa', soundHint: 'Khalaqa' },
      { id: 'm-8', ar: 'جَعَلَ', nameUr: 'ج ع ل', nameEn: 'Ja-A-La', soundHint: "Ja'ala" },
      { id: 'm-9', ar: 'قَرَأَ', nameUr: 'ق ر ا', nameEn: 'Qa-Ra-A', soundHint: "Qara'a" },
      { id: 'm-10', ar: 'حَمِدَ', nameUr: 'ح م د', nameEn: 'Ha-Mi-Da', soundHint: 'Hamida' },
      { id: 'm-11', ar: 'شَكَرَ', nameUr: 'ش ک ر', nameEn: 'Sha-Ka-Ra', soundHint: 'Shakara' },
      { id: 'm-12', ar: 'سَجَدَ', nameUr: 'س ج د', nameEn: 'Sa-Ja-Da', soundHint: 'Sajada' },
    ],
  },
  {
    id: 'lesson-3-harakaat',
    number: 3,
    titleUr: 'حرکات (زبر، زیر، پیش)',
    titleEn: 'Short Vowels (Zabar, Zer, Pesh)',
    subtitleUr: 'زبر (َ) اوپر، زیر (ِ) نیچے، پیش (ُ) گول ہونٹوں سے',
    subtitleEn: 'Fatha (a) on top, Kasra (i) below, Damma (u) rounded lips',
    tipUr: 'حرکات کو بغیر کھینچے جلدی پڑھیں۔',
    tipEn: 'Read short vowels quickly without stretching the sound.',
    tiles: [
      { id: 'h-a', ar: 'اَ', nameUr: 'ہمزہ زبر اَ', nameEn: 'A (Zabar)', soundHint: 'a' },
      { id: 'h-i', ar: 'اِ', nameUr: 'ہمزہ زیر اِ', nameEn: 'I (Zer)', soundHint: 'i' },
      { id: 'h-u', ar: 'اُ', nameUr: 'ہمزہ پیش اُ', nameEn: 'U (Pesh)', soundHint: 'u' },
      { id: 'h-ba', ar: 'بَ', nameUr: 'با زبر بَ', nameEn: 'Ba', soundHint: 'ba' },
      { id: 'h-bi', ar: 'بِ', nameUr: 'با زیر بِ', nameEn: 'Bi', soundHint: 'bi' },
      { id: 'h-bu', ar: 'بُ', nameUr: 'با پیش بُ', nameEn: 'Bu', soundHint: 'bu' },
      { id: 'h-ta', ar: 'تَ', nameUr: 'تا زبر تَ', nameEn: 'Ta', soundHint: 'ta' },
      { id: 'h-ti', ar: 'تِ', nameUr: 'تا زیر تِ', nameEn: 'Ti', soundHint: 'ti' },
      { id: 'h-tu', ar: 'تُ', nameUr: 'تا پیش تُ', nameEn: 'Tu', soundHint: 'tu' },
      { id: 'h-ma', ar: 'مَ', nameUr: 'میم زبر مَ', nameEn: 'Ma', soundHint: 'ma' },
      { id: 'h-mi', ar: 'مِ', nameUr: 'میم زیر مِ', nameEn: 'Mi', soundHint: 'mi' },
      { id: 'h-mu', ar: 'مُ', nameUr: 'میم پیش مُ', nameEn: 'Mu', soundHint: 'mu' },
      { id: 'h-ra', ar: 'رَ', nameUr: 'را زبر رَ', nameEn: 'Ra', soundHint: 'ra' },
      { id: 'h-ri', ar: 'رِ', nameUr: 'را زیر رِ', nameEn: 'Ri', soundHint: 'ri' },
      { id: 'h-ru', ar: 'رُ', nameUr: 'را پیش رُ', nameEn: 'Ru', soundHint: 'ru' },
    ],
  },
  {
    id: 'lesson-4-tanween',
    number: 4,
    titleUr: 'تنوین اور کھڑی حرکات',
    titleEn: 'Tanween & Standing Vowels',
    subtitleUr: 'دو زبر (ً)، دو زیر (ٍ)، دو پیش (ٌ) اور کھڑی زبر',
    subtitleEn: 'Double vowels (an / in / un) and vertical standing signs',
    tipUr: 'تنوین میں آخر میں نون کی ہلکی آواز آتی ہے۔',
    tipEn: 'Tanween adds a light "n" sound at the end: ban, bin, bun.',
    tiles: [
      { id: 't-ban', ar: 'بً', nameUr: 'با دو زبر بً', nameEn: 'Ban', soundHint: 'ban' },
      { id: 't-bin', ar: 'بٍ', nameUr: 'با دو زیر بٍ', nameEn: 'Bin', soundHint: 'bin' },
      { id: 't-bun', ar: 'بٌ', nameUr: 'با دو پیش بٌ', nameEn: 'Bun', soundHint: 'bun' },
      { id: 't-tan', ar: 'تً', nameUr: 'تا دو زبر تً', nameEn: 'Tan', soundHint: 'tan' },
      { id: 't-tin', ar: 'تٍ', nameUr: 'تا دو زیر تٍ', nameEn: 'Tin', soundHint: 'tin' },
      { id: 't-tun', ar: 'تٌ', nameUr: 'تا دو پیش تٌ', nameEn: 'Tun', soundHint: 'tun' },
      { id: 't-man', ar: 'مً', nameUr: 'میم دو زبر مً', nameEn: 'Man', soundHint: 'man' },
      { id: 't-min', ar: 'مٍ', nameUr: 'میم دو زیر مٍ', nameEn: 'Min', soundHint: 'min' },
      { id: 't-mun', ar: 'مٌ', nameUr: 'میم دو پیش مٌ', nameEn: 'Mun', soundHint: 'mun' },
      { id: 't-baa', ar: 'بٰ', nameUr: 'با کھڑی زبر', nameEn: 'Baa (2 beats)', soundHint: 'baa' },
      { id: 't-bi', ar: 'بٖ', nameUr: 'با کھڑی زیر', nameEn: 'Bee (2 beats)', soundHint: 'bee' },
      { id: 't-bu', ar: 'بٗ', nameUr: 'با الٹا پیش', nameEn: 'Boo (2 beats)', soundHint: 'boo' },
    ],
  },
  {
    id: 'lesson-5-sukoon-shadd',
    number: 5,
    titleUr: 'جزم (سکون) اور تشدید',
    titleEn: 'Sukoon (Jazm) & Tashdeed (Shaddah)',
    subtitleUr: 'ملانے کا قاعدہ اور دو بار پڑھا جانے والا حرف',
    subtitleEn: 'Joining paused letters and doubled stressed letters',
    tipUr: 'جزم والا حرف پچھلے حرف سے ملتا ہے، اور تشدید والا حرف دو بار پڑھا جاتا ہے۔',
    tipEn: 'Sukoon joins to the previous vowel; Shaddah doubles the consonant.',
    tiles: [
      { id: 's-1', ar: 'اَبْ', nameUr: 'الف با زبر اَبْ', nameEn: 'Ab', soundHint: 'ab' },
      { id: 's-2', ar: 'اِبْ', nameUr: 'الف با زیر اِبْ', nameEn: 'Ib', soundHint: 'ib' },
      { id: 's-3', ar: 'اُبْ', nameUr: 'الف با پیش اُبْ', nameEn: 'Ub', soundHint: 'ub' },
      { id: 's-4', ar: 'مِنْ', nameUr: 'میم نون زیر مِنْ', nameEn: 'Min', soundHint: 'min' },
      { id: 's-5', ar: 'عَنْ', nameUr: 'عین نون زبر عَنْ', nameEn: "'An", soundHint: 'an' },
      { id: 's-6', ar: 'قَدْ', nameUr: 'قاف دال زبر قَدْ', nameEn: 'Qad', soundHint: 'qad' },
      { id: 's-7', ar: 'رَبِّ', nameUr: 'رَبِّ (تشدید)', nameEn: 'Rab-bi', soundHint: 'rabbi' },
      { id: 's-8', ar: 'اِنَّ', nameUr: 'اِنَّ (تشدید)', nameEn: 'In-na', soundHint: 'inna' },
      { id: 's-9', ar: 'ثُمَّ', nameUr: 'ثُمَّ (تشدید)', nameEn: 'Thum-ma', soundHint: 'thumma' },
      { id: 's-10', ar: 'صَلِّ', nameUr: 'صَلِّ (تشدید)', nameEn: 'Sal-li', soundHint: 'salli' },
    ],
  },
  {
    id: 'lesson-6-madd',
    number: 6,
    titleUr: 'حروفِ مدّہ اور لین',
    titleEn: 'Long Vowels (Maddah & Leen)',
    subtitleUr: 'ا، و، ي کے ساتھ آواز کو دو حرکت کھینچ کر پڑھنا',
    subtitleEn: 'Stretching sounds softly for two counts with Alif, Waaw, Yaa',
    tipUr: 'الفاظ کو خوبصورت اور درست لمبائی کے ساتھ پڑھنے کی مشق کریں۔',
    tipEn: 'Hold Maddah letters gently for 2 counts and read Leen smoothly.',
    tiles: [
      { id: 'md-1', ar: 'بَا', nameUr: 'با الف مدہ', nameEn: 'Baa', soundHint: 'baaa' },
      { id: 'md-2', ar: 'بِي', nameUr: 'با یا مدہ', nameEn: 'Bee', soundHint: 'beee' },
      { id: 'md-3', ar: 'بُو', nameUr: 'با واؤ مدہ', nameEn: 'Boo', soundHint: 'booo' },
      { id: 'md-4', ar: 'قَالَ', nameUr: 'قَالَ', nameEn: 'Qaala', soundHint: 'qaala' },
      { id: 'md-5', ar: 'قِيلَ', nameUr: 'قِيلَ', nameEn: 'Qeela', soundHint: 'qeela' },
      { id: 'md-6', ar: 'يَقُولُ', nameUr: 'يَقُولُ', nameEn: 'Yaqoolu', soundHint: 'yaqoolu' },
      { id: 'md-7', ar: 'بَيْت', nameUr: 'بَيْت (لین)', nameEn: 'Bayt', soundHint: 'bayt' },
      { id: 'md-8', ar: 'خَوْف', nameUr: 'خَوْف (لین)', nameEn: 'Khawf', soundHint: 'khawf' },
      { id: 'md-9', ar: 'يَوْم', nameUr: 'يَوْم (لین)', nameEn: 'Yawm', soundHint: 'yawm' },
      { id: 'md-10', ar: 'نُور', nameUr: 'نُور', nameEn: 'Noor', soundHint: 'noor' },
    ],
  },
];

export const KIDS_MAKHARIJ_GROUPS: KidsMakharijGroup[] = [
  {
    id: 'halqi',
    titleUr: 'حروفِ حلقی (گلے سے نکلنے والے)',
    titleEn: 'Throat Letters (Huroof-e-Halqi)',
    descUr: 'یہ ۶ حروف گلے کے تین حصوں سے ادا ہوتے ہیں۔',
    descEn: 'These 6 letters come cleanly from the throat.',
    letters: [
      { ar: 'ء', nameUr: 'ہمزہ', nameEn: 'Hamza' },
      { ar: 'ه', nameUr: 'ہا', nameEn: 'Haa' },
      { ar: 'ع', nameUr: 'عین', nameEn: 'Ain' },
      { ar: 'ح', nameUr: 'حا', nameEn: 'Haa' },
      { ar: 'غ', nameUr: 'غین', nameEn: 'Ghain' },
      { ar: 'خ', nameUr: 'خا', nameEn: 'Khaa' },
    ],
  },
  {
    id: 'shafawi',
    titleUr: 'ہونٹوں کے حروف',
    titleEn: 'Lip Letters (Huroof-e-Shafawiyyah)',
    descUr: 'یہ ۴ حروف ہونٹوں کی مدد سے ادا کیے جاتے ہیں۔',
    descEn: 'These 4 letters are pronounced using the lips.',
    letters: [
      { ar: 'ب', nameUr: 'با', nameEn: 'Baa' },
      { ar: 'م', nameUr: 'میم', nameEn: 'Meem' },
      { ar: 'و', nameUr: 'واؤ', nameEn: 'Waaw' },
      { ar: 'ف', nameUr: 'فا', nameEn: 'Faa' },
    ],
  },
  {
    id: 'heavy',
    titleUr: 'موٹے حروف (حروفِ مستعلیہ)',
    titleEn: 'Full-Mouth Heavy Letters',
    descUr: 'ان ۷ حروف کو منہ بھر کر موٹی آواز سے پڑھتے ہیں۔',
    descEn: 'Pronounce these 7 letters with a full, heavy voice.',
    letters: [
      { ar: 'خ', nameUr: 'خا', nameEn: 'Khaa' },
      { ar: 'ص', nameUr: 'صاد', nameEn: 'Saad' },
      { ar: 'ض', nameUr: 'ضاد', nameEn: 'Daad' },
      { ar: 'غ', nameUr: 'غین', nameEn: 'Ghain' },
      { ar: 'ط', nameUr: 'طا', nameEn: 'Taa' },
      { ar: 'ق', nameUr: 'قاف', nameEn: 'Qaaf' },
      { ar: 'ظ', nameUr: 'ظا', nameEn: 'Zaa' },
    ],
  },
];

export const KIDS_DUA_CATEGORIES: {
  id: KidsDuaCategory;
  ur: string;
  en: string;
}[] = [
  { id: 'all', ur: 'تمام دعائیں', en: 'All Duas' },
  { id: 'daily', ur: 'روزمرہ عادات', en: 'Daily Routine' },
  { id: 'home', ur: 'گھر اور سفر', en: 'Home & Travel' },
  { id: 'masjid', ur: 'مسجد و عبادت', en: 'Masjid & Wudu' },
  { id: 'manners', ur: 'اخلاق و قرآنی دعائیں', en: 'Manners & Quran' },
];

export const KIDS_DUAS: KidsDuaItem[] = [
  {
    id: 'kids-eat-before',
    category: 'daily',
    titleUr: 'کھانے سے پہلے کی دعا',
    titleEn: 'Before Eating',
    momentUr: 'کھانا شروع کرتے وقت',
    momentEn: 'Mealtime',
    ar: 'بِسْمِ اللّٰهِ وَعَلٰى بَرَكَةِ اللّٰهِ',
    ur: 'اللہ کے نام سے اور اللہ کی برکت پر (کھانا شروع کرتا ہوں)۔',
    en: 'In the name of Allah and upon the blessing of Allah.',
    ref: 'Mustadrak / Sunan',
  },
  {
    id: 'kids-eat-forgot',
    category: 'daily',
    titleUr: 'کھانے میں بسم اللہ بھول جائیں تو',
    titleEn: 'If You Forget Bismillah',
    momentUr: 'کھانے کے درمیان یاد آنے پر',
    momentEn: 'Mid-Meal Reminder',
    ar: 'بِسْمِ اللّٰهِ أَوَّلَهٗ وَآخِرَهٗ',
    ur: 'اللہ کے نام سے، اس کے شروع میں بھی اور آخر میں بھی۔',
    en: 'In the name of Allah at the beginning and at the end.',
    ref: 'Sunan Abi Dawud 3767',
  },
  {
    id: 'kids-eat-after',
    category: 'daily',
    titleUr: 'کھانے کے بعد کی دعا',
    titleEn: 'After Eating',
    momentUr: 'کھانا ختم کر کے',
    momentEn: 'Thanking Allah',
    ar: 'اَلْحَمْدُ لِلّٰهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ',
    ur: 'سب تعریف اللہ کے لیے ہے جس نے ہمیں کھلایا، پلایا اور مسلمان بنایا۔',
    en: 'All praise is due to Allah who fed us, gave us drink, and made us Muslims.',
    ref: 'Abu Dawud 3850',
  },
  {
    id: 'kids-milk',
    category: 'daily',
    titleUr: 'دودھ پینے کی دعا',
    titleEn: 'Drinking Milk',
    momentUr: 'دودھ پیتے وقت',
    momentEn: 'Healthy Habit',
    ar: 'اَللّٰهُمَّ بَارِكْ لَنَا فِيهِ وَزِدْنَا مِنْهُ',
    ur: 'اے اللہ! ہمارے لیے اس میں برکت دے اور ہمیں اس سے زیادہ عطا فرما۔',
    en: 'O Allah, bless it for us and grant us more of it.',
    ref: 'Jami at-Tirmidhi 3455',
  },
  {
    id: 'kids-sleep',
    category: 'daily',
    titleUr: 'سونے سے پہلے کی دعا',
    titleEn: 'Before Sleeping',
    momentUr: 'بستر پر لیٹ کر',
    momentEn: 'Bedtime',
    ar: 'اَللّٰهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا',
    ur: 'اے اللہ! تیرے نام کے ساتھ ہی میں سوتا ہوں اور جاگتا ہوں۔',
    en: 'O Allah, in Your name I die (sleep) and I live (wake up).',
    ref: 'Sahih al-Bukhari 6324',
  },
  {
    id: 'kids-wake',
    category: 'daily',
    titleUr: 'نیند سے جاگنے کی دعا',
    titleEn: 'Upon Waking Up',
    momentUr: 'صبح بیدار ہو کر',
    momentEn: 'Morning',
    ar: 'اَلْحَمْدُ لِلّٰهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    ur: 'سب تعریف اللہ کے لیے ہے جس نے ہمیں نیند کے بعد زندہ کیا اور اسی کی طرف لوٹنا ہے۔',
    en: 'All praise is for Allah who gave us life after sleep, and to Him is the return.',
    ref: 'Sahih al-Bukhari 6312',
  },
  {
    id: 'kids-toilet-in',
    category: 'daily',
    titleUr: 'واش روم جانے سے پہلے کی دعا',
    titleEn: 'Entering the Washroom',
    momentUr: 'بایاں قدم اندر رکھتے ہوئے',
    momentEn: 'Before Entering',
    ar: 'اَللّٰهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ',
    ur: 'اے اللہ! میں ہر طرح کے ناپاک شیاطین اور برائیوں سے تیری پناہ مانگتا ہوں۔',
    en: 'O Allah, I seek refuge in You from all impure evil and harm.',
    ref: 'Sahih al-Bukhari 142',
  },
  {
    id: 'kids-toilet-out',
    category: 'daily',
    titleUr: 'واش روم سے نکلنے کی دعا',
    titleEn: 'Leaving the Washroom',
    momentUr: 'دایاں قدم باہر رکھ کر',
    momentEn: 'Cleanliness',
    ar: 'غُفْرَانَكَ',
    ur: 'اے اللہ! میں تیری بخشش اور معافی مانگتا ہوں۔',
    en: 'O Allah, I ask for Your forgiveness.',
    ref: 'Sunan Abi Dawud 30',
  },
  {
    id: 'kids-clothes',
    category: 'daily',
    titleUr: 'کپڑے پہننے کی دعا',
    titleEn: 'Putting On Clothes',
    momentUr: 'کپڑے پہنتے وقت',
    momentEn: 'Dressing Up',
    ar: 'اَلْحَمْدُ لِلّٰهِ الَّذِي كَسَانِي هٰذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ',
    ur: 'سب تعریف اللہ کے لیے جس نے مجھے یہ لباس پہنایا اور میری طاقت کے بغیر مجھے عطا کیا۔',
    en: 'All praise is to Allah who clothed me with this and provided it for me without any power from myself.',
    ref: 'Sunan Abi Dawud 4023',
  },
  {
    id: 'kids-mirror',
    category: 'daily',
    titleUr: 'آئینہ دیکھنے کی دعا',
    titleEn: 'Looking in the Mirror',
    momentUr: 'تیار ہوتے وقت',
    momentEn: 'Character & Beauty',
    ar: 'اَللّٰهُمَّ أَنْتَ حَسَّنْتَ خَلْقِي فَحَسِّنْ خُلُقِي',
    ur: 'اے اللہ! تو نے میری صورت خوبصورت بنائی، اب میرے اخلاق بھی اچھے فرما دے۔',
    en: 'O Allah, just as You have made my appearance good, make my character good too.',
    ref: 'Musnad Ahmad 24392',
  },
  {
    id: 'kids-home-out',
    category: 'home',
    titleUr: 'گھر سے نکلنے کی دعا',
    titleEn: 'Leaving Home',
    momentUr: 'باہر نکلتے وقت',
    momentEn: 'Going Outside',
    ar: 'بِسْمِ اللّٰهِ تَوَكَّلْتُ عَلَى اللّٰهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللّٰهِ',
    ur: 'اللہ کے نام سے، میں نے اللہ پر بھروسا کیا، نیکی کی طاقت اللہ ہی کی مدد سے ہے۔',
    en: 'In the name of Allah, I place my trust in Allah; there is no power except through Allah.',
    ref: 'Abu Dawud 5095',
  },
  {
    id: 'kids-home-in',
    category: 'home',
    titleUr: 'گھر میں داخل ہونے کی دعا',
    titleEn: 'Entering Home',
    momentUr: 'گھر آ کر سلام کے ساتھ',
    momentEn: 'Back Home',
    ar: 'بِسْمِ اللّٰهِ وَلَجْنَا وَبِسْمِ اللّٰهِ خَرَجْنَا وَعَلَى اللّٰهِ رَبِّنَا تَوَكَّلْنَا',
    ur: 'اللہ کے نام سے ہم داخل ہوئے، اللہ کے نام سے نکلے اور اپنے رب اللہ پر بھروسا کیا۔',
    en: 'In the name of Allah we enter, in the name of Allah we leave, and upon our Lord we rely.',
    ref: 'Sunan Abi Dawud 5096',
  },
  {
    id: 'kids-travel',
    category: 'home',
    titleUr: 'گاڑی یا سفر کی دعا',
    titleEn: 'Boarding a Vehicle / Travel',
    momentUr: 'اسکول بس یا کار میں بیٹھ کر',
    momentEn: 'Safe Journey',
    ar: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ',
    ur: 'پاک ہے وہ ذات جس نے یہ سواری ہمارے بس میں کر دی، اور بے شک ہم اپنے رب کی طرف لوٹنے والے ہیں۔',
    en: 'Glory to Him who subjected this ride for us, and surely to our Lord we will return.',
    ref: 'Surah Az-Zukhruf 43:13-14',
  },
  {
    id: 'kids-rain',
    category: 'home',
    titleUr: 'بارش برستے وقت کی دعا',
    titleEn: 'When It Rains',
    momentUr: 'بارش دیکھ کر',
    momentEn: 'Blessing of Rain',
    ar: 'اَللّٰهُمَّ صَيِّبًا نَافِعًا',
    ur: 'اے اللہ! یہ بارش ہمارے لیے فائدہ مند اور رحمت والی بنا دے۔',
    en: 'O Allah, make it a beneficial and soothing rain.',
    ref: 'Sahih al-Bukhari 1032',
  },
  {
    id: 'kids-masjid-in',
    category: 'masjid',
    titleUr: 'مسجد میں داخل ہونے کی دعا',
    titleEn: 'Entering the Masjid',
    momentUr: 'دایاں قدم رکھ کر',
    momentEn: 'At the Masjid',
    ar: 'اَللّٰهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    ur: 'اے اللہ! میرے لیے اپنی رحمت کے دروازے کھول دے۔',
    en: 'O Allah, open the doors of Your mercy for me.',
    ref: 'Sahih Muslim 713',
  },
  {
    id: 'kids-masjid-out',
    category: 'masjid',
    titleUr: 'مسجد سے نکلنے کی دعا',
    titleEn: 'Leaving the Masjid',
    momentUr: 'بایاں قدم باہر رکھ کر',
    momentEn: 'After Prayer',
    ar: 'اَللّٰهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    ur: 'اے اللہ! میں تجھ سے تیرا فضل اور برکت مانگتا ہوں۔',
    en: 'O Allah, I ask You for Your bounty and blessings.',
    ref: 'Sahih Muslim 713',
  },
  {
    id: 'kids-wudu-after',
    category: 'masjid',
    titleUr: 'وضو کے بعد کی دعا',
    titleEn: 'After Finishing Wudu',
    momentUr: 'وضو مکمل کر کے',
    momentEn: 'Clean for Namaz',
    ar: 'أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهٗ لَا شَرِيكَ لَهٗ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهٗ وَرَسُولُهٗ',
    ur: 'میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں اور محمد ﷺ اس کے بندے اور رسول ہیں۔',
    en: 'I bear witness that none is worthy of worship except Allah, and Muhammad (PBUH) is His servant and messenger.',
    ref: 'Sahih Muslim 234',
  },
  {
    id: 'kids-adhan-after',
    category: 'masjid',
    titleUr: 'اذان کے بعد کی دعا',
    titleEn: 'After Hearing Adhan',
    momentUr: 'اذان مکمل ہونے پر',
    momentEn: 'Prayer Call',
    ar: 'اَللّٰهُمَّ رَبَّ هٰذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
    ur: 'اے اللہ! اس کامل پکار اور قائم ہونے والی نماز کے رب! محمد ﷺ کو وسیلہ، فضیلت اور مقامِ محمود عطا فرما۔',
    en: 'O Allah, Lord of this perfect call and established prayer, grant Muhammad (PBUH) Al-Wasilah and excellence.',
    ref: 'Sahih al-Bukhari 614',
  },
  {
    id: 'kids-knowledge',
    category: 'manners',
    titleUr: 'علم میں اضافے کی دعا',
    titleEn: 'Dua for Learning & Knowledge',
    momentUr: 'پڑھائی اور سبق سے پہلے',
    momentEn: 'School & Qaida',
    ar: 'رَبِّ زِدْنِي عِلْمًا',
    ur: 'اے میرے رب! میرے علم میں اضافہ فرما۔',
    en: 'My Lord, increase me in knowledge.',
    ref: 'Surah Ta-Ha 20:114',
  },
  {
    id: 'kids-study-ease',
    category: 'manners',
    titleUr: 'سبق یاد کرنے اور آسانی کی دعا',
    titleEn: 'Ease in Speaking & Studying',
    momentUr: 'امتحان اور کلاس سے پہلے',
    momentEn: 'Study Help',
    ar: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي',
    ur: 'اے میرے رب! میرا سینہ کھول دے اور میرا کام آسان فرما دے۔',
    en: 'My Lord, expand my chest for me and make my task easy for me.',
    ref: 'Surah Ta-Ha 20:25-26',
  },
  {
    id: 'kids-parents',
    category: 'manners',
    titleUr: 'ماں باپ کے لیے دعا',
    titleEn: 'Dua for Parents',
    momentUr: 'ہر نماز کے بعد اور روزانہ',
    momentEn: 'For Mom & Dad',
    ar: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    ur: 'اے میرے رب! ان دونوں پر رحم فرما جیسے انہوں نے بچپن میں مجھے پیار سے پالا۔',
    en: 'My Lord, have mercy upon them as they brought me up when I was small.',
    ref: 'Surah Al-Isra 17:24',
  },
  {
    id: 'kids-sneeze',
    category: 'manners',
    titleUr: 'چھینک آنے اور جواب کی دعا',
    titleEn: 'When Sneezing & Replying',
    momentUr: 'چھینک پر شکر ادا کرنا',
    momentEn: 'Sunnah Etiquette',
    ar: 'اَلْحَمْدُ لِلّٰهِ ۝ يَرْحَمُكَ اللّٰهُ',
    ur: 'چھینکنے والا کہے: الحمدللہ (سب تعریف اللہ کے لیے)، سننے والا کہے: یرحمک اللہ (اللہ تم پر رحم کرے)۔',
    en: 'Say Alhamdulillah (Praise Allah); the listener replies YarhamukAllah (May Allah have mercy on you).',
    ref: 'Sahih al-Bukhari 6224',
  },
  {
    id: 'kids-anger',
    category: 'manners',
    titleUr: 'غصہ آئے تو پڑھنے کی دعا',
    titleEn: 'When Feeling Angry',
    momentUr: 'دل کو پرسکون کرنے کے لیے',
    momentEn: 'Calm Heart',
    ar: 'أَعُوذُ بِاللّٰهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
    ur: 'میں شیطان مردود سے اللہ کی پناہ مانگتا ہوں۔',
    en: 'I seek refuge with Allah from the accursed Shaytan.',
    ref: 'Sahih al-Bukhari 3282',
  },
  {
    id: 'kids-goodness',
    category: 'manners',
    titleUr: 'دنیا اور آخرت کی بھلائی کی دعا',
    titleEn: 'Goodness in Both Worlds',
    momentUr: 'ہر وقت مانگنے کی پیاری دعا',
    momentEn: 'Quranic Dua',
    ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    ur: 'اے ہمارے رب! ہمیں دنیا میں بھی بھلائی دے اور آخرت میں بھی بھلائی دے اور ہمیں آگ کے عذاب سے بچا۔',
    en: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the Fire.',
    ref: 'Surah Al-Baqarah 2:201',
  },
];

export const KIDS_WUDU_STEPS: {
  step: number;
  titleUr: string;
  titleEn: string;
  descUr: string;
  descEn: string;
}[] = [
  {
    step: 1,
    titleUr: 'بسم اللہ اور نیت',
    titleEn: 'Say Bismillah & Intention',
    descUr: 'دل میں وضو کی نیت کریں اور بِسْمِ اللّٰهِ پڑھیں۔',
    descEn: 'Make intention in your heart for Wudu and say Bismillah.',
  },
  {
    step: 2,
    titleUr: 'دونوں ہاتھ دھونا (۳ بار)',
    titleEn: 'Wash Both Hands (3x)',
    descUr: 'دونوں ہاتھ گٹوں تک تین بار اچھی طرح دھوئیں۔',
    descEn: 'Wash both hands up to the wrists three times.',
  },
  {
    step: 3,
    titleUr: 'کلی کرنا (۳ بار)',
    titleEn: 'Rinse Mouth (3x)',
    descUr: 'دائیں ہاتھ سے پانی لے کر تین بار اچھی طرح کلی کریں۔',
    descEn: 'Rinse your mouth thoroughly three times using your right hand.',
  },
  {
    step: 4,
    titleUr: 'ناک صاف کرنا (۳ بار)',
    titleEn: 'Clean Nose (3x)',
    descUr: 'ناک میں ہلکا سا پانی ڈال کر بائیں ہاتھ سے صاف کریں۔',
    descEn: 'Gently sniff water into the nose and blow it out with the left hand.',
  },
  {
    step: 5,
    titleUr: 'چہرہ دھونا (۳ بار)',
    titleEn: 'Wash Face (3x)',
    descUr: 'پیشانی سے ٹھوڑی تک اور ایک کان سے دوسرے کان تک پورا چہرہ دھوئیں۔',
    descEn: 'Wash your whole face from forehead to chin, and ear to ear, three times.',
  },
  {
    step: 6,
    titleUr: 'بازو کہنیوں سمیت (۳ بار)',
    titleEn: 'Wash Arms to Elbows (3x)',
    descUr: 'پہلے دایاں بازو اور پھر بایاں بازو کہنیوں سمیت دھوئیں۔',
    descEn: 'Wash your right arm including the elbow 3 times, then the left arm 3 times.',
  },
  {
    step: 7,
    titleUr: 'سر اور کانوں کا مسح (۱ بار)',
    titleEn: 'Wipe Head & Ears (1x)',
    descUr: 'گیلے ہاتھوں سے سر کا مسح کریں اور کان صاف کریں۔',
    descEn: 'Wipe over your head once with wet hands and wipe the inside/back of ears.',
  },
  {
    step: 8,
    titleUr: 'پاؤں ٹخنوں سمیت (۳ بار)',
    titleEn: 'Wash Feet to Ankles (3x)',
    descUr: 'پہلے دایاں پاؤں اور پھر بایاں پاؤں ٹخنوں سمیت دھوئیں۔',
    descEn: 'Wash your right foot up to the ankle 3 times, then your left foot 3 times.',
  },
];

export const KIDS_NAMAZ_STEPS: KidsNamazStep[] = [
  {
    step: 1,
    titleUr: 'تیاری اور نماز کی نیت',
    titleEn: 'Preparation & Niyyah (Intention)',
    postureUr: 'باوضو ہو کر پاک جگہ پر قبلہ کی طرف منہ کر کے سیدھے کھڑے ہوں',
    postureEn: 'Stand cleanly after Wudu facing the Qibla with calm focus',
    ar: 'نَوَيْتُ أَنْ أُصَلِّيَ لِلّٰهِ تَعَالٰى صَلَاةَ الْفَرْضِ مُتَوَجِّهًا إِلَىٰ جِهَةِ الْكَعْبَةِ الشَّرِيفَةِ',
    ur: 'دل میں نیت کریں کہ آپ کون سی نماز اور کتنی رکعتیں صرف اللہ کے لیے پڑھ رہے ہیں (مثلاً ۲ رکعت فرض فجر)۔',
    en: 'Make a sincere intention in your heart for which prayer and how many rakats you are praying for Allah.',
  },
  {
    step: 2,
    titleUr: 'تکبیرِ تحریمہ (نماز شروع کرنا)',
    titleEn: 'Takbeer-e-Tahreema (Starting Prayer)',
    postureUr: 'دونوں ہاتھ کانوں کی لو تک اٹھا کر اللہ اکبر کہیں اور ہاتھ باندھ لیں',
    postureEn: 'Raise hands beside your ears/shoulders, say Allahu Akbar, then fold hands (right over left)',
    ar: 'اللّٰهُ أَكْبَرُ',
    ur: 'اللہ سب سے بڑا ہے۔ لڑکے ناف کے نیچے اور لڑکیاں سینے پر دایاں ہاتھ بائیں ہاتھ پر رکھیں، اور نظر سجدے کی جگہ رکھیں۔',
    en: 'Allah is the Greatest. Fold your right hand gently over your left and look down toward the spot of Sujood.',
  },
  {
    step: 3,
    titleUr: 'ثنا (ابتدائی حمد و ثنا)',
    titleEn: 'Recite Full Thana (Opening Praise)',
    postureUr: 'پہلی رکعت میں ہاتھ باندھ کر آہستہ سے ثنا پڑھیں',
    postureEn: 'Recite quietly in the first rakat while standing respectfully',
    ar: 'سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالٰى جَدُّكَ وَلَا إِلٰهَ غَيْرُكَ',
    ur: 'اے اللہ! تو پاک ہے اور تیری ہی تعریف ہے، تیرا نام برکت والا ہے، تیری شان بلند ہے اور تیرے سوا کوئی معبود نہیں۔',
    en: 'Glory be to You, O Allah, and all praise is Yours. Blessed is Your name, exalted is Your majesty, and there is none worthy of worship besides You.',
  },
  {
    step: 4,
    titleUr: 'تعوذ اور تسمیہ',
    titleEn: 'Ta’awwuz & Tasmiyah',
    postureUr: 'قرآن کی تلاوت شروع کرنے سے پہلے آہستہ پڑھیں',
    postureEn: 'Recite softly before Surah Al-Fatiha',
    ar: 'أَعُوذُ بِاللّٰهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللّٰهِ الرَّحْمَٰنِ الرَّحِيمِ',
    ur: 'میں شیطان مردود سے اللہ کی پناہ مانگتا ہوں۔ شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے۔',
    en: 'I seek refuge in Allah from the accursed Shaytan. In the Name of Allah, the Entirely Merciful, the Especially Merciful.',
  },
  {
    step: 5,
    titleUr: 'مکمل سورۃ الفاتحہ',
    titleEn: 'Complete Surah Al-Fatiha',
    postureUr: 'ہر رکعت میں سورۃ الفاتحہ مکمل پڑھنا ضروری ہے (آخر میں آہستہ آمین کہیں)',
    postureEn: 'Recite all 7 verses clearly in every rakat, ending quietly with Ameen',
    ar: 'الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ۝ آمِين',
    ur: 'سب تعریف اللہ ہی کے لیے ہے جو تمام جہانوں کا رب ہے، بڑا مہربان نہایت رحم والا، بدلے کے دن کا مالک۔ ہم تیری ہی عبادت کرتے ہیں اور تجھی سے مدد مانگتے ہیں۔ ہمیں سیدھے راستے پر چلا، ان لوگوں کے راستے پر جن پر تو نے انعام کیا، نہ کہ جن پر غضب ہوا اور نہ گمراہوں کے۔ (آمین)',
    en: 'All praise is due to Allah, Lord of the worlds, the Most Merciful, Master of the Day of Judgment. You alone we worship and You alone we ask for help. Guide us on the straight path — the path of those You blessed, not those who earned anger or went astray. (Ameen)',
  },
  {
    step: 6,
    titleUr: 'دوسری سورت ملانا (مثلاً سورۃ الاخلاص)',
    titleEn: 'Recite a Short Surah (e.g., Al-Ikhlas)',
    postureUr: 'پہلی دو رکعتوں میں الفاتحہ کے بعد کوئی سورت یا تین آیات پڑھیں',
    postureEn: 'In Rakats 1 & 2 recite any short Surah after Al-Fatiha (Rakats 3 & 4 of Fard use Al-Fatiha only)',
    ar: 'قُلْ هُوَ اللّٰهُ أَحَدٌ ۝ اللّٰهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ',
    ur: 'کہہ دو کہ وہ اللہ ایک ہے۔ اللہ بے نیاز ہے۔ نہ اس کی کوئی اولاد ہے اور نہ وہ کسی کی اولاد ہے، اور کوئی اس کے برابر نہیں۔',
    en: 'Say: He is Allah, the One; Allah, the Eternal Refuge. He neither begets nor is born, nor is there anything comparable to Him.',
  },
  {
    step: 7,
    titleUr: 'رکوع (جھکنا)',
    titleEn: 'Ruku (Bowing)',
    postureUr: 'اللہ اکبر کہہ کر جھکیں، کمر سیدھی رکھیں اور دونوں ہاتھ گھٹنوں پر رکھیں',
    postureEn: 'Say Allahu Akbar, bow with a flat back and hands gripping your knees',
    ar: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ',
    ur: 'میرا عظمت والا رب پاک ہے۔ (تین بار سکون سے پڑھیں)',
    en: 'Glory be to my Lord, the Most Great. (Recite calmly 3 times)',
  },
  {
    step: 8,
    titleUr: 'قومہ (رکوع سے سیدھے کھڑے ہونا)',
    titleEn: 'Qawmah (Standing Upright Again)',
    postureUr: 'رکوع سے اٹھتے ہوئے تسمیع اور سیدھے کھڑے ہو کر تحمید کہیں',
    postureEn: 'Rise smoothly upright until your back is completely straight',
    ar: 'سَمِعَ اللّٰهُ لِمَنْ حَمِدَهٗ ۝ رَبَّنَا وَلَكَ الْحَمْدُ',
    ur: 'اللہ نے اس کی بات سن لی جس نے اس کی تعریف کی۔ اے ہمارے رب! سب تعریف تیرے ہی لیے ہے۔',
    en: 'Allah hears whoever praises Him. Our Lord, to You belongs all praise.',
  },
  {
    step: 9,
    titleUr: 'پہلا سجدہ',
    titleEn: 'First Sujood (Prostration)',
    postureUr: 'اللہ اکبر کہہ کر پیشانی، ناک، دونوں ہتھیلیاں، گھٹنے اور پاؤں کی انگلیاں زمین پر رکھیں',
    postureEn: 'Say Allahu Akbar and rest forehead, nose, palms, knees, and toes gently on the prayer mat',
    ar: 'سُبْحَانَ رَبِّيَ الْأَعْلَىٰ',
    ur: 'میرا سب سے بلند رب پاک ہے۔ (تین بار سکون سے پڑھیں)',
    en: 'Glory be to my Lord, the Most High. (Recite calmly 3 times)',
  },
  {
    step: 10,
    titleUr: 'جلسہ (دو سجدوں کے درمیان بیٹھنا)',
    titleEn: 'Jalsa (Sitting Between Two Sujoods)',
    postureUr: 'اللہ اکبر کہہ کر گھٹنوں پر ہاتھ رکھ کر اطمینان سے بیٹھیں',
    postureEn: 'Say Allahu Akbar, sit upright on your legs with hands on thighs, and make a brief dua',
    ar: 'رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي',
    ur: 'اے میرے رب! مجھے بخش دے، اے میرے رب! مجھے معاف فرما دے۔',
    en: 'My Lord, forgive me! My Lord, forgive me!',
  },
  {
    step: 11,
    titleUr: 'دوسرا سجدہ اور اگلی رکعت',
    titleEn: 'Second Sujood & Standing for Rakat 2',
    postureUr: 'اللہ اکبر کہہ کر دوسرا سجدہ کریں، پھر دوسری رکعت کے لیے کھڑے ہو جائیں',
    postureEn: 'Perform the second Sujood, then say Allahu Akbar and stand for Rakat 2 (no Thana in Rakat 2)',
    ar: 'سُبْحَانَ رَبِّيَ الْأَعْلَىٰ',
    ur: 'تین بار پڑھ کر پہلی رکعت مکمل ہو گئی۔ دوسری رکعت میں بسم اللہ سے شروع کر کے سورۃ الفاتحہ اور سورت پڑھیں، پھر رکوع اور دو سجدے کریں۔',
    en: 'Recite 3 times to finish Rakat 1. Stand for Rakat 2 reciting Bismillah, Al-Fatiha, a short Surah, then Ruku and 2 Sujoods.',
  },
  {
    step: 12,
    titleUr: 'قعدہ اور مکمل تشہد (التحیات)',
    titleEn: 'Qa’dah & Complete Tashahhud (Attahiyyat)',
    postureUr: 'ہر دو رکعت کے بعد بیٹھ کر مکمل التحیات پڑھیں (لا الہ پر شہادت کی انگلی اٹھائیں)',
    postureEn: 'After Rakat 2 sit calmly and recite complete Attahiyyat (raise index finger at La ilaha illaAllah)',
    ar: 'اَلتَّحِيَّاتُ لِلّٰهِ وَالصَّلَوَاتُ وَالطَّيِّبَاتُ ۝ اَلسَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهٗ ۝ اَلسَّلَامُ عَلَيْنَا وَعَلٰى عِبَادِ اللّٰهِ الصَّالِحِينَ ۝ أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهٗ وَرَسُولُهٗ',
    ur: 'تمام قولی، بدنی اور مالی عبادتیں اللہ ہی کے لیے ہیں۔ اے نبی! آپ پر سلام اور اللہ کی رحمت اور برکتیں ہوں۔ ہم پر اور اللہ کے نیک بندوں پر سلام ہو۔ میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں اور محمد ﷺ اس کے بندے اور رسول ہیں۔ (۳ یا ۴ رکعت نماز ہو تو تیسری رکعت کے لیے کھڑے ہوں، ورنہ درود پڑھیں)',
    en: 'All compliments, prayers, and pure things belong to Allah. Peace be upon you, O Prophet, and the mercy of Allah and His blessings. Peace be upon us and upon the righteous servants of Allah. I bear witness there is no deity except Allah, and Muhammad (PBUH) is His servant and messenger. (If praying 3 or 4 rakats, stand for the remaining rakats; at the final sitting continue to Durood.)',
  },
  {
    step: 13,
    titleUr: 'مکمل درودِ ابراہیمی اور دعائے ماثورہ',
    titleEn: 'Complete Durood-e-Ibrahimi & Final Dua',
    postureUr: 'آخری قعدہ میں تشہد کے بعد مکمل درود اور دعا پڑھیں',
    postureEn: 'In the final sitting after Tashahhud, recite complete Durood and the final Dua before Salam',
    ar: 'اَللّٰهُمَّ صَلِّ عَلٰى مُحَمَّدٍ وَعَلٰى آلِ مُحَمَّدٍ كَمَا صَلَّيْتَ عَلٰى إِبْرَاهِيمَ وَعَلٰى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ ۝ اَللّٰهُمَّ بَارِكْ عَلٰى مُحَمَّدٍ وَعَلٰى آلِ مُحَمَّدٍ كَمَا بَارَكْتَ عَلٰى إِبْرَاهِيمَ وَعَلٰى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ ۝ رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
    ur: 'اے اللہ! محمد ﷺ اور ان کی آل پر رحمت اور برکت نازل فرما جیسے تو نے ابراہیم علیہ السلام اور ان کی آل پر رحمت و برکت نازل فرمائی۔ اے میرے رب! مجھے اور میری اولاد کو نماز قائم کرنے والا بنا، ہماری دعا قبول فرما اور حساب کے دن مجھے، میرے والدین کو اور تمام مومنوں کو بخش دے۔',
    en: 'O Allah, send peace and blessings upon Muhammad (PBUH) and the family of Muhammad as You sent peace and blessings upon Ibrahim (AS) and his family; indeed You are Praiseworthy and Glorious. My Lord, make me and my family steadfast in prayer, accept my prayer, and forgive me, my parents, and all believers on the Day of Judgment.',
  },
  {
    step: 14,
    titleUr: 'سلام پھیرنا (نماز کا اختتام)',
    titleEn: 'Ending Salam (Completing Namaz)',
    postureUr: 'پہلے دائیں کندھے کی طرف اور پھر بائیں کندھے کی طرف چہرہ پھیر کر سلام کہیں',
    postureEn: 'Turn your head gently to the right, then to the left, saying Salam',
    ar: 'اَلسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ',
    ur: 'تم پر سلامتی اور اللہ کی رحمت ہو۔ مبارک ہو! آپ کی نماز مکمل ہو گئی۔',
    en: 'Peace and mercy of Allah be upon you. Well done — your Namaz is complete!',
  },
];

export const KIDS_NAMAZ_RAKATS: KidsNamazRakatItem[] = [
  {
    id: 'fajr',
    ur: 'فجر',
    en: 'Fajr',
    fard: 2,
    breakdownUr: '۲ سنت مؤکدہ + ۲ فرض (کل ۴ رکعتیں)',
    breakdownEn: '2 Sunnah + 2 Fard (4 total)',
    niyyahUr: 'نیت: میں نے ۲ رکعت نمازِ فجر فرض واسطے اللہ تعالیٰ کے منہ طرف کعبہ شریف کے، اللہ اکبر۔',
    niyyahEn: 'Intention: I intend to pray 2 Fard rakats of Fajr sincerely for Allah, facing Qibla.',
  },
  {
    id: 'zuhr',
    ur: 'ظہر',
    en: 'Zuhr',
    fard: 4,
    breakdownUr: '۴ سنت + ۴ فرض + ۲ سنت + ۲ نفل (کل ۱۲ رکعتیں)',
    breakdownEn: '4 Sunnah + 4 Fard + 2 Sunnah + 2 Nafl (12 total)',
    niyyahUr: 'نیت: میں نے ۴ رکعت نمازِ ظہر فرض واسطے اللہ تعالیٰ کے منہ طرف کعبہ شریف کے، اللہ اکبر۔',
    niyyahEn: 'Intention: I intend to pray 4 Fard rakats of Zuhr sincerely for Allah, facing Qibla.',
  },
  {
    id: 'asr',
    ur: 'عصر',
    en: 'Asr',
    fard: 4,
    breakdownUr: '۴ سنت غیر مؤکدہ + ۴ فرض (کل ۸ رکعتیں)',
    breakdownEn: '4 Sunnah (optional) + 4 Fard (8 total)',
    niyyahUr: 'نیت: میں نے ۴ رکعت نمازِ عصر فرض واسطے اللہ تعالیٰ کے منہ طرف کعبہ شریف کے، اللہ اکبر۔',
    niyyahEn: 'Intention: I intend to pray 4 Fard rakats of Asr sincerely for Allah, facing Qibla.',
  },
  {
    id: 'maghrib',
    ur: 'مغرب',
    en: 'Maghrib',
    fard: 3,
    breakdownUr: '۳ فرض + ۲ سنت + ۲ نفل (کل ۷ رکعتیں)',
    breakdownEn: '3 Fard + 2 Sunnah + 2 Nafl (7 total)',
    niyyahUr: 'نیت: میں نے ۳ رکعت نمازِ مغرب فرض واسطے اللہ تعالیٰ کے منہ طرف کعبہ شریف کے، اللہ اکبر۔',
    niyyahEn: 'Intention: I intend to pray 3 Fard rakats of Maghrib sincerely for Allah, facing Qibla.',
  },
  {
    id: 'isha',
    ur: 'عشاء',
    en: 'Isha',
    fard: 4,
    breakdownUr: '۴ سنت + ۴ فرض + ۲ سنت + ۲ نفل + ۳ وتر + ۲ نفل (کل ۱۷ رکعتیں)',
    breakdownEn: '4 Sunnah + 4 Fard + 2 Sunnah + 3 Witr + 2 Nafl',
    niyyahUr: 'نیت: میں نے ۴ رکعت نمازِ عشاء فرض واسطے اللہ تعالیٰ کے منہ طرف کعبہ شریف کے، اللہ اکبر۔',
    niyyahEn: 'Intention: I intend to pray 4 Fard rakats of Isha sincerely for Allah, facing Qibla.',
  },
];

export const KIDS_AFTER_NAMAZ_DHIKR: KidsNamazDhikr[] = [
  {
    id: 'dhikr-istighfar',
    titleUr: 'سلام کے فوراً بعد استغفار اور دعا',
    titleEn: 'Right After Salam',
    countUr: '۳ بار استغفار، پھر سلامتی کی دعا',
    countEn: '3x Astaghfirullah + Peace Dua',
    ar: 'أَسْتَغْفِرُ اللّٰهَ ۝ اَللّٰهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    ur: 'میں اللہ سے معافی مانگتا ہوں (۳ بار)۔ اے اللہ! تو ہی سلامتی والا ہے اور تیری ہی طرف سے سلامتی ہے، تو بڑی برکت والا اور عزت والا ہے۔',
    en: 'I seek Allah’s forgiveness (3x). O Allah, You are Peace and from You comes peace. Blessed are You, O Possessor of Majesty and Honor.',
  },
  {
    id: 'dhikr-tasbeeh',
    titleUr: 'تسبیحِ فاطمہ',
    titleEn: 'Tasbeeh Fatimah (33-33-34)',
    countUr: '۳۳ بار سبحان اللہ · ۳۳ بار الحمدللہ · ۳۴ بار اللہ اکبر',
    countEn: '33x SubhanAllah · 33x Alhamdulillah · 34x Allahu Akbar',
    ar: 'سُبْحَانَ اللّٰهِ ۝ اَلْحَمْدُ لِلّٰهِ ۝ اَللّٰهُ أَكْبَرُ',
    ur: 'اللہ پاک ہے (۳۳ بار)، سب تعریف اللہ کے لیے ہے (۳۳ بار)، اللہ سب سے بڑا ہے (۳۴ بار)۔',
    en: 'Glory be to Allah (33x), All praise be to Allah (33x), Allah is the Greatest (34x).',
  },
];

export const KIDS_HADITH_CATEGORIES: {
  id: KidsHadithCategory;
  ur: string;
  en: string;
}[] = [
  { id: 'all', ur: 'تمام احادیث', en: 'All Hadiths' },
  { id: 'manners', ur: 'اچھے اخلاق', en: 'Kindness & Manners' },
  { id: 'family', ur: 'ماں باپ اور پیار', en: 'Parents & Caring' },
  { id: 'faith', ur: 'ایمان اور سچائی', en: 'Truth & Purity' },
  { id: 'learning', ur: 'علم و قرآن', en: 'Quran & Learning' },
];

export const KIDS_HADITHS: KidsHadithItem[] = [
  {
    id: 'kh-smile',
    category: 'manners',
    titleUr: 'مسکرانا بھی صدقہ ہے',
    titleEn: 'Smiling Is Charity',
    ar: 'تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ',
    ur: 'اپنے مسلمان بھائی کے سامنے تمہارا مسکرانا بھی تمہارے لیے صدقہ ہے۔',
    en: 'Your smile in the face of your brother or sister is charity for you.',
    moralUr: 'بچوں کے لیے سبق: ہمیشہ گھر والوں اور دوستوں سے مسکرا کر ملیں۔',
    moralEn: 'Lesson for kids: Greet family and friends warmly with a smile!',
    ref: 'Jami at-Tirmidhi 1956',
  },
  {
    id: 'kh-mother',
    category: 'family',
    titleUr: 'ماں اور باپ کا سب سے بڑا حق',
    titleEn: 'Honoring Mother & Father',
    ar: 'جَاءَ رَجُلٌ إِلَى رَسُولِ اللّٰهِ ﷺ فَقَالَ: مَنْ أَحَقُّ النَّاسِ بِحُسْنِ صَحَابَتِي؟ قَالَ: أُمُّكَ، قَالَ: ثُمَّ مَنْ؟ قَالَ: ثُمَّ أُمُّكَ، قَالَ: ثُمَّ مَنْ؟ قَالَ: ثُمَّ أُمُّكَ، قَالَ: ثُمَّ مَنْ؟ قَالَ: ثُمَّ أَبُوكَ',
    ur: 'ایک صحابی نے پوچھا: سب سے زیادہ اچھے سلوک کا حقدار کون ہے؟ نبی ﷺ نے تین بار فرمایا: تمہاری ماں، اور چوتھی بار فرمایا: تمہارے والد۔',
    en: 'A companion asked: "Who is most deserving of my kindness?" The Prophet (PBUH) replied three times: "Your mother," then said: "Then your father."',
    moralUr: 'بچوں کے لیے سبق: امی ابو کی بات فوراً پیار اور ادب سے مانیں۔',
    moralEn: 'Lesson for kids: Listen to Mom and Dad with respect and love.',
    ref: 'Sahih al-Bukhari 5971',
  },
  {
    id: 'kh-clean',
    category: 'faith',
    titleUr: 'صفائی نصف ایمان ہے',
    titleEn: 'Cleanliness Is Half of Faith',
    ar: 'اَلطُّهُورُ شَطْرُ الْإِيمَانِ وَالْحَمْدُ لِلّٰهِ تَمْلَأُ الْمِيزَانَ',
    ur: 'پاکیزگی اور صفائی آدھا ایمان ہے، اور الحمدللہ نیکیوں کے ترازو کو بھر دیتا ہے۔',
    en: 'Cleanliness is half of faith, and saying Alhamdulillah fills the scale of good deeds.',
    moralUr: 'بچوں کے لیے سبق: وضو، صاف کپڑے اور اپنا کمرہ صاف رکھنا ایمان کی نشانی ہے۔',
    moralEn: 'Lesson for kids: Keep your body, clothes, and room tidy — Allah loves cleanliness!',
    ref: 'Sahih Muslim 223',
  },
  {
    id: 'kh-quran',
    category: 'learning',
    titleUr: 'قرآن سیکھنے اور سکھانے کی فضیلت',
    titleEn: 'Best Are Those Who Learn Quran',
    ar: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    ur: 'تم میں سب سے بہترین وہ شخص ہے جو خود قرآن سیکھے اور دوسروں کو سکھائے۔',
    en: 'The best among you are those who learn the Quran and teach it to others.',
    moralUr: 'بچوں کے لیے سبق: روزانہ تھوڑا سا نورانی قاعدہ اور قرآن ضرور پڑھیں۔',
    moralEn: 'Lesson for kids: Practice Noorani Qaida and Quran every day to earn great reward.',
    ref: 'Sahih al-Bukhari 5027',
  },
  {
    id: 'kh-truth',
    category: 'faith',
    titleUr: 'سچائی جنت کا راستہ ہے',
    titleEn: 'Truthfulness Leads to Paradise',
    ar: 'عَلَيْكُمْ بِالصِّدْقِ فَإِنَّ الصِّدْقَ يَهْدِي إِلَى الْبِرِّ وَإِنَّ الْبِرَّ يَهْدِي إِلَى الْجَنَّةِ',
    ur: 'ہمیشہ سچ بولا کرو کیونکہ سچائی نیکی کی طرف لے جاتی ہے اور نیکی جنت کی طرف لے جاتی ہے۔',
    en: 'Always be truthful, for truthfulness leads to righteousness, and righteousness leads to Paradise.',
    moralUr: 'بچوں کے لیے سبق: غلطی ہو بھی جائے تو کبھی جھوٹ نہ بولیں، ہمیشہ سچ کہیں۔',
    moralEn: 'Lesson for kids: Always tell the truth, even when it feels hard.',
    ref: 'Sahih Muslim 2607',
  },
  {
    id: 'kh-good-word',
    category: 'manners',
    titleUr: 'اچھی بات بھی صدقہ ہے',
    titleEn: 'A Kind Word Is Charity',
    ar: 'اَلْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ',
    ur: 'پیاری اور اچھی بات کہنا بھی صدقہ ہے۔',
    en: 'A kind and good word is an act of charity.',
    moralUr: 'بچوں کے لیے سبق: شکریہ، جزاک اللہ اور میٹھے الفاظ استعمال کریں۔',
    moralEn: 'Lesson for kids: Use gentle words like Thank you and JazakAllah Khairan.',
    ref: 'Sahih al-Bukhari 2989',
  },
  {
    id: 'kh-brotherhood',
    category: 'family',
    titleUr: 'دوسروں کے لیے بھی وہی پسند کرو',
    titleEn: 'Love Good for Others Too',
    ar: 'لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ',
    ur: 'تم میں سے کوئی اس وقت تک کامل مومن نہیں ہو سکتا جب تک اپنے بھائی کے لیے بھی وہی پسند نہ کرے جو اپنے لیے پسند کرتا ہے۔',
    en: 'None of you truly believes until you love for your brother what you love for yourself.',
    moralUr: 'بچوں کے لیے سبق: اپنے کھلونے، کتابیں اور خوشیاں دوسروں کے ساتھ بانٹیں۔',
    moralEn: 'Lesson for kids: Share your toys, snacks, and happiness with others.',
    ref: 'Sahih al-Bukhari 13',
  },
  {
    id: 'kh-muslim-safety',
    category: 'manners',
    titleUr: 'کسی کو تکلیف نہ دینا',
    titleEn: 'Never Hurt Others',
    ar: 'اَلْمُسْلِمُ مَنْ سَلِمَ الْمُسْلِمُونَ مِنْ لِسَانِهِ وَيَدِهِ',
    ur: 'سچا مسلمان وہ ہے جس کی زبان اور ہاتھ سے دوسرے مسلمان محفوظ رہیں۔',
    en: 'A true Muslim is the one from whose tongue and hand others are safe.',
    moralUr: 'بچوں کے لیے سبق: کسی کا مذاق نہ اڑائیں اور نہ کسی کو ہاتھ سے چوٹ پہنچائیں۔',
    moralEn: 'Lesson for kids: Never tease, bully, or hurt anyone with words or hands.',
    ref: 'Sahih al-Bukhari 10',
  },
  {
    id: 'kh-mercy',
    category: 'family',
    titleUr: 'رحم کرنے والوں پر اللہ رحم کرتا ہے',
    titleEn: 'Show Mercy to All',
    ar: 'مَنْ لَا يَرْحَمْ لَا يُرْحَمْ',
    ur: 'جو دوسروں پر رحم نہیں کرتا اس پر بھی رحم نہیں کیا جاتا۔',
    en: 'Whoever does not show mercy to others will not be shown mercy.',
    moralUr: 'بچوں کے لیے سبق: چھوٹے بچوں، بزرگوں اور جانوروں پر بھی رحم کریں۔',
    moralEn: 'Lesson for kids: Be caring toward younger siblings, elders, and animals too.',
    ref: 'Sahih al-Bukhari 6013',
  },
  {
    id: 'kh-no-anger',
    category: 'manners',
    titleUr: 'غصہ نہ کرو',
    titleEn: 'Do Not Get Angry',
    ar: 'لَا تَغْضَبْ',
    ur: 'غصہ نہ کرو! (جب ایک صحابی نے نصیحت چاہی تو نبی ﷺ نے بار بار یہی فرمایا: غصہ نہ کرو)',
    en: 'Do not get angry! (The Prophet PBUH repeated this golden advice three times.)',
    moralUr: 'بچوں کے لیے سبق: جب غصہ آئے تو اعوذ باللہ پڑھیں اور ٹھنڈا پانی پی لیں۔',
    moralEn: 'Lesson for kids: When angry, say A’udhu billah, take a breath, and stay calm.',
    ref: 'Sahih al-Bukhari 6116',
  },
  {
    id: 'kh-knowledge',
    category: 'learning',
    titleUr: 'علم حاصل کرنا جنت کا راستہ ہے',
    titleEn: 'Seeking Knowledge Leads to Jannah',
    ar: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللّٰهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ',
    ur: 'جو شخص علم سیکھنے کے راستے پر چلتا ہے، اللہ اس کے لیے جنت کا راستہ آسان فرما دیتا ہے۔',
    en: 'Whoever walks a path seeking knowledge, Allah makes the path to Paradise easy for them.',
    moralUr: 'بچوں کے لیے سبق: اسکول کا کام اور دینی اسباق شوق اور محنت سے سیکھیں۔',
    moralEn: 'Lesson for kids: Enjoy learning both your school lessons and Islamic studies!',
    ref: 'Sahih Muslim 2699',
  },
  {
    id: 'kh-salam',
    category: 'manners',
    titleUr: 'سلام کو عام کرو',
    titleEn: 'Spread Peace with Salam',
    ar: 'أَفْشُوا السَّلَامَ بَيْنَكُمْ',
    ur: 'آپس میں السلام علیکم کہنے کو عام کرو (اس سے دلوں میں محبت بڑھتی ہے)۔',
    en: 'Spread Salam (greetings of peace) among yourselves.',
    moralUr: 'بچوں کے لیے سبق: گھر میں داخل ہوتے وقت اور ہر مسلمان سے ملتے وقت پہلے سلام کریں۔',
    moralEn: 'Lesson for kids: Be the first to say Assalamu Alaikum when meeting people!',
    ref: 'Sahih Muslim 54',
  },
  {
    id: 'kh-intentions',
    category: 'faith',
    titleUr: 'اعمال کا دارومدار نیت پر ہے',
    titleEn: 'Actions Depend on Intentions',
    ar: 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    ur: 'بے شک تمام اعمال کا دارومدار نیتوں پر ہے اور ہر شخص کو وہی ثواب ملتا ہے جس کی اس نے نیت کی۔',
    en: 'Verily, actions are judged by intentions, and everyone gets rewarded for what they intended.',
    moralUr: 'بچوں کے لیے سبق: ہر اچھا کام صرف اللہ کو خوش کرنے کی نیت سے کریں۔',
    moralEn: 'Lesson for kids: Do good deeds sincerely to please Allah alone.',
    ref: 'Sahih al-Bukhari 1',
  },
  {
    id: 'kh-steady',
    category: 'learning',
    titleUr: 'تھوڑا مگر روزانہ نیک عمل',
    titleEn: 'Consistent Small Good Deeds',
    ar: 'أَحَبُّ الْأَعْمَالِ إِلَى اللّٰهِ أَدْوَمُهَا وَإِنْ قَلَّ',
    ur: 'اللہ کو سب سے پسندیدہ وہ عمل ہے جو ہمیشہ کیا جائے چاہے تھوڑا ہی کیوں نہ ہو۔',
    en: 'The deeds most beloved to Allah are those done regularly, even if they are small.',
    moralUr: 'بچوں کے لیے سبق: روزانہ پانچ وقت نماز، تھوڑا قرآن اور ایک دعا پابندی سے پڑھیں۔',
    moralEn: 'Lesson for kids: Praying daily and reading a little Quran every day beats doing a lot once.',
    ref: 'Sahih al-Bukhari 6464',
  },
  {
    id: 'kh-thank',
    category: 'family',
    titleUr: 'لوگوں کا شکریہ ادا کرنا',
    titleEn: 'Be Thankful to People & Allah',
    ar: 'لَا يَشْكُرُ اللّٰهَ مَنْ لَا يَشْكُرُ النَّاسَ',
    ur: 'جو شخص لوگوں کا شکریہ ادا نہیں کرتا وہ اللہ کا شکر بھی صحیح ادا نہیں کرتا۔',
    en: 'Whoever does not thank people has not truly thanked Allah.',
    moralUr: 'بچوں کے لیے سبق: والدین، اساتذہ اور مدد کرنے والوں کا ہمیشہ شکریہ ادا کریں۔',
    moralEn: 'Lesson for kids: Always say JazakAllah or Thank you to parents, teachers, and helpers.',
    ref: 'Sunan Abi Dawud 4811',
  },
  {
    id: 'kh-gentle',
    category: 'faith',
    titleUr: 'اللہ نرمی کو پسند فرماتا ہے',
    titleEn: 'Allah Loves Gentleness',
    ar: 'إِنَّ اللّٰهَ رَفِيقٌ يُحِبُّ الرِّفْقَ فِي الْأَمْرِ كُلِّهِ',
    ur: 'بے شک اللہ نرمی فرمانے والا ہے اور ہر کام میں نرمی اور پیار کو پسند کرتا ہے۔',
    en: 'Indeed, Allah is Gentle and loves gentleness in all matters.',
    moralUr: 'بچوں کے لیے سبق: بولنے اور کھیلنے میں ہمیشہ نرمی اور صبر سے کام لیں۔',
    moralEn: 'Lesson for kids: Be kind, patient, and gentle when speaking or playing.',
    ref: 'Sahih al-Bukhari 6927',
  },
];

export const KIDS_SHORT_SURAHS: KidsShortSurah[] = [
  {
    id: 'fatiha',
    surahNumber: 1,
    titleUr: 'سورۃ الفاتحہ',
    titleEn: 'Surah Al-Fatiha',
    ar: 'بِسْمِ اللّٰهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ ۝ الرَّحْمَٰنِ الرَّحِيمِ ۝ مَالِكِ يَوْمِ الدِّينِ ۝ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۝ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    ur: 'شروع اللہ کے نام سے جو بڑا مہربان نہایت رحم والا ہے۔ سب تعریف اللہ کے لیے ہے جو تمام جہانوں کا رب ہے۔',
    en: 'In the name of Allah, the Entirely Merciful, the Especially Merciful. All praise is due to Allah, Lord of the worlds...',
  },
  {
    id: 'ikhlas',
    surahNumber: 112,
    titleUr: 'سورۃ الاخلاص',
    titleEn: 'Surah Al-Ikhlas',
    ar: 'قُلْ هُوَ اللّٰهُ أَحَدٌ ۝ اللّٰهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ',
    ur: 'کہہ دیجیے کہ وہ اللہ ایک ہے۔ اللہ بے نیاز ہے۔ نہ اس نے کسی کو جنا اور نہ وہ جنا گیا، اور کوئی اس کا ہمسر نہیں۔',
    en: 'Say, "He is Allah, [who is] One, Allah, the Eternal Refuge. He neither begets nor is born, nor is there to Him any equivalent."',
  },
  {
    id: 'falaq',
    surahNumber: 113,
    titleUr: 'سورۃ الفلق',
    titleEn: 'Surah Al-Falaq',
    ar: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    ur: 'کہہ دیجیے میں صبح کے رب کی پناہ میں آتا ہوں، ہر اس چیز کے شر سے جو اس نے پیدا کی۔',
    en: 'Say, "I seek refuge in the Lord of daybreak, from the evil of that which He created..."',
  },
  {
    id: 'nas',
    surahNumber: 114,
    titleUr: 'سورۃ الناس',
    titleEn: 'Surah An-Nas',
    ar: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    ur: 'کہہ دیجیے میں انسانوں کے رب، انسانوں کے بادشاہ، انسانوں کے معبود کی پناہ میں آتا ہوں۔',
    en: 'Say, "I seek refuge in the Lord of mankind, the Sovereign of mankind, the God of mankind..."',
  },
];
