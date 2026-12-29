// SUNFORGE: BASTION PROTOCOL — Lightweight Offline Bilingual Helper (EN / Arabic)

export function tr(lang, en, ar) {
  return lang === 'ar' ? ar : en;
}

export const TAB_LABELS = {
  build: { en: 'Build', ar: 'بناء' },
  inspect: { en: 'Inspect', ar: 'فحص' },
  stats: { en: 'DPS', ar: 'الضرر' },
  guide: { en: 'Guide', ar: 'دليل' }
};

export const UI_TEXT = {
  eyebrow: { en: 'Wardens of Solaria • v3.1 Masterwork Edition', ar: 'حُرّاس سولاريا • الإصدار 3.1 الكامل' },
  subtitle: {
    en: 'Hold the core against the Hollow Swarm with 18 original towers, 270 upgrades, 8 heroes and 12 living battlefields.',
    ar: 'احمِ النواة من السرب الأجوف مع 18 برجاً أصلياً و270 ترقية و8 أبطال و12 ساحة معركة حيّة.'
  },
  continueMatch: { en: '▶ Continue Saved Match', ar: '▶ كمّل المباراة المحفوظة' },
  playModes: { en: '⚔ Play Campaign & Modes', ar: '⚔ العب الحملة والأطوار' },
  heroHall: { en: '🛡 Hero Hall', ar: '🛡 قاعة الأبطال' },
  talentsShop: { en: '★ Talents & Shop', ar: '★ المواهب والمتجر' },
  profileAch: { en: '📊 Profile', ar: '📊 الملف' },
  codex: { en: '📖 Codex', ar: '📖 الموسوعة' },
  settings: { en: '⚙ Settings', ar: '⚙ الإعدادات' },
  downloadApk: { en: '📱 Download Android APK (Offline)', ar: '📱 تحميل APK أندرويد (أوفلاين)' },
  fighting: { en: 'Fighting...', ar: 'جاري القتال...' },
  startW1: { en: 'Start Wave 1', ar: 'ابدأ الموجة 1' },
  pausedTitle: { en: 'Match Paused — Wave', ar: 'اللعبة متوقفة — موجة' },
  resume: { en: '▶ Resume Defense', ar: '▶ كمّل الدفاع' },
  saveMatch: { en: '💾 Save Match Progress', ar: '💾 احفظ التقدم' },
  settingsAudio: { en: '⚙ Settings & Audio', ar: '⚙ الإعدادات والصوت' },
  quitMenu: { en: 'Save & Quit to Menu', ar: 'احفظ وارجع للقائمة' },
  victory: { en: '🏆 VICTORY!', ar: '🏆 انتصار!' },
  defeat: { en: 'CORE BREACHED', ar: 'تم اختراق النواة' },
  mainMenu: { en: 'Main Menu', ar: 'القائمة الرئيسية' },
  playAgain: { en: 'Play Again', ar: 'العب مرة ثانية' },
  continueEndless: { en: '∞ Continue Endless', ar: '∞ كمّل طور اللانهائي' },
  inspectHint: {
    en: 'Tap any placed Tower, Hero, Enemy, or Obstacle on the battlefield to inspect upgrades, Ascendancy, cross-paths, targeting & stats.',
    ar: 'اضغط على أي برج أو بطل أو عدو أو صخرة في الخريطة عشان تشوف تفاصيله والترقيات والتسامي.'
  },
  guideControls: {
    en: 'Drag a tower from the shop onto the field and let go to build it. It floats above your finger so you can always see the spot. Or tap a card, slide the tower into place and press Drop. Tap any tower, hero, enemy or rock to inspect it. Keyboard: 1-0 and Q-I towers, Tab target, M mute, Space wave, F speed, P/Esc pause.',
    ar: 'اسحب البرج من المتجر إلى الخريطة وارفع إصبعك لبنائه. يظهر البرج فوق إصبعك حتى ترى المكان دائماً. أو اضغط على البطاقة، حرّك البرج إلى مكانه، ثم اضغط ثبّت. اضغط على أي برج أو بطل أو عدو أو صخرة لفحصه.'
  }
};

/** Arabic for the menus and dialogs, keyed by the English text. Names and descriptions of units stay in English. */
const AR = {
  'Close': 'إغلاق', 'Done': 'تم', 'Settings': 'الإعدادات',
  'Select Battlefield': 'اختر ساحة المعركة', 'Lead Hero': 'البطل القائد', 'Game Mode': 'طور اللعب', 'Deploy Bastion': 'ابدأ المعركة',
  'All': 'الكل', 'Beginner': 'مبتدئ', 'Intermediate': 'متوسط', 'Advanced': 'متقدم', 'Expert': 'خبير',
  'Hero Hall — 8 Original Heroes': 'قاعة الأبطال — 8 أبطال أصليين', 'Selected:': 'المختار:', 'Choose Map & Deploy': 'اختر الخريطة وابدأ',
  'Talents, Unlocks & Skins': 'المواهب والمتجر والمظاهر', 'Talent Tree (30)': 'شجرة المواهب (30)', 'Unlock Shop': 'متجر الفتح', 'Cosmetics': 'المظاهر',
  'Reset All Talents (100% Refund)': 'إعادة ضبط المواهب (استرداد كامل)', 'Earn ★ from victories, bosses & challenges.': 'اكسب ★ من الانتصارات والزعماء والتحديات.',
  'MAX': 'مكتمل', 'Specialist Towers': 'أبراج متخصصة', 'Unlockable Heroes': 'أبطال للفتح', 'Advanced & Expert Maps': 'خرائط المتقدم والخبير',
  'UNLOCKED': 'مفتوح', 'EQUIPPED': 'مستخدم', 'EQUIP': 'استخدم', 'Buy': 'اشترِ',
  'Commander Profile': 'ملف القائد', 'Matches': 'المباريات', 'Victories': 'الانتصارات', 'Kills': 'القتلات', 'Bosses': 'الزعماء', 'Achievements': 'الإنجازات',
  '??? Secret': '؟؟؟ سرّي', 'Hidden challenge — experiment to discover!': 'تحدٍّ مخفي — جرّب حتى تكتشفه!', 'Recent Match History': 'آخر المباريات',
  'No matches played yet.': 'لم تلعب أي مباراة بعد.', 'Total Gold Earned:': 'مجموع الذهب:',
  'Bastion Tactical Codex': 'موسوعة باسشن', 'Damage Types:': 'أنواع الضرر:', 'Named Synergies': 'تآزرات مسماة', 'Inside:': 'بداخله:', 'Weakness:': 'نقطة الضعف:',
  'Master Volume': 'الصوت العام', 'Music Volume': 'الموسيقى', 'SFX Volume': 'المؤثرات الصوتية', 'Mute All Audio': 'كتم كل الأصوات', 'Vibration': 'الاهتزاز',
  'Damage Numbers': 'أرقام الضرر', 'Auto-Start Next Wave': 'بدء الموجة التالية تلقائياً', 'Graphics & Effects': 'الرسوميات والمؤثرات',
  'Smooth 120 Hz Display': 'شاشة سلسة 120 هرتز', 'Off saves battery': 'إيقافها يوفّر البطارية', 'Screen Rotation': 'اتجاه الشاشة', 'Follow Phone': 'حسب الهاتف', 'Landscape': 'أفقي', 'Portrait': 'عمودي',
  'Low (Best Battery)': 'منخفض (أفضل للبطارية)', 'Medium': 'متوسط', 'High': 'عالٍ',
  'Unlock-All Sandbox Mode': 'وضع التجربة (فتح الكل)', 'Test all 18 towers, 8 heroes & 12 maps anytime': 'جرّب كل الأبراج والأبطال والخرائط في أي وقت',
  'Reset All Save Data': 'مسح كل البيانات', 'Tap again to erase everything': 'اضغط مرة ثانية لمسح كل شيء', 'Back to Game': 'العودة للعبة'
};
export function loc(lang, en) { return lang === 'ar' ? (AR[en] || en) : en; }
