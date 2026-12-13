export type WomensRulingKind = 'obligatory' | 'permissible' | 'prohibited' | 'duty';

export interface ForWomansTopic {
  id: string;
  ruling: WomensRulingKind;
  rulingUr: string;
  rulingEn: string;
  titleUr: string;
  titleEn: string;
  ar?: string;
  detailUr: string;
  detailEn: string;
  actionUr: string;
  actionEn: string;
  refUr: string;
  refEn: string;
}

export interface ForWomansCategory {
  id: string;
  order: string;
  icon: 'mosque' | 'check' | 'ban' | 'heart' | 'users' | 'shirt' | 'scale';
  titleUr: string;
  titleEn: string;
  subtitleUr: string;
  subtitleEn: string;
  topics: ForWomansTopic[];
}

export const FOR_WOMANS_CATEGORIES: ForWomansCategory[] = [
  {
    id: 'ibadaat',
    order: '01',
    icon: 'mosque',
    titleUr: 'عورت کے بنیادی فرائض اور عبادات',
    titleEn: 'Core Obligations & Worship',
    subtitleUr: 'پنجگانہ نماز، روزہ، ذاتی مال کی زکوٰۃ، حصولِ علم اور ایمان کی حفاظت',
    subtitleEn: 'Daily prayers, fasting flexibility, personal zakah, sacred knowledge, and faith',
    topics: [
      {
        id: 'w-salah',
        ruling: 'obligatory',
        rulingUr: 'فرضِ عین',
        rulingEn: 'Obligatory',
        titleUr: 'گھر کے سکون میں پنجگانہ نماز کا اہتمام',
        titleEn: 'Five Daily Prayers in the Tranquility of Home',
        ar: 'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَأَطِعْنَ اللَّهَ وَرَسُولَهُ',
        detailUr:
          'بالغ مسلمان خاتون پر پانچ وقت کی نماز فرض ہے۔ شریعت نے عورت کو مسجد جانے کی مشقت سے رخصت دی ہے اور اس کے لیے گھر کے اندرونی حصے (حجرے) میں نماز ادا کرنے کو زیادہ بافضیلت اور اجر والا قرار دیا ہے، جبکہ اگر وہ پردے و آداب کے ساتھ مسجد جائے تو اسے منع بھی نہیں کیا جائے گا۔',
        detailEn:
          'Five daily prayers are an individual obligation on every adult Muslim woman. Islam grants women ease from commuting to the masjid for congregation, awarding special virtue for praying in the peace of her own home while permitting masjid attendance with proper modesty.',
        actionUr: 'گھر میں ایک صاف اور پرسکون مصلّیٰ کی جگہ مقرر کریں اور وقت کی پابندی کے ساتھ نماز ادا کریں۔',
        actionEn: 'Set aside a clean, quiet prayer space at home and observe all five daily prayers on time.',
        refUr: 'سورۃ الأحزاب ۳۳:۳۳ · سنن ابی داؤد ۵۶۷، ۵۷۰',
        refEn: 'Surah Al-Ahzab 33:33 · Sunan Abi Dawud 567, 570',
      },
      {
        id: 'w-fasting',
        ruling: 'obligatory',
        rulingUr: 'فرض مع شرعی آسانی',
        rulingEn: 'Obligatory with Ease',
        titleUr: 'رمضان کے روزے اور حیض و حمل میں شرعی رخصت',
        titleEn: 'Fasting Ramadan & Concessions During Menstruation or Motherhood',
        ar: 'يُرِيدُ اللَّهُ بِكُمُ الْيُسْرَ وَلَا يُرِيدُ بِكُمُ الْعُسْرَ',
        detailUr:
          'رمضان کے روزے عورت پر فرض ہیں، تاہم ماہواری (حیض) اور نفاس کے دنوں میں روزہ رکھنا منع ہے اور بعد میں صرف ان کی قضا کرنی ہوتی ہے (نماز کی قضا نہیں ہوتی)۔ اسی طرح حاملہ یا دودھ پلانے والی خاتون کو اپنی یا بچے کی صحت کے اندیشے پر روزہ مؤخر کرنے کی رخصت حاصل ہے۔',
        detailEn:
          'Ramadan fasting is obligatory for adult women, yet Islam provides full compassion: fasting is paused during menstruation and postpartum bleeding (making up only the fasts later, never the prayers). Pregnant or nursing mothers may also defer fasts if health requires.',
        actionUr: 'رمضان کے بعد سہولت سے چھوٹے ہوئے روزوں کی قضا مکمل کریں اور ان ایام میں ذکر و دعا جاری رکھیں۔',
        actionEn: 'Make up missed Ramadan fasts steadily after Eid while keeping up dhikr and dua on exempt days.',
        refUr: 'سورۃ البقرۃ ۲:۱۸۵ · صحیح بخاری ۳۲۱ · صحیح مسلم ۳۳۵',
        refEn: 'Surah Al-Baqarah 2:185 · Sahih al-Bukhari 321 · Sahih Muslim 335',
      },
      {
        id: 'w-zakah',
        ruling: 'obligatory',
        rulingUr: 'مالی فرض',
        rulingEn: 'Financial Obligation',
        titleUr: 'اپنے ذاتی سونے، چاندی اور مال کی زکوٰۃ',
        titleEn: 'Paying Zakah on Personal Gold, Silver & Savings',
        ar: 'خُذْ مِنْ أَمْوَالِهِمْ صَدَقَةً تُطَهِّرُهُمْ وَتُزَكِّيهِم بِهَا',
        detailUr:
          'عورت اسلام میں مستقل مالی شخصیت کی مالک ہے۔ اگر اس کی ذاتی ملکیت میں نصاب کے برابر سونا، چاندی، نقدی یا سرمایہ ہو اور اس پر پورا قمری سال گزر جائے تو اس پر خود زکوٰۃ ادا کرنا فرض ہے۔ شوہر یا والد کی طرف سے بطورِ احسان ادا کرنا جائز ہے، ورنہ عورت خود اپنے مال سے ادا کرے۔',
        detailEn:
          'A Muslim woman is an independent financial entity. When her personally owned gold, silver, cash, or investments meet Nisab for a full lunar year, paying Zakah rests directly on her (her husband may pay it on her behalf by agreement, or she pays from her own means).',
        actionUr: 'اپنے ذاتی زیورات اور بچت کا سالانہ حساب رکھیں اور مستحقین تک وقت پر زکوٰۃ پہنچائیں۔',
        actionEn: 'Track your personal gold and savings annually on a set Hijri date and fulfill Zakah promptly.',
        refUr: 'سورۃ التوبۃ ۹:۱۰۳ · سنن ابی داؤد ۱۵۶۳',
        refEn: 'Surah At-Tawbah 9:103 · Sunan Abi Dawud 1563',
      },
      {
        id: 'w-ilm',
        ruling: 'duty',
        rulingUr: 'دینی ذمہ داری',
        rulingEn: 'Essential Duty',
        titleUr: 'دینی و دنیوی علم کا حصول اور فہمِ شریعت',
        titleEn: 'Seeking Sacred Knowledge & Understanding Religion',
        ar: 'طَلَبُ الْعِلْمِ فَرِيضَةٌ عَلَى كُلِّ مُسْلِمٍ',
        detailUr:
          'دین کے بنیادی عقائد، طہارت، نماز، روزہ، حج، حلال و حرام اور اخلاقیات کا علم حاصل کرنا ہر مسلمان عورت پر اسی طرح فرض ہے جس طرح مرد پر۔ امہات المؤمنین بالخصوص حضرت عائشہ صدیقہ رضی اللہ عنہا امت کی عظیم فقیہہ اور معلمہ تھیں۔',
        detailEn:
          'Learning essential beliefs, purity, worship, ethics, and halal/haram rulings is obligatory upon women just as upon men. Our Mother Aishah (may Allah be pleased with her) stood among the greatest jurists and teachers of the Ummah.',
        actionUr: 'قرآن، مستند احادیث اور خواتین کے فقہی مسائل کسی معتبر عالم یا صحیح کتاب سے روزانہ سیکھیں۔',
        actionEn: 'Dedicate daily time to studying Quran, authentic Hadith, and practical jurisprudence from reliable teachers.',
        refUr: 'سنن ابن ماجہ ۲۲۴ · صحیح بخاری ۱۰۱',
        refEn: 'Sunan Ibn Majah 224 · Sahih al-Bukhari 101',
      },
      {
        id: 'w-equality-reward',
        ruling: 'duty',
        rulingUr: 'ایمانی بشارت',
        rulingEn: 'Spiritual Dignity',
        titleUr: 'ایمان، تقویٰ اور عملِ صالح میں برابر کا اجر',
        titleEn: 'Equal Spiritual Worth & Reward Before Allah',
        ar: 'إِنَّ الْمُسْلِمِينَ وَالْمُسْلِمَاتِ وَالْمُؤْمِنِينَ وَالْمُؤْمِنَاتِ ... أَعَدَّ اللَّهُ لَهُم مَّغْفِرَةً وَأَجْرًا عَظِيمًا',
        detailUr:
          'اللہ تعالیٰ کے نزدیک عزت اور مغفرت کا معیار جنس نہیں بلکہ تقویٰ اور عملِ صالح ہے۔ قرآنِ مجید نے دس صفات میں مردوں کے ساتھ ساتھ مسلمان عورتوں، مومنہ، عبادت گزار، سچی، صبر کرنے والی، خوفِ خدا رکھنے والی اور صدقہ دینے والی خواتین کا برابر ذکر فرمایا ہے۔',
        detailEn:
          'In Allah’s sight, honor and forgiveness are measured by Taqwa and righteous deeds, never gender. Surah Al-Ahzab explicitly pairs believing, truthful, patient, charitable, and modest women alongside men for immense reward.',
        actionUr: 'روزانہ استغفار، صدقہ، صبر اور قرآن کی تلاوت کے ذریعے اپنا روحانی تعلق مضبوط رکھیں۔',
        actionEn: 'Cultivate consistency in istighfar, charity, patience, and daily Quran reflection.',
        refUr: 'سورۃ الأحزاب ۳۳:۳۵ · سورۃ آل عمران ۳:۱۹۵',
        refEn: 'Surah Al-Ahzab 33:35 · Surah Aal-Imran 3:195',
      },
    ],
  },
  {
    id: 'jaiz',
    order: '02',
    icon: 'check',
    titleUr: 'کن چیزوں کی اجازت ہے (مباح اور جائز امور)',
    titleEn: 'What Is Permissible (Mubah & Halal)',
    subtitleUr: 'سونا اور ریشم، جائز زینت، تعلیم و روزگار، جائیداد کی ملکیت اور تفریح',
    subtitleEn: 'Gold & silk, dignified adornment, work & education, property, and healthy recreation',
    topics: [
      {
        id: 'w-gold-silk',
        ruling: 'permissible',
        rulingUr: 'عورت کے لیے حلال',
        rulingEn: 'Permissible for Women',
        titleUr: 'سونے کے زیورات اور خالص ریشم پہننے کی اجازت',
        titleEn: 'Wearing Gold Jewelry & Pure Silk Clothing',
        ar: 'أُحِلَّ الذَّهَبُ وَالْحَرِيرُ لِإِنَاثِ أُمَّتِي وَحُرِّمَ عَلَى ذُكُورِهَا',
        detailUr:
          'نبی اکرم ﷺ نے سونے کے زیورات اور خالص ریشم کا لباس اپنی امت کی خواتین کے لیے حلال قرار دیا ہے (جبکہ مردوں کے لیے منع فرمایا)۔ یہ عورت کی فطری زیب و زینت کے احترام کی دلیل ہے، بشرطیکہ اس میں تکبر اور فضول خرچی نہ ہو اور غیر محرم کے سامنے نمائش نہ کی جائے۔',
        detailEn:
          'The Prophet ﷺ explicitly permitted gold jewelry and pure silk for the women of his Ummah (while forbidding them for men), honoring women’s natural inclination to beauty without arrogance or public ostentation.',
        actionUr: 'جائز زیور اور اچھا لباس شکرِ نعمت کے ساتھ گھر اور محرم تقاریب میں استعمال کریں۔',
        actionEn: 'Enjoy lawful gold and fine fabrics with gratitude to Allah and without extravagance.',
        refUr: 'سنن النسائی ۵۱۴۸ · جامع الترمذی ۱۷۲۰',
        refEn: 'Sunan an-Nasa’i 5148 · Jami’ at-Tirmidhi 1720',
      },
      {
        id: 'w-makeup-adornment',
        ruling: 'permissible',
        rulingUr: 'مباح و مستحسن',
        rulingEn: 'Permissible',
        titleUr: 'مہندی، سرمہ، جائز سنگھار اور شوہر کے لیے زینت',
        titleEn: 'Henna, Cosmetics & Self-Care Within Modest Bounds',
        ar: 'قُلْ مَنْ حَرَّمَ زِينَةَ اللَّهِ الَّتِي أَخْرَجَ لِعِبَادِهِ',
        detailUr:
          'خاتون کے لیے مہندی لگانا، پاک و حلال سنگھار کرنا، بالوں کو سنوارنا اور شوہر و گھر والوں کے درمیان خوش لباس رہنا بالکل جائز بلکہ میاں بیوی کی محبت بڑھانے کا ذریعہ ہے۔ شرط یہ ہے کہ استعمال ہونے والی اشیاء پاک ہوں، وضو میں پانی جلد تک پہنچے (مثلاً نیل پالش نماز کے وضو میں رکاوٹ نہ بنے)، اور نامحرم کے سامنے نمائش نہ ہو۔',
        detailEn:
          'Applying henna, clean cosmetics, hair care, and dressing attractively for one’s husband and female/mahram family is completely permissible and blessed. Ensure products are pure, do not block wudu water when praying, and are kept from non-mahram display.',
        actionUr: 'اپنی صحت، صفائی اور گھر میں خوش سلیقگی کا اہتمام کریں اور حلال و پاک مصنوعات منتخب کریں۔',
        actionEn: 'Maintain personal grooming and choose halal, wudu-friendly cosmetics for home and family.',
        refUr: 'سورۃ الأعراف ۷:۳۲ · سنن ابی داؤد ۴۱۶۶',
        refEn: 'Surah Al-A’raf 7:32 · Sunan Abi Dawud 4166',
      },
      {
        id: 'w-work-business',
        ruling: 'permissible',
        rulingUr: 'حلال و باعثِ عزت',
        rulingEn: 'Permissible & Honored',
        titleUr: 'شرعی حدود میں تعلیم، تجارت، طب اور جائز ملازمت',
        titleEn: 'Halal Business, Teaching, Healthcare & Profession',
        ar: 'وَلِلنِّسَاءِ نَصِيبٌ مِّمَّا اكْتَسَبْنَ',
        detailUr:
          'اسلام عورت کو حلال تجارت، تدریس، طب (میڈیکل)، دستکاری اور دیگر باعزت پیشے اختیار کرنے کی اجازت دیتا ہے۔ ام المؤمنین حضرت خدیجہ رضی اللہ عنہا مکہ کی معزز تاجرہ تھیں، اور حضرت رفیدہ اسلمیہ رضی اللہ عنہا طب و جراحت کی خدمات انجام دیتی تھیں۔ شرط صرف پردے، تحفظ، اور خاندانی ذمہ داریوں میں توازن ہے۔',
        detailEn:
          'Islam permits women to engage in lawful trade, education, medicine, craftsmanship, and honorable professions—following Khadijah (RA) in commerce and Rufaida al-Aslamiya (RA) in healthcare—while upholding modesty, safety, and household balance.',
        actionUr: 'اگر تعلیم یا روزگار اختیار کریں تو باوقار ماحول، حلال آمدنی اور گھریلو توازن کا خیال رکھیں۔',
        actionEn: 'When pursuing study or work, prioritize a dignified environment, halal income, and family harmony.',
        refUr: 'سورۃ النساء ۴:۳۲ · صحیح بخاری ۲۰۹۱',
        refEn: 'Surah An-Nisa 4:32 · Sahih al-Bukhari 2091',
      },
      {
        id: 'w-property',
        ruling: 'permissible',
        rulingUr: 'مکمل قانونی حق',
        rulingEn: 'Full Legal Right',
        titleUr: 'ذاتی جائیداد، خرید و فروخت، صدقہ اور مالی معاہدے',
        titleEn: 'Independent Property Ownership, Buying, Selling & Charity',
        ar: 'فَإِنْ آنَسْتُم مِّنْهُمْ رُشْدًا فَادْفَعُوا إِلَيْهِمْ أَمْوَالَهُمْ',
        detailUr:
          'شادی سے پہلے یا بعد، ہر عاقل و بالغ مسلمان خاتون کو مکمل اختیار ہے کہ وہ زمین، مکان، کاروبار یا نقدی اپنی ملکیت میں رکھے، خرید و فروخت کرے، کرایہ پر دے یا اپنی خوشی سے صدقہ و ہبہ کرے۔ کوئی ولی یا شوہر اس کی اجازت کے بغیر اس کا ذاتی مال نہیں لے سکتا۔',
        detailEn:
          'Before and after marriage, an adult woman retains full legal capacity to own real estate, run investments, enter contracts, and give charity from her personal wealth without needing a guardian’s or husband’s surrender of her ownership.',
        actionUr: 'اپنے مالی دستاویزات، حقِ مہر اور وراثت کے حقوق کو واضح اور شفاف انداز میں محفوظ رکھیں۔',
        actionEn: 'Keep clear documentation of your personal assets, mahr, and lawful financial agreements.',
        refUr: 'سورۃ النساء ۴:۴، ۴:۶ · صحیح بخاری ۹۷۷',
        refEn: 'Surah An-Nisa 4:4, 4:6 · Sahih al-Bukhari 977',
      },
      {
        id: 'w-recreation',
        ruling: 'permissible',
        rulingUr: 'جائز و صحت بخش',
        rulingEn: 'Healthy & Lawful',
        titleUr: 'صحت بخش ورزش، سیر و تفریح اور پاکیزہ محفلیں',
        titleEn: 'Healthy Exercise, Recreation & Joyful Sisterhood',
        ar: 'سَابَقَنِي النَّبِيُّ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ فَسَبَقْتُهُ',
        detailUr:
          'اسلامی زندگی خشکی یا تنہائی کا نام نہیں۔ حضرت عائشہ رضی اللہ عنہا فرماتی ہیں کہ رسول اللہ ﷺ نے ان کے ساتھ دوڑ کا مقابلہ کیا۔ خواتین کے لیے پردے اور باحیا ماحول میں ورزش، چہل قدمی، فطرت کی سیر، جائز ہنر سیکھنا اور نیک سہیلیوں و رشتہ دار خواتین سے ملنا جلنا جائز اور ذہنی صحت کے لیے مفید ہے۔',
        detailEn:
          'Islam encourages balanced joy and well-being. Aishah (RA) narrated happily racing with the Prophet ﷺ. Modest physical exercise, nature walks, creative arts, and uplifting gatherings among sisters are halal and refreshing.',
        actionUr: 'جسمانی تندرستی کے لیے روزانہ چہل قدمی یا مناسب ورزش اور باوقار گھریلو تفریح کو وقت دیں۔',
        actionEn: 'Make regular time for healthy movement, family outings, and uplifting feminine company.',
        refUr: 'سنن ابی داؤد ۲۵۷۸ · مسند احمد ۲۶۲۷۷',
        refEn: 'Sunan Abi Dawud 2578 · Musnad Ahmad 26277',
      },
    ],
  },
  {
    id: 'mamnooat',
    order: '03',
    icon: 'ban',
    titleUr: 'کن چیزوں سے رکنے کا حکم ہے (ممنوعات)',
    titleEn: 'What Is Prohibited (Mamnooat)',
    subtitleUr: 'تبرج و بے پردگی، غیبت و چغلی، نامحرم سے خلوت، غیر شرعی تبدیلی اور ناشکری',
    subtitleEn: 'Public ostentation (tabarruj), backbiting, seclusion with non-mahrams, and ingratitude',
    topics: [
      {
        id: 'w-no-tabarruj',
        ruling: 'prohibited',
        rulingUr: 'ممنوع و حرام',
        rulingEn: 'Prohibited',
        titleUr: 'تبرج (نامحرم کے سامنے حسن و زینت کی نمائش)',
        titleEn: 'Tabarruj: Immodest Display Before Non-Mahrams',
        ar: 'وَلَا تَبَرَّجْنَ تَبَرُّجَ الْجَاهِلِيَّةِ الْأُولَىٰ',
        detailUr:
          'گھر سے باہر یا نامحرم مردوں کے سامنے چست، باریک یا زینت کی نمائش کرنے والا لباس پہن کر نکلنا اور اپنی چال ڈھال یا آواز سے غیر مردوں کی توجہ مبذول کرنا "تبرج" کہلاتا ہے جس سے قرآنِ کریم نے سختی سے منع فرمایا ہے۔ باحیا لباس عورت کے وقار اور تحفظ کی ضمانت ہے۔',
        detailEn:
          'Tabarruj—displaying beauty, tight/sheer attire, or inviting attention before unrelated men outside the home—is prohibited in the Quran. Modesty safeguards a woman’s dignity so she is honored for her character, not treated as an object.',
        actionUr: 'گھر سے باہر نکلتے وقت ڈھیلا، باوقار اور غیر جاذبِ نظر لباس اختیار کریں۔',
        actionEn: 'Choose loose, dignified, non-revealing outerwear when stepping into public spaces.',
        refUr: 'سورۃ الأحزاب ۳۳:۳۳ · سورۃ النور ۲۴:۳۱',
        refEn: 'Surah Al-Ahzab 33:33 · Surah An-Nur 24:31',
      },
      {
        id: 'w-no-gheebat',
        ruling: 'prohibited',
        rulingUr: 'سخت گناہ',
        rulingEn: 'Strictly Forbidden',
        titleUr: 'غیبت، چغلی، تمسخر اور گھریلو راز فاش کرنا',
        titleEn: 'Backbiting, Slander, Mockery & Spreading Rumors',
        ar: 'وَلَا يَغْتَب بَّعْضُكُم بَعْضًا أَيُحِبُّ أَحَدُكُمْ أَن يَأْكُلَ لَحْمَ أَخِيهِ مَيْتًا',
        detailUr:
          'کسی کی عدم موجودگی میں اس کا عیب بیان کرنا (غیبت)، لوگوں میں پھوٹ ڈالنے کے لیے بات ادھر اُدھر لگانا (چغلی)، کسی کا مذاق اڑانا اور بلا تحقیق بات پھیلانا کبیرہ گناہوں میں سے ہے۔ مجلس میں بیٹھ کر زبان کی حفاظت مومنہ خاتون کی سب سے بڑی خوبی ہے۔',
        detailEn:
          'Speaking ill of someone behind their back, carrying tales to stir conflict, mocking others, and repeating unverified gossip are major sins compared in the Quran to eating a dead sibling’s flesh.',
        actionUr: 'گفتگو میں خیر، دعا اور نصیحت کا انداز اپنائیں؛ غیبت شروع ہو تو نرمی سے موضوع بدل دیں۔',
        actionEn: 'Guard social conversations by steering away from gossip and speaking only what is good or truthful.',
        refUr: 'سورۃ الحجرات ۴۹:۱۱-۱۲ · صحیح مسلم ۲۵۸۹',
        refEn: 'Surah Al-Hujurat 49:11-12 · Sahih Muslim 2589',
      },
      {
        id: 'w-no-khalwah',
        ruling: 'prohibited',
        rulingUr: 'ممنوع حکم',
        rulingEn: 'Prohibited',
        titleUr: 'نامحرم مردوں کے ساتھ تنہائی (خلوت) اور بے تکلفی',
        titleEn: 'Seclusion (Khalwah) & Unrestrained Mixing with Non-Mahrams',
        ar: 'لَا يَخْلُوَنَّ رَجُلٌ بِامْرَأَةٍ إِلَّا مَعَ ذِي مَحْرَمٍ',
        detailUr:
          'کسی نامحرم مرد (مثلاً دیور، جیٹھ، بہنوئی، کزن یا اجنبی) کے ساتھ بند کمرے یا تنہائی میں بیٹھنا اور بلا ضرورت بے تکلفی یا نجی چیٹنگ کرنا شریعت میں منع ہے تاکہ فتنہ، بدگمانی اور دلوں کے بگاڑ کا دروازہ بند رہے۔ کام یا ضرورت کی بات سنجیدگی اور حد میں رہ کر کی جائے۔',
        detailEn:
          'Being alone in private seclusion with a non-mahram man—including brothers-in-law or cousins—or engaging in casual flirtatious speech/messaging is forbidden to close avenues of temptation and protect families.',
        actionUr: 'غیر محرم رشتہ داروں اور کام کی جگہ پر باوقار فاصلہ، سادہ لہجہ اور واضح حدود برقرار رکھیں۔',
        actionEn: 'Maintain respectful distance, clear boundaries, and formal communication with non-mahrams.',
        refUr: 'صحیح بخاری ۵۲۳۲، ۵۲۳۳ · سورۃ الأحزاب ۳۳:۳۲',
        refEn: 'Sahih al-Bukhari 5232, 5233 · Surah Al-Ahzab 33:32',
      },
      {
        id: 'w-no-alteration',
        ruling: 'prohibited',
        rulingUr: 'شرعی ممانعت',
        rulingEn: 'Prohibited',
        titleUr: 'جسم پر ٹیٹو، مصنوعی بال جوڑنا اور خلقت میں غیر شرعی تبدیلی',
        titleEn: 'Tattooing, Hair Extensions & Extreme Permanent Alterations',
        ar: 'لَعَنَ اللَّهُ الْوَاشِمَاتِ وَالْمُسْتَوْشِمَاتِ وَالنَّامِصَاتِ وَالْمُتَنَمِّصَاتِ',
        detailUr:
          'صحیح بخاری کی حدیث کے مطابق جسم پر مستقل ٹیٹو (گودنا) بنوانا، انسان یا غیر شرعی بالوں کی وِگ/ایکسٹینشن جوڑ کر دھوکا دینا، ابروؤں کو نوچ کر قدرتی ساخت بگاڑنا اور فیشن کی خاطر دانت رگڑوا کر فاصلہ بنوانا منع ہے۔ البتہ علاج، بیماری یا عیب دور کرنے (مثلاً چہرے کے غیر فطری زائد بال ہٹانے) کی گنجائش فقہاء نے بیان کی ہے۔',
        detailEn:
          'Prophetic traditions forbid permanent tattooing, deceptive human hair extensions, altering natural teeth for vanity, and extreme plucking of eyebrows. Medical treatment or removing abnormal facial hair remains permissible.',
        actionUr: 'قدرتی جمال پر شکر ادا کریں اور حلال و محفوظ آرائش تک محدود رہیں۔',
        actionEn: 'Embrace Allah’s natural creation with gratitude and avoid permanent cosmetic alterations.',
        refUr: 'صحیح بخاری ۵۹۳۱، ۵۹۳۷ · صحیح مسلم ۲۱۲۵',
        refEn: 'Sahih al-Bukhari 5931, 5937 · Sahih Muslim 2125',
      },
      {
        id: 'w-no-ingratitude',
        ruling: 'prohibited',
        rulingUr: 'سخت تنبیہ',
        rulingEn: 'Warning Against Sin',
        titleUr: 'شوہر یا گھر والوں کی نیکیوں کی ناشکری اور مرنے پر ماتم و نوحہ',
        titleEn: 'Ingratitude Toward Spousal Kindness & Excessive Lamentation',
        ar: 'وَقُلْنَ قَوْلًا مَّعْرُوفًا',
        detailUr:
          'حدیثِ نبوی میں متنبہ کیا گیا ہے کہ غصے کے وقت یہ کہنا کہ "میں نے تم سے کبھی کوئی بھلائی نہیں دیکھی" (کفرانِ عشیر) اور سابقہ تمام احسانات کا انکار کر دینا گناہ ہے۔ اسی طرح کسی کے انتقال پر آنسو بہانا فطری رحمت ہے مگر چہرہ پیٹنا، کپڑے پھاڑنا اور بین کر کے رونا (نوحہ) اسلام میں حرام ہے۔',
        detailEn:
          'The Prophet ﷺ cautioned against denying years of a spouse’s kindness during a single moment of anger. Likewise, natural weeping at bereavement is mercy, whereas tearing clothes, slapping cheeks, and wailing in protest against Allah’s decree are prohibited.',
        actionUr: 'ناراضگی میں بھی پچھلی بھلائیوں کو یاد رکھیں اور مصیبت کے وقت اِنَّا لِلّٰہِ پڑھ کر صبر کریں۔',
        actionEn: 'Acknowledge past good even during disagreements, and practice dignified patience during grief.',
        refUr: 'صحیح بخاری ۲۹، ۱۲۹۴ · صحیح مسلم ۹۰۷',
        refEn: 'Sahih al-Bukhari 29, 1294 · Sahih Muslim 907',
      },
    ],
  },
  {
    id: 'shohar',
    order: '04',
    icon: 'heart',
    titleUr: 'شوہر کے لیے عورت کے احکام اور حقوق',
    titleEn: 'Wife’s Conduct & Rights of the Husband',
    subtitleUr: 'جائز باتوں میں اطاعت، عزت و مال کی حفاظت، رازداری، باہمی مودت اور احترام',
    subtitleEn: 'Cooperation in goodness, guarding home & honor, privacy, love, and respect',
    topics: [
      {
        id: 'w-husband-honor',
        ruling: 'duty',
        rulingUr: 'بنیادی حق',
        rulingEn: 'Key Marital Duty',
        titleUr: 'عزت، عفت اور شوہر کے گھر و مال کی حفاظت',
        titleEn: 'Guarding Chastity, Husband’s Honor & Household Trust',
        ar: 'فَالصَّالِحَاتُ قَانِتَاتٌ حَافِظَاتٌ لِّلْغَيْبِ بِمَا حَفِظَ اللَّهُ',
        detailUr:
          'نیک بیوی کی بڑی صفت یہ ہے کہ وہ شوہر کی موجودگی اور عدم موجودگی دونوں میں اپنی عفت، شوہر کے عزت و وقار اور اس کے مال و گھر کی حفاظت کرتی ہے۔ گھر کا نظم و نسق امانت ہے جس میں اسراف یا بلا اجازت نقصان سے بچا جاتا ہے۔',
        detailEn:
          'The Quran praises righteous wives who faithfully guard their chastity, their husband’s dignity, and household wealth and trust whether he is present or away—managing the home responsibly without waste.',
        actionUr: 'گھر کے وسائل کو امانت سمجھ کر خرچ کریں اور شوہر کی غیر حاضری میں گھر و عزت کا تحفظ یقینی بنائیں۔',
        actionEn: 'Manage household resources conscientiously and protect your family’s trust and honor.',
        refUr: 'سورۃ النساء ۴:۳۴ · مسند احمد ۷۴۲۱',
        refEn: 'Surah An-Nisa 4:34 · Musnad Ahmad 7421',
      },
      {
        id: 'w-husband-obedience',
        ruling: 'obligatory',
        rulingUr: 'معروف میں واجب',
        rulingEn: 'Required in Lawful Matters',
        titleUr: 'جائز اور بھلائی کے امور میں شوہر سے تعاون اور اطاعت',
        titleEn: 'Cooperation & Obedience in Halal Matters',
        ar: 'لَا طَاعَةَ فِي مَعْصِيَةِ اللَّهِ إِنَّمَا الطَّاعَةُ فِي الْمَعْرُوفِ',
        detailUr:
          'نکاح کے بعد شوہر گھر کا سربراہ ہے؛ لہٰذا ہر جائز اور بھلائی کے معاملے میں بیوی پر شوہر کی بات ماننا اور مشورے سے چلنا لازم ہے—بشرطیکہ وہ اللہ کی نافرمانی کا حکم نہ دے۔ اگر کوئی شوہر گناہ یا ظلم پر مجبور کرے تو خالق کی نافرمانی میں مخلوق کی اطاعت جائز نہیں۔',
        detailEn:
          'Within lawful boundaries, a wife cooperates harmoniously with her husband’s leadership in the home. However, obedience is strictly within ma‘ruf (goodness)—no human may be obeyed in disobeying Allah or committing injustice.',
        actionUr: 'گھریلو امور میں باہمی مشورے اور خوش دلی سے تعاون کریں، اور ہر اختلاف کو نرمی سے سلجھائیں۔',
        actionEn: 'Respond with warmth and cooperation on lawful household decisions and resolve differences kindly.',
        refUr: 'صحیح بخاری ۷۲۵۷ · جامع الترمذی ۱۱۵۹',
        refEn: 'Sahih al-Bukhari 7257 · Jami’ at-Tirmidhi 1159',
      },
      {
        id: 'w-husband-intimacy',
        ruling: 'duty',
        rulingUr: 'ازدواجی حق',
        rulingEn: 'Mutual Marital Right',
        titleUr: 'ازدواجی تعلق، محبت، سکون اور عفت کا تحفظ',
        titleEn: 'Companionship, Intimacy & Mutual Emotional Comfort',
        ar: 'هُنَّ لِبَاسٌ لَّكُمْ وَأَنتُمْ لِبَاسٌ لَّهُنَّ',
        detailUr:
          'قرآن نے میاں بیوی کو ایک دوسرے کا "لباس" قرار دیا ہے یعنی ستر، قربت، تحفظ اور سکون۔ جس طرح شوہر پر بیوی کی تسکین اور حقوق واجب ہیں، اسی طرح بیوی پر بھی جائز ضرورت کے وقت عذر کے بغیر انکار نہ کرنا اور گھر میں محبت و کشش برقرار رکھنا اہم ذمہ داری ہے—حتیٰ کہ نفلی روزے کے لیے بھی شوہر کی موجودگی میں اس سے مشورہ لازم ہے۔',
        detailEn:
          'The Quran describes spouses as "garments" for one another—sources of warmth, closeness, and moral protection. Both share the duty of emotional and physical fulfillment; a wife should nurture affection and avoid refusing intimacy without valid health/religious reason.',
        actionUr: 'روزمرہ کی تھکن کے باوجود مسکراہٹ، شکرگزاری اور محبت کے اظہار کے لیے وقت نکالیں۔',
        actionEn: 'Nurture affection, appreciation, and warmth in marriage amidst daily routines.',
        refUr: 'سورۃ البقرۃ ۲:۱۸۷ · صحیح بخاری ۵۱۹۵',
        refEn: 'Surah Al-Baqarah 2:187 · Sahih al-Bukhari 5195',
      },
      {
        id: 'w-husband-privacy',
        ruling: 'obligatory',
        rulingUr: 'امانت و لازم ادب',
        rulingEn: 'Strict Confidentiality',
        titleUr: 'میاں بیوی کے نجی معاملات اور گھر کے رازوں کی پردہ پوشی',
        titleEn: 'Safeguarding Marital Privacy & Household Secrets',
        ar: 'إِنَّ مِنْ أَشَرِّ النَّاسِ عِنْدَ اللَّهِ مَنْزِلَةً يَوْمَ الْقِيَامَةِ الرَّجُلَ يُفْضِي إِلَى امْرَأَتِهِ وَتُفْضِي إِلَيْهِ ثُمَّ يَنْشُرُ سِرَّهَا',
        detailUr:
          'گھر کی چار دیواری کی باتیں، شوہر کی کمزوریاں یا ازدواجی راز سہیلیوں، رشتہ داروں یا سوشل میڈیا پر بیان کرنا سخت ناپسندیدہ اور خیانت ہے۔ نجی جھگڑوں کو پہلے گھر میں باوقار گفتگو سے حل کرنا چاہیے، اور واقعی ضرورت ہو تو صرف مخلص اور رازدار حکم (ثالث) سے مدد لی جائے۔',
        detailEn:
          'Sharing intimate marital details, exposing a spouse’s personal flaws to friends, in-laws, or social media is a serious breach of trust in Islam. Resolve differences privately first, or seek confidential, wise counsel only when needed.',
        actionUr: 'میاں بیوی کی ذاتی باتیں اور معمولی نوک جھونک گھر سے باہر نہ جانے دیں۔',
        actionEn: 'Keep private marital matters strictly between spouses and offline.',
        refUr: 'صحیح مسلم ۱۴۳۷ · سورۃ النساء ۴:۳۵',
        refEn: 'Sahih Muslim 1437 · Surah An-Nisa 4:35',
      },
      {
        id: 'w-husband-visitors',
        ruling: 'duty',
        rulingUr: 'گھریلو نظم',
        rulingEn: 'Household Etiquette',
        titleUr: 'باہر جانے اور گھر میں مہمان بلانے میں باہمی ہم آہنگی',
        titleEn: 'Coordinating Outings & Guests with Mutual Respect',
        ar: 'وَعَاشِرُوهُنَّ بِالْمَعْرُوفِ',
        detailUr:
          'گھر میں کسی ایسے شخص کو نہ آنے دینا جسے شوہر ناپسند کرتا ہو اور گھر سے باہر جاتے وقت شوہر کو آگاہ و مطمئن رکھنا گھر کے امن اور اعتماد کو مضبوط کرتا ہے۔ دوسری طرف شوہر پر بھی واجب ہے کہ وہ بیوی کو اپنے والدین سے ملنے، دینی اجتماعات یا جائز ضروریات کے لیے بلا وجہ نہ روکے۔',
        detailEn:
          'Respecting your husband’s trust regarding visitors into the home and keeping open communication when going out protects family peace. Equally, husbands must not unfairly restrict wives from visiting parents or valid needs.',
        actionUr: 'باہر جانے اور مہمان نوازی کے معمولات شوہر کے ساتھ باہمی اعتماد اور مشاورت سے طے کریں۔',
        actionEn: 'Communicate openly about outings and home visitors to sustain mutual trust.',
        refUr: 'صحیح مسلم ۱۲۱۸ · سنن الترمذی ۱۱۶۳',
        refEn: 'Sahih Muslim 1218 · Jami’ at-Tirmidhi 1163',
      },
    ],
  },
  {
    id: 'family',
    order: '05',
    icon: 'users',
    titleUr: 'ماں باپ، اولاد اور رشتہ داروں کے ساتھ سلوک',
    titleEn: 'Duties Toward Parents, Children & Kinship',
    subtitleUr: 'شادی سے پہلے اور بعد والدین کی خدمت، ماں کا مقام، بچوں کی تربیت اور سسرال',
    subtitleEn: 'Serving parents even after marriage, motherhood, raising children, and in-laws',
    topics: [
      {
        id: 'w-parents-command',
        ruling: 'obligatory',
        rulingUr: 'قرآنی فرض',
        rulingEn: 'Quranic Command',
        titleUr: 'عورت پر ماں باپ کا حکم: شادی سے پہلے اور بعد حسنِ سلوک',
        titleEn: 'Duties Toward Mother & Father — Before and After Marriage',
        ar: 'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا',
        detailUr:
          'اسلام میں بیٹی پر بھی ماں باپ کا ادب، محبت، دعا، عیادت اور حسبِ استطاعت خدمت فرض ہے۔ شادی ہو جانے سے بیٹی کا اپنے ماں باپ سے رشتہ ختم نہیں ہوتا؛ وہ حسبِ موقع ان سے ملاقات کرے، فون پر خیر خیریت پوچھے، ان کے لیے دعا کرے اور اگر والدین ضعیف یا محتاج ہوں اور اس کے پاس ذاتی مال یا موقع ہو تو ان کی خدمت اور مدد جاری رکھے۔ ہاں اگر شوہر اور والدین کے حقوق میں بیک وقت توازن کی ضرورت ہو تو نرمی اور حکمت سے دونوں کے حقوق ادا کرے۔',
        detailEn:
          'Allah commands kindness, respect, gratitude, and care toward parents from daughters just as from sons. Marriage never severs a woman’s duty to her mother and father: she continues honoring them, visiting them, checking on them, praying for them, and helping them from her means if needed, balancing marital and filial duties with wisdom.',
        actionUr: 'ماں باپ سے روزانہ یا ہفتہ وار رابطہ رکھیں، ان کی دلجوئی کریں اور ان کے لیے "رَبِّ ارْحَمْهُمَا" کی دعا پڑھیں۔',
        actionEn: 'Check on your parents regularly with warmth, respect, visits, and heartfelt dua.',
        refUr: 'سورۃ الإسراء ۱۷:۲۳-۲۴ · صحیح بخاری ۵۹۷۱',
        refEn: 'Surah Al-Isra 17:23-24 · Sahih al-Bukhari 5971',
      },
      {
        id: 'w-motherhood',
        ruling: 'duty',
        rulingUr: 'عظیم ترین شرف',
        rulingEn: 'Supreme Honor',
        titleUr: 'ماں کا بلند مرتبہ اور اولاد کی ایمانی تربیت',
        titleEn: 'The Exalted Rank of Motherhood & Nurturing Faith',
        ar: 'الْجَنَّةُ تَحْتَ أَقْدَامِ الْأُمَّهَاتِ',
        detailUr:
          'اسلام نے ماں کو دنیا کی عظیم ترین درسگاہ اور جنت کی کنجی قرار دیا ہے۔ ماں کا دودھ پلانا، راتوں کو جاگنا، بچوں کو کلمہ، نماز، سچائی اور حیا سکھانا کوئی معمولی کام نہیں بلکہ عظیم عبادت اور صدقہ جاریہ ہے۔ نیک اور بااخلاق اولاد کی تربیت ماں کے نامہ اعمال میں ہمیشہ نیکی لکھواتی رہتی ہے۔',
        detailEn:
          'Islam elevates mothers to extraordinary honor, noting Paradise lies beneath their feet. Every sleepless night, nurturing act, and lesson in Iman, prayer, honesty, and character taught by a mother is recorded as ongoing charity (Sadaqah Jariyah).',
        actionUr: 'بچوں کے ساتھ صبر، شفقت، روزانہ مختصر کہانی یا دعا اور حوصلہ افزائی کو اپنا معمول بنائیں۔',
        actionEn: 'Teach children faith through patience, affection, bedtime duas, and loving example.',
        refUr: 'سنن النسائی ۳۱۰۴ · صحیح مسلم ۱۶۳۱',
        refEn: 'Sunan an-Nasa’i 3104 · Sahih Muslim 1631',
      },
      {
        id: 'w-kinship-inlaws',
        ruling: 'duty',
        rulingUr: 'اخلاقی حسنِ سلوک',
        rulingEn: 'Noble Conduct',
        titleUr: 'سسرال اور شوہر کے والدین کے ساتھ عزت و حکمت کا معاملہ',
        titleEn: 'Kindness Toward In-Laws & Wisdom in Extended Family',
        ar: 'هَلْ جَزَاءُ الْإِحْسَانِ إِلَّا الْإِحْسَانُ',
        detailUr:
          'اگرچہ فقہی طور پر بہو پر ساس سسر کی نوکری واجب نہیں، مگر اسلامی اخلاق، رحم اور شوہر کی دلجوئی کی خاطر بزرگوں کا احترام کرنا اور احسان کا معاملہ کرنا عظیم نیکی اور گھر میں برکت کا سبب ہے۔ اسی طرح خاندان والوں کو بھی بہو کی عزت، آرام اور ذاتی حدود کا پورا احترام کرنا چاہیے۔',
        detailEn:
          'While Islamic law does not obligate a wife to act as unpaid servant to extended in-laws, treating one’s husband’s parents with dignity, mercy, and graciousness brings immense barakah—while families must likewise respect her rest and privacy.',
        actionUr: 'سسرال کے بزرگوں سے نرمی و احترام سے پیش آئیں اور اختلافات کو غیبت کے بجائے صبر و حکمت سے سنبھالیں۔',
        actionEn: 'Respond to elders with grace and patience while keeping respectful, healthy boundaries.',
        refUr: 'سورۃ الرحمٰن ۵۵:۶۰ · جامع الترمذی ۱۹۲۴',
        refEn: 'Surah Ar-Rahman 55:60 · Jami’ at-Tirmidhi 1924',
      },
      {
        id: 'w-silat-rahm',
        ruling: 'obligatory',
        rulingUr: 'واجبِ صلہ رحمی',
        rulingEn: 'Binding Family Ties',
        titleUr: 'بہن بھائیوں اور رشتہ داروں سے صلہ رحمی (تعلق جوڑنا)',
        titleEn: 'Maintaining Silat al-Rahm (Kinship Bonds)',
        ar: 'مَنْ أَحَبَّ أَنْ يُبْسَطَ لَهُ فِي رِزْقِهِ وَيُنْسَأَ لَهُ فِي أَثَرِهِ فَلْيَصِلْ رَحِمَهُ',
        detailUr:
          'اپنے بہن بھائیوں، خالہ، پھوپھی، چچا اور دیگر رشتہ داروں سے خوشی غمی میں شریک ہونا اور رشتہ جوڑے رکھنا فرض ہے۔ اگر کسی رشتہ دار کی طرف سے سرد مہری ہو تب بھی جوڑنے والی خاتون اللہ کے ہاں بڑی فضیلت پاتی ہے، اور اس سے عمر و رزق میں برکت ہوتی ہے۔',
        detailEn:
          'Keeping warm ties with sisters, brothers, aunts, and kin is a core duty that expands blessings in life and provision. Reconnecting even with relatives who turn away earns special honor from Allah.',
        actionUr: 'ناراض رشتہ داروں کے لیے دل صاف کریں اور خوشی یا بیماری میں خیر خیریت معلوم کرتی رہیں۔',
        actionEn: 'Reach out to siblings and relatives on Eid, illness, and milestones to keep kinship alive.',
        refUr: 'صحیح بخاری ۵۹۸۶، ۵۹۹۱ · صحیح مسلم ۲۵۵۶',
        refEn: 'Sahih al-Bukhari 5986, 5991 · Sahih Muslim 2556',
      },
    ],
  },
  {
    id: 'parda',
    order: '06',
    icon: 'shirt',
    titleUr: 'پردہ، لباس، طہارت اور معاشرتی آداب',
    titleEn: 'Hijab, Modesty, Purity & Social Etiquette',
    subtitleUr: 'حجاب و محرم حدود، پاکیزگی کے مسائل، باحیا گفتگو اور سفر کے آداب',
    subtitleEn: 'Hijab & mahram limits, purity rules, modest speech, and travel safety',
    topics: [
      {
        id: 'w-hijab',
        ruling: 'obligatory',
        rulingUr: 'قرآنی حکم',
        rulingEn: 'Quranic Obligation',
        titleUr: 'حجاب (چادر/دوپٹہ) اور ستر کے شرعی حدود',
        titleEn: 'Hijab & Modesty Standards Before Non-Mahrams',
        ar: 'وَلْيَضْرِبْنَ بِخُمُرِهِنَّ عَلَىٰ جُيُوبِهِنَّ وَلَا يُبْدِينَ زِينَتَهُنَّ إِلَّا مَا ظَهَرَ مِنْهَا',
        detailUr:
          'بالغ عورت کے لیے نامحرم مردوں کے سامنے اپنے سر، بال، گردن، سینہ اور پورے جسم کو باوقار اور ڈھیلے لباس و اوڑھنی (جلباب/عبایا/چادر) سے ڈھانپنا فرض ہے۔ اپنے شوہر اور محرم رشتہ داروں (والد، بھائی، بیٹا، چچا، ماموں، سسر وغیرہ) کے سامنے مناسب حیا کے ساتھ سر کھلا رکھنے کی گنجائش ہے۔',
        detailEn:
          'In the presence of unrelated (non-mahram) men, a Muslim woman covers her hair, neck, and body with loose, opaque, dignified clothing and headscarf. At home before her husband, father, sons, brothers, and mahrams, she dresses comfortably yet modestly.',
        actionUr: 'ایسا حجاب و لباس منتخب کریں جو باوقار، آرام دہ اور شرعی حدود کا مکمل پابند ہو۔',
        actionEn: 'Wear loose, opaque, comfortable modest attire whenever in public or before non-mahrams.',
        refUr: 'سورۃ النور ۲۴:۳۱ · سورۃ الأحزاب ۳۳:۵۹',
        refEn: 'Surah An-Nur 24:31 · Surah Al-Ahzab 33:59',
      },
      {
        id: 'w-taharat',
        ruling: 'obligatory',
        rulingUr: 'مسائلِ طہارت',
        rulingEn: 'Purity Guidance',
        titleUr: 'حیض و نفاس میں پاکیزگی، غسل اور ذکر و دعا کی اجازت',
        titleEn: 'Menstrual & Postnatal Purity: Exemptions & Spiritual Connection',
        ar: 'إِنَّ اللَّهَ يُحِبُّ التَّوَّابِينَ وَيُحِبُّ الْمُتَطَهِّرِينَ',
        detailUr:
          'حیض (ماہواری) اور نفاس (بچے کی پیدائش کے بعد کے ایام) ناپاکی کا عیب نہیں بلکہ اللہ کا فطری نظام ہے۔ ان دنوں میں نماز، روزہ اور مصحف کو براہِ راست چھونا موقوف رہتا ہے، مگر تسبیح، درود، استغفار، دعائیں مانگنا، دینی بیانات سننا اور بغیر چھوئے تلاوت/معلمہ کے طور پر سکھانا (بعض فقہی آراء کے مطابق) روحانی تعلق قائم رکھتا ہے۔ ختم ہونے پر مکمل غسل فرض ہے۔',
        detailEn:
          'Menstruation and postpartum bleeding are natural, honorable states designed by Allah—not impurities of character. Prayer, fasting, and touching the physical Mushaf pause until full Ghusl afterward, while dhikr, dua, salawat, charity, and listening to Quran remain completely open.',
        actionUr: 'ان خاص ایام میں بھی صبح و شام کے اذکار، استغفار اور درودِ پاک کا معمول نہ چھوڑیں۔',
        actionEn: 'Maintain morning/evening adhkar, istighfar, and charity even when exempt from prayer.',
        refUr: 'سورۃ البقرۃ ۲:۲۲۲ · صحیح بخاری ۳۰۵، ۳۳۲',
        refEn: 'Surah Al-Baqarah 2:222 · Sahih al-Bukhari 305, 332',
      },
      {
        id: 'w-fragrance-speech',
        ruling: 'duty',
        rulingUr: 'حیا و وقار',
        rulingEn: 'Modest Etiquette',
        titleUr: 'باہر تیز خوشبو سے پرہیز اور باوقار، نرم مگر سنجیدہ گفتگو',
        titleEn: 'Modest Fragrance Outdoors & Dignified Speech',
        ar: 'فَلَا تَخْضَعْنَ بِالْقَوْلِ فَيَطْمَعَ الَّذِي فِي قَلْبِهِ مَرَضٌ وَقُلْنَ قَوْلًا مَّعْرُوفًا',
        detailUr:
          'گھر میں شوہر کے لیے عمدہ خوشبو لگانا سنت و مستحب ہے، البتہ باہر مردوں کی گزرگاہ میں تیز پرفیوم لگا کر گزرنے سے منع کیا گیا ہے۔ اسی طرح نامحرم سے ضرورت کے وقت گفتگو میں نرم، باوقار مگر پختہ اور صاف لہجہ رکھنا چاہیے تاکہ کسی کے دل میں غلط خیال پیدا نہ ہو۔',
        detailEn:
          'Enjoy pleasant perfumes freely at home and for your spouse, while avoiding strong noticeable scents when walking past unrelated men. When speaking with non-mahrams for work or daily errands, speak politely, clearly, and firmly without seductive softness.',
        actionUr: 'گھر میں صفائی و خوشبو اپنائیں اور باہر بااعتماد، صاف اور باوقار اندازِ گفتگو رکھیں۔',
        actionEn: 'Keep fragrances for private/family spaces and speak clearly and respectfully in public errands.',
        refUr: 'سورۃ الأحزاب ۳۳:۳۲ · سنن النسائی ۵۱۲۶',
        refEn: 'Surah Al-Ahzab 33:32 · Sunan an-Nasa’i 5126',
      },
      {
        id: 'w-travel-safety',
        ruling: 'duty',
        rulingUr: 'تحفظ کا اصول',
        rulingEn: 'Safety Etiquette',
        titleUr: 'سفر میں تحفظ، محرم یا محفوظ قافلے کا اہتمام',
        titleEn: 'Travel Dignity, Security & Mahram Guidance',
        ar: 'لَا تُسَافِرِ الْمَرْأَةُ إِلَّا مَعَ ذِي مَحْرَمٍ',
        detailUr:
          'عورت کے عزت و تحفظ کے پیشِ نظر طویل سفر میں محرم مرد (شوہر، باپ، بھائی، بیٹا وغیرہ) کا ساتھ رکھنا سنتِ نبوی ہے۔ فقہاء نے عذر یا حاجت کے موقع پر محفوظ، معتبر خواتین کے گروپ یا انتہائی محفوظ ذرائعِ سفر پر بھی تفصیلی رہنمائی دی ہے تاکہ خاتون ہر حال میں محفوظ رہے۔',
        detailEn:
          'To protect women from vulnerability on long journeys, the Sunnah advises traveling with a mahram companion whenever possible, while jurists also address necessary travel within trustworthy female/safe company when genuine need arises.',
        actionUr: 'طویل سفر کی منصوبہ بندی محفوظ رفاقت، وقتِ مناسب اور گھر والوں کے رابطے کے ساتھ کریں۔',
        actionEn: 'Plan longer journeys with trusted accompaniment, daytime logistics, and clear family check-ins.',
        refUr: 'صحیح بخاری ۱۸۶۲ · صحیح مسلم ۱۳۳۹',
        refEn: 'Sahih al-Bukhari 1862 · Sahih Muslim 1339',
      },
    ],
  },
  {
    id: 'haqooq',
    order: '07',
    icon: 'scale',
    titleUr: 'مالی حقوق، وراثت، نکاح اور معاشرتی مقام',
    titleEn: 'Financial Rights, Inheritance, Marriage & Dignity',
    subtitleUr: 'حقِ مہر کی ملکیت، نفقہ، وراثت میں حصہ، نکاح میں رضامندی اور خلع کا حق',
    subtitleEn: 'Mahr ownership, maintenance rights, inheritance, consent in marriage, and Khul’a',
    topics: [
      {
        id: 'w-mahr',
        ruling: 'obligatory',
        rulingUr: 'عورت کا خالص حق',
        rulingEn: 'Wife’s Exclusive Right',
        titleUr: 'حقِ مہر کی مکمل ملکیت اور تحفظ',
        titleEn: 'Exclusive Ownership of Mahr (Bridal Gift)',
        ar: 'وَآتُوا النِّسَاءَ صَدُقَاتِهِنَّ نِحْلَةً',
        detailUr:
          'نکاح کے وقت شوہر کی طرف سے ملنے والا حقِ مہر صرف اور صرف دلہن (عورت) کی ذاتی ملکیت ہے۔ نہ والد، نہ بھائی اور نہ شوہر خود اس کی دلی رضامندی کے بغیر اس میں سے کچھ لے سکتا ہے۔ اگر بیوی خود اپنی خوشی سے کچھ معاف کرے یا تحفہ دے تو وہ اس کی اپنی مرضی ہے۔',
        detailEn:
          'Mahr is a mandatory marriage gift owned exclusively by the bride. Neither her father, brothers, nor her husband may claim or pressure her to return any part of it—unless she freely chooses to gift part of it later with full goodwill.',
        actionUr: 'نکاح میں مہر کو واضح اور مناسب مقرر کریں اور اسے اپنا محفوظ شرعی حق سمجھیں۔',
        actionEn: 'Agree on a clear, respectful Mahr at marriage and hold it as your rightful personal asset.',
        refUr: 'سورۃ النساء ۴:۴ · سنن ابن ماجہ ۱۸۸۷',
        refEn: 'Surah An-Nisa 4:4 · Sunan Ibn Majah 1887',
      },
      {
        id: 'w-nafaqah',
        ruling: 'obligatory',
        rulingUr: 'بیوی کا شرعی حق',
        rulingEn: 'Guaranteed Right',
        titleUr: 'شادی کے بعد نان و نفقہ اور باوقار رہائش کا حق',
        titleEn: 'Right to Full Financial Maintenance Even If Wealthy',
        ar: 'وَعَلَى الْمَوْلُودِ لَهُ رِزْقُهُنَّ وَكِسْوَتُهُنَّ بِالْمَعْرُوفِ',
        detailUr:
          'شادی کے بعد کھانا، لباس، رہائش اور علاج معالجہ شوہر کے ذمے ہے—خواہ بیوی ذاتی طور پر مالدار یا ملازمت پیشہ کیوں نہ ہو۔ عورت اپنے شوہر یا گھر پر خوش دلی سے مدد کرے تو وہ اس کا احسان اور صدقہ ہے، زبردستی اس پر گھر چلانے کا بوجھ نہیں ڈالا جا سکتا۔',
        detailEn:
          'Provision for food, clothing, safe housing, and healthcare is the husband’s legal obligation—even if the wife possesses independent wealth or earnings. Any financial contribution she makes to her home is voluntary generosity and charity.',
        actionUr: 'گھریلو بجٹ میں باہمی خیر خواہی، قناعت اور شکرگزاری کے ساتھ تعاون کا ماحول رکھیں۔',
        actionEn: 'Appreciate your lawful right to maintenance while fostering mutual gratitude and generosity.',
        refUr: 'سورۃ البقرۃ ۲:۲۳۳ · صحیح مسلم ۱۲۱۸',
        refEn: 'Surah Al-Baqarah 2:233 · Sahih Muslim 1218',
      },
      {
        id: 'w-wirasat',
        ruling: 'obligatory',
        rulingUr: 'قرآنی حصہ',
        rulingEn: 'Quranic Share',
        titleUr: 'والدین، شوہر اور اولاد کے ترکے میں وراثت کا حصہ',
        titleEn: 'Guaranteed Inheritance Shares as Daughter, Wife & Mother',
        ar: 'لِّلرِّجَالِ نَصِيبٌ مِّمَّا تَرَكَ الْوَالِدَانِ وَالْأَقْرَبُونَ وَلِلنِّسَاءِ نَصِيبٌ مِّمَّا تَرَكَ الْوَالِدَانِ وَالْأَقْرَبُونَ',
        detailUr:
          'اسلام نے چودہ سو سال پہلے عورت کو بطورِ بیٹی، بیوی، ماں اور بہن وراثت میں لازمی حصہ عطا فرمایا۔ بہنوں یا بیٹیوں کا حصہ دبانا، رسم و رواج کے نام پر معاف کرانا یا "حقِ جہیز" کہہ کر وراثت سے محروم کرنا کبیرہ گناہ اور سخت ظلم ہے۔',
        detailEn:
          'Over fourteen centuries ago, Islam guaranteed women direct inheritance shares as daughters, wives, mothers, and sisters. Denying women their share under cultural customs or pressuring them to "forgive" their portion is a grave injustice.',
        actionUr: 'خاندان میں اسلامی وراثت کے حصے ایمانداری سے تسلیم کریں اور بہنوں بیٹیوں کا حق محفوظ رکھیں۔',
        actionEn: 'Advocate for fair, transparent Islamic estate distribution honoring daughters, wives, and mothers.',
        refUr: 'سورۃ النساء ۴:۷، ۴:۱۱-۱۲ · صحیح بخاری ۶۷۳۲',
        refEn: 'Surah An-Nisa 4:7, 4:11-12 · Sahih al-Bukhari 6732',
      },
      {
        id: 'w-consent-khula',
        ruling: 'obligatory',
        rulingUr: 'آزادی و وقار کا حق',
        rulingEn: 'Consent & Exit Right',
        titleUr: 'نکاح میں دلی رضامندی اور ظلم پر خلع کا اختیار',
        titleEn: 'Free Consent to Marriage & Dignified Separation (Khul’a)',
        ar: 'لَا تُنْكَحُ الْأَيِّمُ حَتَّىٰ تُسْتَأْمَرَ وَلَا تُنْكَحُ الْبِكْرُ حَتَّىٰ تُسْتَأْذَنَ',
        detailUr:
          'اسلام میں کسی بالغ لڑکی یا خاتون کا نکاح اس کی مرضی اور اجازت کے بغیر زبردستی نہیں ہو سکتا؛ رسول اللہ ﷺ نے والد کے کیے ہوئے ناپسندیدہ جبری نکاح کو فسخ فرما دیا۔ اسی طرح اگر شادی میں شدید ظلم یا نباہ ناممکن ہو جائے تو عورت کو شریعت کے مطابق باعزت خلع یا شرعی فسخِ نکاح کا حق حاصل ہے۔',
        detailEn:
          'An adult woman cannot be forced into marriage without her consent; the Prophet ﷺ annulled marriages arranged against a woman’s will. Likewise, if severe harm or irreconcilable breakdown makes life unbearable, Islam grants her the dignified exit of Khul’a.',
        actionUr: 'نکاح کا فیصلہ دعا، استخارہ، خاندانی مشاورت اور دلی رضامندی سے کریں۔',
        actionEn: 'Make marriage decisions through Istikharah, family wisdom, and genuine personal consent.',
        refUr: 'صحیح بخاری ۵۱۳۶، ۵۱۳۸، ۵۲۷۳ · سورۃ البقرۃ ۲:۲۲۹',
        refEn: 'Sahih al-Bukhari 5136, 5138, 5273 · Surah Al-Baqarah 2:229',
      },
    ],
  },
];
