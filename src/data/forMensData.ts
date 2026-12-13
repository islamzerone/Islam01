export type MensRulingKind = 'obligatory' | 'permissible' | 'prohibited' | 'duty';

export interface ForMensTopic {
  id: string;
  ruling: MensRulingKind;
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

export interface ForMensCategory {
  id: string;
  order: string;
  icon: 'mosque' | 'check' | 'ban' | 'heart' | 'users' | 'shirt' | 'scale';
  titleUr: string;
  titleEn: string;
  subtitleUr: string;
  subtitleEn: string;
  topics: ForMensTopic[];
}

export const FOR_MENS_CATEGORIES: ForMensCategory[] = [
  {
    id: 'faraiz',
    order: '01',
    icon: 'mosque',
    titleUr: 'مرد کے بنیادی فرائض اور ذمہ داریاں',
    titleEn: 'Core Obligations & Responsibilities',
    subtitleUr: 'باجماعت نماز، جمعہ، قوّامیت، کسبِ حلال اور دین کی حفاظت',
    subtitleEn: 'Congregational prayer, Jumu’ah, Qiwamah, halal earning, and leadership',
    topics: [
      {
        id: 'faraiz-salah',
        ruling: 'obligatory',
        rulingUr: 'فرض و تاکیدی حکم',
        rulingEn: 'Obligatory',
        titleUr: 'مسجد میں باجماعت پانچ وقت کی نماز',
        titleEn: 'Five Daily Prayers in Congregation at the Masjid',
        ar: 'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ وَارْكَعُوا مَعَ الرَّاكِعِينَ',
        detailUr:
          'بالغ اور عاقل مسلمان مرد کے لیے اذان سن کر مسجد میں باجماعت نماز ادا کرنا نہایت تاکیدی حکم اور ایمان کی علامت ہے۔ بغیر کسی شرعی عذر (بیماری، شدید بارش یا سفر) کے جماعت ترک کرنا سخت ناپسندیدہ ہے۔ مسجد کی حاضری مرد کو تقویٰ، نظم و ضبط اور بھائی چارے سے جوڑتی ہے۔',
        detailEn:
          'Attending the five daily prayers in congregation at the masjid is a foundational obligation and hallmark of faith for every able-bodied Muslim man. Missing congregation without a valid excuse such as illness or travel is strongly discouraged in the Sunnah.',
        actionUr: 'کم از کم فجر اور عشاء سمیت پنجگانہ نمازوں کی مسجد میں ادائیگی کا پکا نظام بنائیں۔',
        actionEn: 'Build a steady habit of praying all five daily prayers with congregation, especially Fajr and Isha.',
        refUr: 'سورۃ البقرۃ ۲:۴۳ · صحیح بخاری ۶۴۴',
        refEn: 'Surah Al-Baqarah 2:43 · Sahih al-Bukhari 644',
      },
      {
        id: 'faraiz-jumuah',
        ruling: 'obligatory',
        rulingUr: 'فرضِ عین',
        rulingEn: 'Individual Obligation',
        titleUr: 'جمعہ کی نماز اور خطبے کی پابندی',
        titleEn: 'Friday (Jumu’ah) Prayer & Khutbah',
        ar: 'يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِن يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ اللَّهِ وَذَرُوا الْبَيْعَ',
        detailUr:
          'ہر آزاد، مقیم، بالغ اور تندرست مرد پر جمعہ کی نماز فرض ہے۔ جمعہ کی پہلی اذان ہوتے ہی کاروبار اور دنیاوی مصروفیات چھوڑ کر مسجد کی طرف جانا ضروری ہے۔ جمعہ کے دن غسل کرنا، صاف لباس پہننا، خوشبو لگانا اور خطبہ خاموشی سے سننا مرد کے اہم دینی آداب میں شامل ہے۔',
        detailEn:
          'Jumu’ah prayer is individually obligatory on every free, adult, resident, able Muslim man. Once the call is given, trade must be paused to attend. Ghusl, clean clothes, fragrance, and silent attention to the khutbah are emphasized Sunnah practices.',
        actionUr: 'جمعہ کے لیے غسل، مسواک، صاف کپڑے اور خطبہ شروع ہونے سے پہلے حاضری کا اہتمام کریں۔',
        actionEn: 'Perform ghusl, wear clean attire, apply perfume, and arrive early before the khutbah begins.',
        refUr: 'سورۃ الجمعہ ۶۲:۹ · صحیح مسلم ۸۵۷',
        refEn: 'Surah Al-Jumu’ah 62:9 · Sahih Muslim 857',
      },
      {
        id: 'faraiz-qiwamah',
        ruling: 'duty',
        rulingUr: 'بنیادی ذمہ داری',
        rulingEn: 'Core Duty',
        titleUr: 'قوّامیت: گھر کا ذمہ دار، نگہبان اور محافظ',
        titleEn: 'Qiwamah: Stewardship, Protection & Accountability',
        ar: 'الرِّجَالُ قَوَّامُونَ عَلَى النِّسَاءِ بِمَا فَضَّلَ اللَّهُ بَعْضَهُمْ عَلَىٰ بَعْضٍ وَبِمَا أَنفَقُوا مِنْ أَمْوَالِهِمْ',
        detailUr:
          'اسلام میں مرد کو گھر کا "قوّام" بنایا گیا ہے، جس کا مطلب حاکمیت یا سختی نہیں بلکہ ذمہ داری، حفاظت، مالی کفالت اور عدل ہے۔ رسول اللہ ﷺ نے فرمایا کہ تم میں سے ہر شخص نگہبان ہے اور مرد اپنے گھر والوں کا نگہبان ہے جس سے اس کی رعیت کے بارے میں سوال ہوگا۔',
        detailEn:
          'Qiwamah assigns men the duty of guardianship, financial provision, emotional security, and fair leadership—never tyranny or arrogance. The Prophet ﷺ taught that a man is a shepherd over his household and will be questioned by Allah regarding his care.',
        actionUr: 'گھر کے فیصلوں میں مشاورت، عدل اور اہلِ خانہ کے تحفظ و سکون کو ترجیح دیں۔',
        actionEn: 'Lead your home through consultation, fairness, emotional safety, and steady responsibility.',
        refUr: 'سورۃ النساء ۴:۳۴ · صحیح بخاری ۸۹۳',
        refEn: 'Surah An-Nisa 4:34 · Sahih al-Bukhari 893',
      },
      {
        id: 'faraiz-nafaqah',
        ruling: 'obligatory',
        rulingUr: 'واجبِ شرعی',
        rulingEn: 'Mandatory Duty',
        titleUr: 'کسبِ حلال اور اہل و عیال کا نفقہ',
        titleEn: 'Halal Livelihood & Providing for the Family',
        ar: 'دِينَارٌ أَنْفَقْتَهُ فِي سَبِيلِ اللَّهِ وَدِينَارٌ أَنْفَقْتَهُ عَلَىٰ أَهْلِكَ أَعْظَمُهَا أَجْرًا الَّذِي أَنْفَقْتَهُ عَلَىٰ أَهْلِكَ',
        detailUr:
          'حلال رزق کمانا اور بیوی، بچوں اور محتاج والدین کی ضروریات پوری کرنا مرد پر لازم ہے۔ جو مرد محنت سے حلال کماتا ہے اور خوش دلی سے اپنے گھر والوں پر خرچ کرتا ہے، حدیثِ مبارکہ کے مطابق وہ اللہ کی راہ میں خرچ کرنے سے بھی زیادہ اجر پاتا ہے۔',
        detailEn:
          'Earning lawful income and meeting the needs of one’s wife, children, and needy parents is a direct obligation on men. The Prophet ﷺ stated that the most rewarding dinar a man spends is what he spends with sincerity on his own family.',
        actionUr: 'رزقِ حلال میں محنت کریں، سستی سے بچیں اور گھر والوں پر خرچ کو صدقہ و عبادت سمجھیں۔',
        actionEn: 'Work diligently in halal means and view supporting your household as an act of charity and worship.',
        refUr: 'صحیح مسلم ۹۹۵ · سنن ابی داؤد ۱۶۹۲',
        refEn: 'Sahih Muslim 995 · Sunan Abi Dawud 1692',
      },
      {
        id: 'faraiz-faith-defense',
        ruling: 'duty',
        rulingUr: 'ایمانی فریضہ',
        rulingEn: 'Moral Duty',
        titleUr: 'دین کی دعوت، نیکی کا حکم اور معاشرے کی اصلاح',
        titleEn: 'Standing for Truth, Justice & Positive Example',
        ar: 'وَالْمُؤْمِنُونَ وَالْمُؤْمِنَاتُ بَعْضُهُمْ أَوْلِيَاءُ بَعْضٍ يَأْمُرُونَ بِالْمَعْرُوفِ وَيَنْهَوْنَ عَنِ الْمُنكَرِ',
        detailUr:
          'ایک مؤمن مرد صرف اپنی ذات تک محدود نہیں رہتا بلکہ حکمت، اچھے اخلاق اور کردار سے نیکی کو پھیلاتا ہے، مظلوم کا ساتھ دیتا ہے اور گھر و محلے میں دینی ماحول قائم کرتا ہے۔ سب سے پہلے خود عمل کرنا پھر نرمی سے دوسروں کو نصیحت کرنا سنتِ نبوی ہے۔',
        detailEn:
          'A believing man upholds truth with wisdom, defends the vulnerable, encourages good, and models integrity at home and in society—always pairing firm principles with gentleness and personal example.',
        actionUr: 'گھر میں روزانہ قرآن و حدیث کی مختصر نشست اور نرمی سے خیر کی ترغیب شروع کریں۔',
        actionEn: 'Establish brief daily reminders of Quran and Sunnah at home with kindness and consistency.',
        refUr: 'سورۃ التوبۃ ۹:۷۱ · صحیح مسلم ۴۹',
        refEn: 'Surah At-Tawbah 9:71 · Sahih Muslim 49',
      },
    ],
  },
  {
    id: 'jaiz',
    order: '02',
    icon: 'check',
    titleUr: 'کن چیزوں کی اجازت ہے (مباح اور جائز)',
    titleEn: 'What Is Permissible (Mubah & Halal)',
    subtitleUr: 'جائز زینت، حلال کاروبار، کھیل و ورزش، تفریح اور نکاح کی آسانی',
    subtitleEn: 'Lawful adornment, trade, physical fitness, recreation, and marriage',
    topics: [
      {
        id: 'jaiz-adornment',
        ruling: 'permissible',
        rulingUr: 'مباح و مستحب',
        rulingEn: 'Permissible',
        titleUr: 'عمدہ لباس، خوشبو اور چاندی کی انگوٹھی کی اجازت',
        titleEn: 'Fine Attire, Perfume & a Silver Ring',
        ar: 'قُلْ مَنْ حَرَّمَ زِينَةَ اللَّهِ الَّتِي أَخْرَجَ لِعِبَادِهِ وَالطَّيِّبَاتِ مِنَ الرِّزْقِ',
        detailUr:
          'اسلام میں مرد کے لیے صاف ستھرا، خوبصورت اور باوقار لباس پہننا، اچھی خوشبو (عطر) لگانا اور ایک مثقال (تقریباً ۴.۳ گرام) سے کم وزن کی چاندی کی انگوٹھی پہننا جائز اور سنت سے ثابت ہے۔ اللہ تعالیٰ اپنی نعمت کا اظہار بندے پر دیکھنا پسند فرماتا ہے۔',
        detailEn:
          'Islam allows and encourages men to wear clean, dignified clothing, apply pleasant fragrance, and wear a modest silver ring (traditionally under one mithqal, ~4.3g). Appreciating Allah’s lawful blessings without arrogance is praised.',
        actionUr: 'صفائی اور سلیقہ مند حلیہ اپنائیں؛ انگوٹھی صرف چاندی کی اور مناسب وزن کی رکھیں۔',
        actionEn: 'Dress cleanly and neatly; if wearing a ring, keep it simple silver without extravagance.',
        refUr: 'سورۃ الأعراف ۷:۳۲ · سنن الترمذی ۱۷۴۰',
        refEn: 'Surah Al-A’raf 7:32 · Jami’ at-Tirmidhi 1740',
      },
      {
        id: 'jaiz-trade',
        ruling: 'permissible',
        rulingUr: 'حلال و باعثِ برکت',
        rulingEn: 'Halal & Blessed',
        titleUr: 'حلال تجارت، ملازمت، زراعت اور ہر جائز پیشہ',
        titleEn: 'Halal Business, Career, Craft & Wealth Building',
        ar: 'وَأَحَلَّ اللَّهُ الْبَيْعَ وَحَرَّمَ الرِّبَا',
        detailUr:
          'مرد کو جائز طریقے سے دولت کمانے، تجارت کرنے، ملازمت یا ہنر سیکھنے اور خوشحالی حاصل کرنے کی مکمل اجازت ہے۔ نبی کریم ﷺ نے فرمایا کہ بہترین کمائی وہ ہے جو انسان اپنے ہاتھ کی محنت اور سچی تجارت سے کمائے۔',
        detailEn:
          'Men are fully permitted—and encouraged—to build wealth through honest trade, skilled craft, employment, and agriculture. The Prophet ﷺ praised earning through one’s own hands and truthful commerce.',
        actionUr: 'اپنی پیشہ ورانہ صلاحیت بڑھائیں اور لین دین میں سچائی اور واضح معاہدہ برقرار رکھیں۔',
        actionEn: 'Grow your skills diligently while keeping every contract transparent and free of deception.',
        refUr: 'سورۃ البقرۃ ۲:۲۷۵ · مسند احمد ۱۷۲۶۵',
        refEn: 'Surah Al-Baqarah 2:275 · Musnad Ahmad 17265',
      },
      {
        id: 'jaiz-fitness',
        ruling: 'permissible',
        rulingUr: 'جائز و پسندیدہ',
        rulingEn: 'Encouraged',
        titleUr: 'ورزش، تیراکی، گھڑ سواری اور جسمانی مضبوطی',
        titleEn: 'Physical Training, Sports, Swimming & Strength',
        ar: 'الْمُؤْمِنُ الْقَوِيُّ خَيْرٌ وَأَحَبُّ إِلَى اللَّهِ مِنَ الْمُؤْمِنِ الضَّعِيفِ وَفِي كُلٍّ خَيْرٌ',
        detailUr:
          'طاقتور مؤمن اللہ کو کمزور مؤمن سے زیادہ محبوب ہے۔ مرد کے لیے دوڑنا، کشتی (حلال حدود میں)، تیراکی، نشانہ بازی، جم/ورزش اور صحت مند کھیلوں کی اجازت ہے، بشرطیکہ ستر ڈھانپا رہے، نماز ضائع نہ ہو اور جوا یا ایذاء شامل نہ ہو۔',
        detailEn:
          'A physically strong believer is more beloved to Allah. Fitness training, running, swimming, archery, and lawful sports are encouraged for men—provided awrah stays covered, prayers are never missed, and gambling or harm is avoided.',
        actionUr: 'ہفتے میں کم از کم ۳ سے ۴ دن باقاعدہ ورزش یا چہل قدمی کو معمول بنائیں۔',
        actionEn: 'Schedule regular strength or cardio exercise 3–4 days a week while guarding prayer times.',
        refUr: 'صحیح مسلم ۲۶۶۴ · سنن ابی داؤد ۲۵۱۳',
        refEn: 'Sahih Muslim 2664 · Sunan Abi Dawud 2513',
      },
      {
        id: 'jaiz-recreation',
        ruling: 'permissible',
        rulingUr: 'مباح و مسنون',
        rulingEn: 'Permissible',
        titleUr: 'حلال تفریح، سیر و سیاحت اور اہلِ خانہ سے خوش طبعی',
        titleEn: 'Lawful Leisure, Travel & Playfulness with Family',
        detailUr:
          'دین اسلام خشک مزاجی کا نام نہیں۔ مرد کو جائز سیر و تفریح، دوستوں کے ساتھ بامقصد ملاقات، حلال کھانوں سے لطف اندوز ہونے اور بیوی بچوں کے ساتھ ہنسی مذاق کرنے کی پوری اجازت ہے، جیسا کہ نبی کریم ﷺ حضرت عائشہ رضی اللہ عنہا کے ساتھ دوڑ لگاتے اور گھر میں مسکراتے رہتے تھے۔',
        detailEn:
          'Islam encourages balanced joy. Men may travel, enjoy wholesome meals, socialize with righteous friends, and share warmth and humor with their wives and children—just as the Prophet ﷺ raced with Aishah (RA) and brought cheer to his home.',
        actionUr: 'گھر والوں کے ساتھ ہفتہ وار جائز تفریح یا پُر سکون وقت ضرور نکالیں۔',
        actionEn: 'Set aside relaxed, joyful quality time with your family every week.',
        refUr: 'سنن ابی داؤد ۲۵۷۸ · صحیح مسلم ۲۳۲۲',
        refEn: 'Sunan Abi Dawud 2578 · Sahih Muslim 2322',
      },
      {
        id: 'jaiz-marriage',
        ruling: 'permissible',
        rulingUr: 'سنتِ نبوی و حلال',
        rulingEn: 'Sunnah & Lawful',
        titleUr: 'نکاح، خاندانی زندگی اور جائز خواہشات کی تکمیل',
        titleEn: 'Marriage & Lawful Intimacy Within Shariah',
        ar: 'يَا مَعْشَرَ الشَّبَابِ مَنِ اسْتَطَاعَ مِنْكُمُ الْبَاءَةَ فَلْيَتَزَوَّجْ فَإِنَّهُ أَغَضُّ لِلْبَصَرِ وَأَحْصَنُ لِلْفَرْجِ',
        detailUr:
          'نکاح مرد کی فطری خواہشات کی تکمیل کا پاکیزہ، بابرکت اور باعثِ اجر راستہ ہے۔ جو مرد استطاعت رکھتا ہو اس کے لیے نکاح سنتِ مؤکدہ ہے، اور اگر گناہ میں مبتلا ہونے کا اندیشہ ہو تو نکاح واجب ہو جاتا ہے۔ اسلام رہبانیت (شادی چھوڑ دینے) کو پسند نہیں کرتا۔',
        detailEn:
          'Marriage is the blessed, rewarding path for fulfilling human companionship and desire, guarding a man’s gaze and chastity. Islam rejects celibacy as asceticism and encourages young men with capability to marry without unnecessary delay.',
        actionUr: 'نکاح کو سادگی اور سنت کے مطابق آسان بنائیں اور عفت کی حفاظت کریں۔',
        actionEn: 'Keep marriage simple and dignified according to the Sunnah, prioritizing character and faith.',
        refUr: 'صحیح بخاری ۵۰۶۶ · سورۃ النور ۲۴:۳۲',
        refEn: 'Sahih al-Bukhari 5066 · Surah An-Nur 24:32',
      },
    ],
  },
  {
    id: 'mamnooat',
    order: '03',
    icon: 'ban',
    titleUr: 'کن چیزوں سے رکنے کا حکم ہے (ممنوعات)',
    titleEn: 'Prohibited Matters (Mamnooat & Haram)',
    subtitleUr: 'سونا و ریشم، اسبال، بدنظری، سود، رشوت، نشہ اور ظلم سے ممانعت',
    subtitleEn: 'Gold & silk, arrogance in dress, immodesty, riba, intoxicants, and oppression',
    topics: [
      {
        id: 'mamnooat-gold-silk',
        ruling: 'prohibited',
        rulingUr: 'حرام و ممنوع',
        rulingEn: 'Prohibited',
        titleUr: 'مردوں کے لیے سونا اور خالص ریشم پہننا',
        titleEn: 'Wearing Gold & Pure Silk',
        ar: 'حُرِّمَ لِبَاسُ الْحَرِيرِ وَالذَّهَبِ عَلَىٰ ذُكُورِ أُمَّتِي وَأُحِلَّ لِإِنَاثِهِمْ',
        detailUr:
          'نبی کریم ﷺ نے سونا اور خالص ریشم اپنی امت کے مردوں کے لیے حرام اور عورتوں کے لیے حلال قرار دیا ہے۔ لہٰذا سونے کی انگوٹھی، چین، کڑا یا خالص ریشمی لباس پہننا مرد کے لیے جائز نہیں (مجبوری یا شدید جلدی مرض میں ریشم کی رخصت فقہی شرائط کے ساتھ ہے)۔',
        detailEn:
          'The Prophet ﷺ explicitly forbade gold jewelry (rings, chains, watches plated/made of gold) and pure silk garments for men of his Ummah while permitting them for women. Men must avoid gold adornment entirely.',
        actionUr: 'سونے کی انگوٹھی، چین یا خالص ریشمی کپڑوں سے مکمل اجتناب کریں۔',
        actionEn: 'Avoid gold rings, chains, and pure silk garments completely.',
        refUr: 'سنن الترمذی ۱۷۲۰ · صحیح مسلم ۲۰۶۹',
        refEn: 'Jami’ at-Tirmidhi 1720 · Sahih Muslim 2069',
      },
      {
        id: 'mamnooat-isbal',
        ruling: 'prohibited',
        rulingUr: 'سخت وعید',
        rulingEn: 'Strictly Warned',
        titleUr: 'تکبر سے ٹخنوں سے نیچے کپڑا لٹکانا اور عورتوں کی مشابہت',
        titleEn: 'Trailing Garments Below Ankles in Pride & Gender Imitation',
        ar: 'مَا أَسْفَلَ مِنَ الْكَعْبَيْنِ مِنَ الْإِزَارِ فَفِي النَّارِ',
        detailUr:
          'مرد کے لیے شلوار، تہبند یا پینٹ کو ٹخنوں سے اوپر رکھنا سنت اور وقار کی علامت ہے۔ تکبر کے ساتھ ٹخنوں سے نیچے کپڑا گھسیٹنے پر سخت وعید آئی ہے۔ اسی طرح مرد کا عورتوں جیسا حلیہ، لباس یا انداز اپنانا (اور نسوانیت کی نقل کرنا) شریعت میں ممنوع ہے۔',
        detailEn:
          'Keeping trousers and lower garments above the ankles reflects prophetic humility and cleanliness; trailing them out of pride carries severe warning. Similarly, imitating women in dress, jewelry, or mannerisms is prohibited.',
        actionUr: 'پینٹ یا شلوار کو ٹخنوں سے اوپر رکھیں اور مردانہ وقار والا حلیہ اپنائیں۔',
        actionEn: 'Keep lower garments cleanly above the ankles and maintain modest masculine appearance.',
        refUr: 'صحیح بخاری ۵۷۸۷ · صحیح بخاری ۵۸۸۵',
        refEn: 'Sahih al-Bukhari 5787 · Sahih al-Bukhari 5885',
      },
      {
        id: 'mamnooat-gaze',
        ruling: 'prohibited',
        rulingUr: 'حکمِ قرآنی',
        rulingEn: 'Prohibited',
        titleUr: 'بدنظری، بے حیائی اور غیر محرم سے تنہائی (خلوت)',
        titleEn: 'Unlawful Gaze, Indecency & Seclusion with Non-Mahram',
        ar: 'قُل لِّلْمُؤْمِنِينَ يَغُضُّوا مِنْ أَبْصَارِهِمْ وَيَحْفَظُوا فُرُوجَهُمْ ذَٰلِكَ أَزْكَىٰ لَهُمْ',
        detailUr:
          'قرآن میں سب سے پہلے مردوں کو حکم دیا گیا ہے کہ وہ اپنی نگاہیں نیچی رکھیں اور شرمگاہ کی حفاظت کریں۔ اس میں حقیقی زندگی کے ساتھ ساتھ موبائل اسکرین، سوشل میڈیا اور نامناسب ویڈیوز سے بچنا بھی شامل ہے۔ غیر محرم عورت کے ساتھ بند کمرے یا تنہائی میں رہنا (خلوت) بھی حرام ہے۔',
        detailEn:
          'Allah commands believing men first to lower their gazes and guard their chastity—covering both real-life interactions and digital screens/social media. Being alone in private seclusion (khulwah) with a non-mahram woman is also forbidden.',
        actionUr: 'فون اور سوشل میڈیا کو فحش یا غیر اخلاقی مواد سے صاف رکھیں اور نگاہ کی حفاظت کریں۔',
        actionEn: 'Guard your eyes offline and online; unfollow indecent feeds and avoid private seclusion with non-mahrams.',
        refUr: 'سورۃ النور ۲۴:۳۰ · صحیح بخاری ۵۲۳۳',
        refEn: 'Surah An-Nur 24:30 · Sahih al-Bukhari 5233',
      },
      {
        id: 'mamnooat-riba',
        ruling: 'prohibited',
        rulingUr: 'کبیرہ گناہ',
        rulingEn: 'Major Sin',
        titleUr: 'سود (ربا)، رشوت، دھوکہ اور حرام کمائی',
        titleEn: 'Interest (Riba), Bribery, Fraud & Haram Earnings',
        ar: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَذَرُوا مَا بَقِيَ مِنَ الرِّبَا إِن كُنتُم مُّؤْمِنِينَ',
        detailUr:
          'مرد چونکہ عموماً معاشی معاملات سنبھالتا ہے، اس لیے اسے سود لینے دینے، رشوت، ناپ تول میں کمی، جھوٹی قسمیں کھا کر مال بیچنے اور ناجائز قبضے سے بچنے کا سخت حکم ہے۔ حرام کمائی سے پلنے والا جسم دعا کی قبولیت سے محروم رہتا ہے۔',
        detailEn:
          'Because men often manage financial affairs, avoiding interest (riba), bribery, deceptive weights/measures, false oaths in sales, and unlawful seizure is critical. Income earned unlawfully blocks the acceptance of du’a.',
        actionUr: 'کسی بھی سودی قرض یا مشکوک مالی معاہدے سے پہلے مستند اسلامی رہنمائی حاصل کریں۔',
        actionEn: 'Audit your income and loans to stay completely clear of interest, bribery, and fraud.',
        refUr: 'سورۃ البقرۃ ۲:۲۷۸ · صحیح مسلم ۱۰۱۵',
        refEn: 'Surah Al-Baqarah 2:278 · Sahih Muslim 1015',
      },
      {
        id: 'mamnooat-intoxicants',
        ruling: 'prohibited',
        rulingUr: 'قطعی حرام',
        rulingEn: 'Strictly Forbidden',
        titleUr: 'نشہ آور اشیاء، جوا، گالی گلوچ اور ظلم',
        titleEn: 'Intoxicants, Gambling, Abuse & Oppression',
        ar: 'يَا أَيُّهَا الَّذِينَ آمَنُوا إِنَّمَا الْخَمْرُ وَالْمَيْسِرُ وَالْأَنصَابُ وَالْأَزْلَامُ رِجْسٌ مِّنْ عَمَلِ الشَّيْطَانِ فَاجْتَنِبُوهُ',
        detailUr:
          'شراب، ہر قسم کے نشے، جوا (بشمول آن لائن بیٹنگ اور سٹہ)، گالم گلوچ اور جسمانی یا ذہنی ظلم سے رکنا فرض ہے۔ نبی کریم ﷺ نے فرمایا کہ طاقتور وہ نہیں جو کشتی میں پچھاڑ دے، بلکہ حقیقی طاقتور وہ ہے جو غصے کے وقت اپنے آپ پر قابو رکھے۔',
        detailEn:
          'Alcohol, narcotics, gambling (including online betting), foul language, and verbal or physical oppression are completely forbidden. True strength in Islam is mastering anger, not overpowering others.',
        actionUr: 'غصے کے وقت اعوذ باللہ پڑھیں، جگہ یا حالت بدلیں اور کسی پر ہاتھ یا زبان دراز نہ کریں۔',
        actionEn: 'Seek refuge in Allah when angry, change posture or step away, and never lash out verbally or physically.',
        refUr: 'سورۃ المائدۃ ۵:۹۰ · صحیح بخاری ۶۱۱۴',
        refEn: 'Surah Al-Ma’idah 5:90 · Sahih al-Bukhari 6114',
      },
    ],
  },
  {
    id: 'biwi',
    order: '04',
    icon: 'heart',
    titleUr: 'بیوی کے لیے مرد کے احکام اور حقوق',
    titleEn: 'Husband’s Duties & Wife’s Rights',
    subtitleUr: 'حقِ مہر، نان نفقہ، حسنِ سلوک، راز کی حفاظت اور گھر میں تعاون',
    subtitleEn: 'Mahr, maintenance, kindness, privacy, household help, and patience',
    topics: [
      {
        id: 'biwi-mahr',
        ruling: 'obligatory',
        rulingUr: 'فرض حق',
        rulingEn: 'Obligatory Right',
        titleUr: 'مہر (حقِ مہر) کی خوش دلی سے ادائیگی',
        titleEn: 'Paying Mahr Willingly & Promptly',
        ar: 'وَآتُوا النِّسَاءَ صَدُقَاتِهِنَّ نِحْلَةً',
        detailUr:
          'نکاح کے وقت مقرر کیا گیا مہر بیوی کا خالص ذاتی اور شرعی حق ہے۔ شوہر پر فرض ہے کہ وہ خوش دلی سے یہ حق ادا کرے، اور مہر میں ٹال مٹول کرنا یا بعد میں زبردستی معاف کرانا جائز نہیں۔ اگر بیوی اپنی مرضی و خوشی سے کچھ معاف کر دے تب ہی جائز ہے۔',
        detailEn:
          'Mahr is the wife’s exclusive God-given financial right upon marriage. A husband must pay it willingly without pressure or delay, and may never coerce her into waiving it.',
        actionUr: 'اگر مہر ادائیگی باقی ہے تو جلد از جلد خوش دلی سے ادا کر کے ذمہ داری پوری کریں۔',
        actionEn: 'If any portion of your wife’s mahr remains unpaid, prioritize fulfilling it promptly and cheerfully.',
        refUr: 'سورۃ النساء ۴:۴',
        refEn: 'Surah An-Nisa 4:4',
      },
      {
        id: 'biwi-nafaqah',
        ruling: 'obligatory',
        rulingUr: 'واجب حق',
        rulingEn: 'Mandatory Right',
        titleUr: 'نان نفقہ، محفوظ رہائش اور علاج کی ذمہ داری',
        titleEn: 'Food, Clothing, Safe Housing & Medical Care',
        ar: 'لِيُنفِقْ ذُو سَعَةٍ مِّن سَعَتِهِ وَمَن قُدِرَ عَلَيْهِ رِزْقُهُ فَلْيُنفِقْ مِمَّا آتَاهُ اللَّهُ',
        detailUr:
          'بیوی کے کھانے پینے، موسم کے مطابق لباس، محفوظ اور باعزت رہائش (جہاں اس کی رازداری محفوظ ہو) اور علاج معالجے کا خرچ شوہر کی ذمہ داری ہے—چاہے بیوی خود صاحبِ حیثیت یا ملازمت پیشہ کیوں نہ ہو۔ شوہر اپنی وسعت کے مطابق خرچ کرے اور بخیلی نہ کرے۔',
        detailEn:
          'Providing nutritious food, seasonal clothing, private/safe housing, and medical care is the husband’s duty according to his means—even if the wife has independent wealth or income of her own.',
        actionUr: 'بیوی کو اپنی حیثیت کے مطابق مناسب ذاتی خرچ اور باعزت رہائش فراہم کریں۔',
        actionEn: 'Provide dignified housing, healthcare, and personal allowance within your honest means.',
        refUr: 'سورۃ الطلاق ۶۵:۷ · صحیح مسلم ۱۲۱۸',
        refEn: 'Surah At-Talaq 65:7 · Sahih Muslim 1218',
      },
      {
        id: 'biwi-kindness',
        ruling: 'obligatory',
        rulingUr: 'قرآنی حکم',
        rulingEn: 'Quranic Command',
        titleUr: 'حسنِ سلوک، نرمی، عزت اور محبت بھرا برتاؤ',
        titleEn: 'Gentleness, Respect & Excellence in Character',
        ar: 'وَعَاشِرُوهُنَّ بِالْمَعْرُوفِ · خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ وَأَنَا خَيْرُكُمْ لِأَهْلِي',
        detailUr:
          'اللہ تعالیٰ نے فرمایا: "ان کے ساتھ بھلے طریقے سے زندگی گزارو۔" اور رسول اللہ ﷺ نے مرد کی اچھائی کا معیار اس کی بیوی کے ساتھ حسنِ سلوک قرار دیا۔ طعنہ زنی، تذلیل، میکے والوں کی برائی یا مسلسل بدتمیزی اسلامی مردانگی کے سراسر خلاف ہے۔',
        detailEn:
          'Allah commands husbands to live with their wives in kindness and honor. The Prophet ﷺ defined the best of men as those who are best to their wives. Belittling, harsh speech, or demeaning her family violates prophetic manhood.',
        actionUr: 'گفتگو میں احترام، شکریہ ادا کرنے کی عادت اور نرمی کو ہمیشہ قائم رکھیں۔',
        actionEn: 'Speak with kindness, express gratitude regularly, and guard your tone during disagreements.',
        refUr: 'سورۃ النساء ۴:۱۹ · سنن الترمذی ۳۸۹۵',
        refEn: 'Surah An-Nisa 4:19 · Jami’ at-Tirmidhi 3895',
      },
      {
        id: 'biwi-help-privacy',
        ruling: 'duty',
        rulingUr: 'سنت و امانت',
        rulingEn: 'Sunnah & Trust',
        titleUr: 'گھریلو کاموں میں مدد اور ازدواجی راز کی حفاظت',
        titleEn: 'Helping at Home & Guarding Marital Privacy',
        detailUr:
          'ام المؤمنین حضرت عائشہ رضی اللہ عنہا فرماتی ہیں کہ نبی کریم ﷺ گھر میں اہلِ خانہ کے کام کاج میں ہاتھ بٹاتے، اپنے کپڑے خود سی لیتے اور جوتے مرمت فرماتے تھے۔ نیز میاں بیوی کے نجی معاملات یا راز دوستوں یا باہر والوں کو بتانا حدیث میں بدترین خیانت قرار دیا گیا ہے۔',
        detailEn:
          'Aishah (RA) reported that the Prophet ﷺ served his household, mended his own sandals, and stitched his garments. Sharing private marital matters or exposing a spouse’s secrets to friends or others is condemned as a severe breach of trust.',
        actionUr: 'گھر کے کاموں میں ہاتھ بٹائیں اور بیوی کے عیب و راز ہمیشہ پوشیدہ رکھیں۔',
        actionEn: 'Pitch in with household chores and keep every private detail between you and your spouse strictly confidential.',
        refUr: 'صحیح بخاری ۶۷۶ · صحیح مسلم ۱۴۳۷',
        refEn: 'Sahih al-Bukhari 676 · Sahih Muslim 1437',
      },
      {
        id: 'biwi-patience',
        ruling: 'duty',
        rulingUr: 'حکمت و عدل',
        rulingEn: 'Wisdom & Fairness',
        titleUr: 'صبر، درگزر اور طلاق میں جلدی سے پرہیز',
        titleEn: 'Patience, Focusing on Good Qualities & Restraint in Anger',
        ar: 'لَا يَفْرَكْ مُؤْمِنٌ مُؤْمِنَةً إِنْ كَرِهَ مِنْهَا خُلُقًا رَضِيَ مِنْهَا آخَرَ',
        detailUr:
          'رسول اللہ ﷺ نے فرمایا کہ کوئی مؤمن شوہر اپنی مؤمنہ بیوی سے بغض نہ رکھے؛ اگر اس کی ایک عادت ناپسند ہو تو دوسری بہت سی اچھی عادتیں پسند ہوں گی۔ معمولی باتوں پر طلاق کی دھمکی دینا یا غصے میں طلاق دینا نہایت نقصان دہ اور ناپسندیدہ عمل ہے۔',
        detailEn:
          'The Prophet ﷺ advised husbands not to harbor hatred toward their wives: if one trait displeases you, look to the many good traits she carries. Never weaponize threats of divorce in anger.',
        actionUr: 'اختلاف کی صورت میں غصہ ٹھنڈا ہونے تک خاموش رہیں اور مثبت پہلو یاد رکھیں۔',
        actionEn: 'Pause during heated moments, remember your spouse’s strengths, and seek peaceful reconciliation.',
        refUr: 'صحیح مسلم ۱۴۶۹ · سورۃ النساء ۴:۳۵',
        refEn: 'Sahih Muslim 1469 · Surah An-Nisa 4:35',
      },
    ],
  },
  {
    id: 'family',
    order: '05',
    icon: 'users',
    titleUr: 'والدین، اولاد اور رشتہ داروں کے حقوق',
    titleEn: 'Parents, Children & Kinship',
    subtitleUr: 'ماں باپ کی خدمت، اولاد کی تربیت، عدل اور صلہ رحمی کا توازن',
    subtitleEn: 'Serving parents, raising righteous children, fairness, and family ties',
    topics: [
      {
        id: 'family-parents',
        ruling: 'obligatory',
        rulingUr: 'فرضِ عظیم',
        rulingEn: 'Highest Duty',
        titleUr: 'والدین کی خدمت، ادب اور بڑھاپے میں سہارا',
        titleEn: 'Honoring & Supporting Parents Throughout Life',
        ar: 'وَقَضَىٰ رَبُّكَ أَلَّا تَعْبُدُوا إِلَّا إِيَّاهُ وَبِالْوَالِدَيْنِ إِحْسَانًا',
        detailUr:
          'مرد پر شادی کے بعد بھی والدین کی خدمت، عزت اور ضرورت پڑنے پر ان کی مالی و جسمانی نگہداشت فرض رہتی ہے۔ ان کے سامنے "اف" تک نہ کہنا، نرمی سے بات کرنا اور والدین و بیوی کے حقوق میں عدل و توازن رکھنا ایک سمجھدار مؤمن کی پہچان ہے۔',
        detailEn:
          'A man’s duty to honor, serve, and financially assist his parents remains lifelong, even after marriage. Never utter even a word of impatience to them, and wisely balance obligations toward both parents and spouse.',
        actionUr: 'روزانہ والدین کی خیریت دریافت کریں، ان کی دعائیں لیں اور توازن کے ساتھ خدمت کریں۔',
        actionEn: 'Check on your parents daily, speak respectfully, and balance care between parents and spouse.',
        refUr: 'سورۃ بنی اسرائیل ۱۷:۲۳-۲۴ · صحیح بخاری ۵۹۷۱',
        refEn: 'Surah Al-Isra 17:23–24 · Sahih al-Bukhari 5971',
      },
      {
        id: 'family-children',
        ruling: 'duty',
        rulingUr: 'امانت و ذمہ داری',
        rulingEn: 'Sacred Trust',
        titleUr: 'اولاد کی دینی تربیت، تعلیم اور وقت دینا',
        titleEn: 'Tarbiyah, Islamic Education & Active Fatherhood',
        ar: 'يَا أَيُّهَا الَّذِينَ آمَنُوا قُوا أَنفُسَكُمْ وَأَهْلِيكُمْ نَارًا',
        detailUr:
          'باپ کی ذمہ داری صرف فیس اور پیسے دینا نہیں بلکہ بچوں کو قرآن، نماز (۷ سال کی عمر سے ترغیب)، حلال و حرام کی پہچان اور اچھا اخلاق سکھانا ہے۔ بچوں کو پیار، وقت اور باپ کی توجہ دینا ان کی شخصیت کو مضبوط بناتا ہے۔',
        detailEn:
          'Fatherhood goes far beyond paying bills: teach your children the Quran, instill love for prayer from age seven, model honesty, and give them warm presence, encouragement, and time.',
        actionUr: 'روزانہ کچھ وقت بچوں کے ساتھ بیٹھیں، نماز کی عادت ڈالیں اور ان کی بات سنیں۔',
        actionEn: 'Spend dedicated screen-free time with your children daily and pray alongside them.',
        refUr: 'سورۃ التحریم ۶۶:۶ · سنن ابی داؤد ۴۹۵',
        refEn: 'Surah At-Tahrim 66:6 · Sunan Abi Dawud 495',
      },
      {
        id: 'family-daughters',
        ruling: 'obligatory',
        rulingUr: 'عدل و بشارت',
        rulingEn: 'Fairness & Reward',
        titleUr: 'بیٹوں اور بیٹیوں میں برابری اور بیٹیوں سے شفقت',
        titleEn: 'Equal Justice Between Sons & Daughters',
        ar: 'اتَّقُوا اللَّهَ وَاعْدِلُوا بَيْنَ أَوْلَادِكُمْ',
        detailUr:
          'تحفے دینے، محبت دکھانے اور تعلیم و تربیت میں بیٹوں اور بیٹیوں کے درمیان مکمل انصاف کرنا واجب ہے۔ جس باپ نے بیٹیوں کی اچھی پرورش کی اور ان پر احسان کیا، نبی کریم ﷺ نے اس کے لیے جنت میں اپنے ساتھ ہونے کی بشارت دی ہے۔',
        detailEn:
          'Parents must practice complete fairness in gifts, education, and affection between sons and daughters. The Prophet ﷺ promised closeness in Paradise to the man who raises and honors his daughters well.',
        actionUr: 'اولاد میں کسی ایک کو بلاوجہ ترجیح نہ دیں اور بیٹیوں کا خاص احترام کریں۔',
        actionEn: 'Treat sons and daughters with equal generosity and cherish your daughters with dignity.',
        refUr: 'صحیح بخاری ۲۵۸۷ · صحیح مسلم ۲۶۳۱',
        refEn: 'Sahih al-Bukhari 2587 · Sahih Muslim 2631',
      },
      {
        id: 'family-kinship',
        ruling: 'duty',
        rulingUr: 'تاکیدی حکم',
        rulingEn: 'Obligatory Tie',
        titleUr: 'صلہ رحمی: بہنوں، بھائیوں اور رشتہ داروں کا خیال',
        titleEn: 'Maintaining Kinship & Supporting Sisters/Relatives',
        detailUr:
          'قطع رحمی کرنے والا جنت میں داخل نہیں ہوگا۔ ایک مؤمن مرد اپنی بہنوں، پھوپھیوں، خالاؤں اور رشتہ داروں کی خبرگیری رکھتا ہے، ناراضگی میں پہل کر کے صلح کرتا ہے اور ضرورت مند اقرباء کی خاموشی سے مدد کرتا ہے۔',
        detailEn:
          'Severing family ties is a grave sin. A believing man checks on his sisters, aunts, and extended family, takes initiative to mend rifts, and assists struggling relatives discreetly.',
        actionUr: 'ہفتے میں کم از کم ایک بار کسی قریبی رشتہ دار یا بہن بھائی سے رابطہ و خیرخواہی کریں۔',
        actionEn: 'Reach out to a sibling or relative each week and be first to mend any misunderstanding.',
        refUr: 'صحیح بخاری ۵۹۸۴',
        refEn: 'Sahih al-Bukhari 5984',
      },
    ],
  },
  {
    id: 'grooming',
    order: '06',
    icon: 'shirt',
    titleUr: 'لباس، طہارت، داڑھی اور ظاہری آداب',
    titleEn: 'Dress, Hygiene, Beard & Etiquette',
    subtitleUr: 'مرد کا ستر، داڑھی و خصالِ فطرت، صفائی اور گفتگو کا وقار',
    subtitleEn: 'Awrah boundaries, Sunnah grooming, cleanliness, and dignified speech',
    topics: [
      {
        id: 'grooming-awrah',
        ruling: 'obligatory',
        rulingUr: 'فرض پردہ و حیا',
        rulingEn: 'Obligatory Modesty',
        titleUr: 'مرد کے ستر (عورہ) کی حدود اور حیا دار لباس',
        titleEn: 'Men’s Awrah & Modest Dress Standards',
        detailUr:
          'مرد کا ستر ناف سے لے کر گھٹنوں تک (جمہور کے نزدیک گھٹنوں سمیت) ہے، جسے بیوی کے سوا کسی کے سامنے کھولنا جائز نہیں—چاہے کھیل کا میدان ہو، جم ہو یا تیراکی۔ نیز نماز میں کندھوں کو ڈھانپنا اور غیر شفاف، باوقار لباس پہننا ضروری ہے۔',
        detailEn:
          'A man’s awrah spans from the navel to the knees and must stay covered before everyone except his spouse—including at gyms, beaches, or sports. During prayer, covering the shoulders is also required.',
        actionUr: 'کھیل، جم اور روزمرہ زندگی میں گھٹنوں سے نیچے ڈھیلا اور باوقار لباس پہنیں۔',
        actionEn: 'Choose modest shorts/trousers covering past the knees in sports, gym, and daily settings.',
        refUr: 'سنن ابی داؤد ۴۰۱۴ · صحیح بخاری ۳۵۹',
        refEn: 'Sunan Abi Dawud 4014 · Sahih al-Bukhari 359',
      },
      {
        id: 'grooming-beard',
        ruling: 'duty',
        rulingUr: 'فطرت و سنت',
        rulingEn: 'Sunnah of Fitrah',
        titleUr: 'داڑھی اور فطرت کے سنن (خِصالِ فطرت)',
        titleEn: 'Beard & Natural Sunnah Grooming (Fitrah)',
        ar: 'أَحْفُوا الشَّوَارِبَ وَأَعْفُوا اللِّحَىٰ',
        detailUr:
          'رسول اللہ ﷺ نے مونچھیں پست رکھنے اور داڑھی بڑھانے کا حکم فرمایا جو اسلامی مرد کی فطری شناخت اور سنت ہے۔ اس کے ساتھ مسواک کرنا، ناخن کاٹنا، بغل اور زیرِ ناف بال صاف کرنا (۴۰ دن سے زیادہ تاخیر نہ کرنا) مرد کی پاکیزگی کا لازمی حصہ ہے۔',
        detailEn:
          'Trimming the mustache and letting the beard grow is part of the prophetic Sunnah. Alongside this are the acts of fitrah: miswak/oral care, clipping nails, and removing underarm and pubic hair regularly (never leaving beyond 40 days).',
        actionUr: 'ہر جمعہ ناخن تراشنے، مسواک اور طہارتِ جسم کا ہفتہ وار معمول بنائیں۔',
        actionEn: 'Make nail trimming, miswak, and Sunnah grooming a consistent Friday routine.',
        refUr: 'صحیح بخاری ۵۸۹۲ · صحیح مسلم ۲۵۸',
        refEn: 'Sahih al-Bukhari 5892 · Sahih Muslim 258',
      },
      {
        id: 'grooming-cleanliness',
        ruling: 'permissible',
        rulingUr: 'مستحب و سنت',
        rulingEn: 'Recommended Sunnah',
        titleUr: 'طہارت، صاف بدن، خوشبو اور سلیقہ مند شخصیت',
        titleEn: 'Personal Hygiene, Freshness & Clean Presentation',
        ar: 'إِنَّ اللَّهَ جَمِيلٌ يُحِبُّ الْجَمَالَ',
        detailUr:
          'اللہ خوبصورت ہے اور خوبصورتی کو پسند فرماتا ہے۔ بدبو دار لباس یا پسینے کے ساتھ مسجد اور محفل میں جانا، خاص طور پر کچا لہسن/پیاز کھا کر جماعت میں آنا ناپسندیدہ ہے۔ صاف دانت، تیل یا کنگھی سے بالوں کی ترتیب اور عطر سنت ہے۔',
        detailEn:
          'Allah is Beautiful and loves beauty. Men should take care to arrive at the masjid and gatherings smelling fresh with clean breath and neat hair—avoiding strong odors like raw garlic or smoke before congregation.',
        actionUr: 'مسجد یا مجلس میں جانے سے پہلے وضو، مسواک اور ہلکی خوشبو کا اہتمام کریں۔',
        actionEn: 'Refresh oral hygiene, clothing cleanliness, and light scent before prayer or meetings.',
        refUr: 'صحیح مسلم ۹۱ · صحیح بخاری ۵۶۴',
        refEn: 'Sahih Muslim 91 · Sahih al-Bukhari 564',
      },
      {
        id: 'grooming-speech',
        ruling: 'duty',
        rulingUr: 'اخلاقی فرض',
        rulingEn: 'Moral Etiquette',
        titleUr: 'گفتگو کا وقار، نرم آواز اور مجالس کے آداب',
        titleEn: 'Dignified Speech, Lowered Voice & Gathering Etiquette',
        ar: 'وَاقْصِدْ فِي مَشْيِكَ وَاغْضُضْ مِن صَوْتِكَ',
        detailUr:
          'حضرت لقمان کی نصیحت کے مطابق مرد کی چال میں توازن اور آواز میں وقار ہونا چاہیے۔ فحش لطیفے، غیبت، دوسروں کا مذاق اڑانا، چیخنا اور بے مقصد بحث مؤمن مرد کے وقار کو مجروح کرتی ہے۔ سچ اور خاموشی بہترین زیور ہیں۔',
        detailEn:
          'Walk with humility and moderate your voice. Vulgar jokes, backbiting, mocking others, shouting, and pointless arguments erode dignity. Speak truthfully or keep dignified silence.',
        actionUr: 'گفتگو میں غیبت اور غیر ضروری بحث سے گریز کریں؛ صرف فائدہ مند بات کریں۔',
        actionEn: 'Steer conversations away from gossip and mockery; speak calmly and purposefully.',
        refUr: 'سورۃ لقمان ۳۱:۱۹ · صحیح بخاری ۶۰۱۸',
        refEn: 'Surah Luqman 31:19 · Sahih al-Bukhari 6018',
      },
    ],
  },
  {
    id: 'character',
    order: '07',
    icon: 'scale',
    titleUr: 'مالیات، وراثت، اخلاق اور معاشرتی کردار',
    titleEn: 'Finance, Inheritance, Character & Society',
    subtitleUr: 'زکوٰۃ و قرض، بہن بیٹی کی وراثت، امانت داری اور مزدور کے حقوق',
    subtitleEn: 'Zakah & debts, women’s inheritance rights, integrity, and fair treatment',
    topics: [
      {
        id: 'character-zakah-debt',
        ruling: 'obligatory',
        rulingUr: 'فرض و امانت',
        rulingEn: 'Obligatory',
        titleUr: 'زکوٰۃ کی ادائیگی اور قرض و وعدے کی پاسداری',
        titleEn: 'Paying Zakah & Honoring Debts and Promises',
        ar: 'أَعْطُوا الْأَجِيرَ أَجْرَهُ قَبْلَ أَنْ يَجِفَّ عَرَقُهُ',
        detailUr:
          'صاحبِ نصاب مرد پر سالانہ ۲.۵٪ زکوٰۃ فرض ہے۔ اسی طرح وقت پر قرض لوٹانا، وعدہ پورا کرنا اور مزدور یا ملازم کو پسینہ خشک ہونے سے پہلے پوری اجرت دینا اہم شرعی ذمہ داری ہے۔ جان بوجھ کر قرض لٹکانا ظلم ہے۔',
        detailEn:
          'Paying 2.5% annual Zakah when above Nisab is obligatory. Equally vital is honoring promises, repaying debts on time, and paying workers promptly before their sweat dries. Delaying repayment while able is injustice.',
        actionUr: 'اپنے تمام قرض اور واجبات تحریر میں رکھیں اور ادائیگی کا پکا نظام بنائیں۔',
        actionEn: 'Keep a clear written ledger of all debts and settle dues promptly on schedule.',
        refUr: 'سنن ابن ماجہ ۲۴۴۳ · صحیح بخاری ۲۲۸۷',
        refEn: 'Sunan Ibn Majah 2443 · Sahih al-Bukhari 2287',
      },
      {
        id: 'character-inheritance',
        ruling: 'obligatory',
        rulingUr: 'قطعی قرآنی حکم',
        rulingEn: 'Strict Command',
        titleUr: 'وراثت میں بہنوں، بیٹیوں اور بیوی کو پورا حصہ دینا',
        titleEn: 'Giving Full Inheritance Shares to Sisters, Daughters & Wives',
        ar: 'لِّلرِّجَالِ نَصِيبٌ مِّمَّا تَرَكَ الْوَالِدَانِ وَالْأَقْرَبُونَ وَلِلنِّسَاءِ نَصِيبٌ',
        detailUr:
          'معاشرے میں اکثر بھائی یا بیٹے والدین کی جائیداد پر قبضہ کر کے بہنوں، بیٹیوں یا بیواؤں کا حصہ دبا لیتے ہیں، جو صریح حرام اور عذابِ الٰہی کا سبب ہے۔ اللہ تعالیٰ نے وراثت کے حصے خود مقرر کیے ہیں، ان میں ہیر پھیر کسی صورت جائز نہیں۔',
        detailEn:
          'Withholding or pressuring sisters, daughters, or widows out of their Quranically mandated inheritance is a grave sin and unlawful usurpation. Men must ensure every heir receives their full Allah-appointed share.',
        actionUr: 'وراثت کی تقسیم میں کسی جذباتی دباؤ کے بغیر شریعت کے عین مطابق ہر حق دار کو حصہ دیں۔',
        actionEn: 'Ensure family estates are distributed strictly by Islamic inheritance rules without pressuring female heirs.',
        refUr: 'سورۃ النساء ۴:۷-۱۴',
        refEn: 'Surah An-Nisa 4:7–14',
      },
      {
        id: 'character-trust',
        ruling: 'duty',
        rulingUr: 'مؤمن کی علامت',
        rulingEn: 'Core Integrity',
        titleUr: 'سچائی، امانت داری اور عہد کی حفاظت',
        titleEn: 'Truthfulness, Trustworthiness & Moral Backbone',
        detailUr:
          'اسلام میں مرد کی شان جھوٹ نہ بولنے، امانت میں خیانت نہ کرنے اور وعدہ نہ توڑنے میں ہے۔ تجارت ہو، دفتر ہو یا ذاتی زندگی—مؤمن مرد کی زبان اور اس کا وعدہ قابلِ اعتماد ہوتا ہے۔',
        detailEn:
          'True Islamic manhood shines in truthfulness, fulfilling trusts, and keeping one’s word—whether in business, work, or private dealings. A believer’s word is his bond.',
        actionUr: 'معمولی مذاق یا کاروباری نفع کے لیے بھی جھوٹ کا سہارا نہ لیں۔',
        actionEn: 'Commit to absolute honesty even in small jokes or minor business negotiations.',
        refUr: 'صحیح بخاری ۳۳ · صحیح بخاری ۶۰۹۴',
        refEn: 'Sahih al-Bukhari 33 · Sahih al-Bukhari 6094',
      },
      {
        id: 'character-neighbors',
        ruling: 'duty',
        rulingUr: 'معاشرتی حق',
        rulingEn: 'Social Duty',
        titleUr: 'پڑوسیوں، یتیموں، ملازمین اور کمزوروں کا تحفظ',
        titleEn: 'Protecting Neighbors, Orphans, Workers & the Vulnerable',
        detailUr:
          'جو شخص خود پیٹ بھر کر سوئے اور اس کا پڑوسی بھوکا رہے وہ کامل مؤمن نہیں۔ مرد پر لازم ہے کہ محلے میں امن قائم رکھے، ماتحتوں اور گھریلو ملازمین پر طاقت سے زیادہ بوجھ نہ ڈالے، اور یتیموں و بیواؤں کی مدد میں پیش پیش رہے۔',
        detailEn:
          'A believer cannot sleep full while his neighbor goes hungry. Men must uphold safety in their neighborhood, never overburden employees or domestic workers, and actively support orphans and widows.',
        actionUr: 'اپنے ملازمین سے نرم رویہ رکھیں اور پڑوسیوں کی ضرورت میں خاموشی سے ساتھ دیں۔',
        actionEn: 'Treat subordinates with fairness and quietly check on neighbors in need.',
        refUr: 'صحیح بخاری ۶۰۱۵ · صحیح مسلم ۱۶۶۱',
        refEn: 'Sahih al-Bukhari 6015 · Sahih Muslim 1661',
      },
    ],
  },
];
