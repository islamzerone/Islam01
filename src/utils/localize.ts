import type { Lang } from '../types/islam01';

const REF_REPLACEMENTS: [RegExp, string][] = [
  [/Sahih al-Bukhari/gi, 'صحیح بخاری'],
  [/Sahih Bukhari/gi, 'صحیح بخاری'],
  [/Sahih Muslim/gi, 'صحیح مسلم'],
  [/Jami at-Tirmidhi/gi, 'جامع ترمذی'],
  [/Sunan Abi Dawud/gi, 'سنن ابی داود'],
  [/Sunan Abu Dawud/gi, 'سنن ابی داود'],
  [/Sunan Ibn Majah/gi, 'سنن ابن ماجہ'],
  [/An-Nasai al-Kubra/gi, 'السنن الکبریٰ للنسائی'],
  [/Sunan an-Nasai/gi, 'سنن نسائی'],
  [/Al-Muajam al-Awsat/gi, 'المعجم الاوسط'],
  [/Muwatta Imam Malik/gi, 'موطا امام مالک'],
  [/Musnad Ahmad/gi, 'مسند احمد'],
  [/Riyad as-Salihin/gi, 'ریاض الصالحین'],
  [/Mishkat al-Masabih/gi, 'مشکوٰۃ المصابیح'],
  [/Al-Adab Al-Mufrad/gi, 'الادب المفرد'],
  [/Hisn al-Muslim/gi, 'حصن المسلم'],
  [/Surah Al-Baqarah/gi, 'سورۃ البقرہ'],
  [/Surah Al-Inshirah/gi, 'سورۃ الم نشرح'],
  [/Surah At-Talaq/gi, 'سورۃ الطلاق'],
  [/Surah Ar-Rad/gi, 'سورۃ الرعد'],
  [/Surah Az-Zumar/gi, 'سورۃ الزمر'],
  [/Surah Ibrahim/gi, 'سورۃ ابراہیم'],
  [/Surah Ghafir/gi, 'سورۃ المؤمن'],
  [/Surah Al-Isra/gi, 'سورۃ بنی اسرائیل'],
  [/Surah Ta-Ha/gi, 'سورۃ طٰہٰ'],
  [/Surah Al-Furqan/gi, 'سورۃ الفرقان'],
  [/Surah Al-Fatiha/gi, 'سورۃ الفاتحہ'],
  [/Surah/gi, 'سورۃ'],
  [/\bBook\s+(\d+)\b/gi, 'کتاب $1'],
  [/\bHadith\s+(\d+)\b/gi, 'حدیث $1'],
];

export function localizeRef(ref: string, lang: Lang): string {
  if (!ref || lang !== 'ur') return ref;
  let out = ref;
  for (const [pattern, replacement] of REF_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

const GRADE_REPLACEMENTS: [RegExp, string][] = [
  [/Sahih Hasan/gi, 'صحیح حسن'],
  [/Hasan Sahih/gi, 'حسن صحیح'],
  [/Sahih\s+Lighairihi/gi, 'صحیح لغیرہ'],
  [/Hasan\s+Lighairihi/gi, 'حسن لغیرہ'],
  [/Daif\s+Jiddan/gi, 'ضعیف جداً'],
  [/\bSahih\b/gi, 'صحیح'],
  [/\bHasan\b/gi, 'حسن'],
  [/\bDaif\b/gi, 'ضعیف'],
  [/\bMawdu\b/gi, 'موضوع'],
  [/\bIsnaad\s+Sahih\b/gi, 'اسناد صحیح'],
  [/\bChain\s+is\s+strong\b/gi, 'سند مضبوط ہے'],
];

export function localizeHadithGrade(grade: string, lang: Lang): string {
  if (!grade || lang !== 'ur') return grade;
  let out = grade;
  for (const [pattern, replacement] of GRADE_REPLACEMENTS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

const SECTION_TITLE_MAP: Record<string, string> = {
  revelation: 'وحی کا بیان',
  belief: 'ایمان کا بیان',
  faith: 'ایمان کا بیان',
  knowledge: 'علم کا بیان',
  ablutions: 'وضو کا بیان',
  "ablutions (wudu')": 'وضو کا بیان',
  wudu: 'وضو کا بیان',
  bathing: 'غسل کا بیان',
  'bathing (ghusl)': 'غسل کا بیان',
  menstruation: 'حیض کا بیان',
  'menstrual periods': 'حیض کا بیان',
  tayammum: 'تیمم کا بیان',
  'rubbing hands and feet with dust (tayammum)': 'تیمم کا بیان',
  prayer: 'نماز کا بیان',
  'prayers (salat)': 'نماز کا بیان',
  'times of the prayers': 'اوقاتِ نماز کا بیان',
  'call to prayers (adhaan)': 'اذان کا بیان',
  'friday prayer': 'جمعہ کا بیان',
  'two festivals (eids)': 'عیدین کا بیان',
  'witr prayer': 'نمازِ وتر کا بیان',
  'invoking allah for rain (istisqaa)': 'نمازِ استسقاء کا بیان',
  eclipses: 'کسوف کا بیان',
  prostration: 'سجدہ کا بیان',
  'shortening the prayers (at-taqseer)': 'قصر نماز کا بیان',
  'prayer at night (tahajjud)': 'تہجد کا بیان',
  funerals: 'جنائز کا بیان',
  'funerals (al-janaaiz)': 'جنائز کا بیان',
  zakat: 'زکوٰۃ کا بیان',
  'obligatory charity tax (zakat)': 'زکوٰۃ کا بیان',
  hajj: 'حج کا بیان',
  'hajj (pilgrimage)': 'حج کا بیان',
  umrah: 'عمرہ کا بیان',
  fasting: 'روزے کا بیان',
  'night prayer in ramadan (taraweeh)': 'تراویح کا بیان',
  'virtues of the night of qadr': 'شبِ قدر کے فضائل',
  "retiring to a mosque for remembrance of allah (i'tikaf)": 'اعتکاف کا بیان',
  sales: 'خرید و فروخت کا بیان',
  'sales and trade': 'خرید و فروخت کا بیان',
  virtues: 'فضائل کا بیان',
  'virtues and merits of the prophet (pbuh) and his companions': 'فضائلِ نبوی و صحابہؓ',
  marriage: 'نکاح کا بیان',
  divorce: 'طلاق کا بیان',
  food: 'کھانے کا بیان',
  'food, meals': 'کھانے کا بیان',
  drinks: 'پینے کی اشیاء کا بیان',
  medicine: 'طب اور علاج کا بیان',
  dress: 'لباس کا بیان',
  'good manners and form (al-adab)': 'اخلاق و آداب کا بیان',
  invocations: 'دعاؤں کا بیان',
  supplications: 'دعاؤں کا بیان',
  repentance: 'توبہ و استغفار کا بیان',
  destiny: 'تقدیر کا بیان',
  oaths: 'قسموں کا بیان',
  'oaths and vows': 'قسم اور نذر کا بیان',
  judgments: 'احکام و قضاء کا بیان',
  jihad: 'جہاد کا بیان',
  'military expeditions led by the prophet (pbuh) (al-maghaazi)': 'غزواتِ نبوی ﷺ',
  'prophetic commentary on the qur\'an (tafseer of the prophet (pbuh))': 'تفسیرِ قرآن کا بیان',
  'virtues of the qur\'an': 'فضائلِ قرآن کا بیان',
  'to make the heart tender (ar-riqaq)': 'رقاق و آخرت کا بیان',
  afflictions: 'فتنوں کا بیان',
  'oneness, uniqueness of allah (tawheed)': 'توحید کا بیان',
};

export function localizeHadithSectionTitle(title: string, lang: Lang): string {
  if (!title || lang !== 'ur') return title;
  const key = title.trim().toLowerCase();
  if (SECTION_TITLE_MAP[key]) return SECTION_TITLE_MAP[key];
  for (const [k, ur] of Object.entries(SECTION_TITLE_MAP)) {
    if (key.includes(k) && k.length >= 5) return ur;
  }
  return title;
}
