// English and Arabic wording for the interface. Names and descriptions of units stay in English.

export function tr(lang, en, ar) {
  return lang === 'ar' ? ar : en;
}

export const TAB_LABELS = {
  build: { en: 'Build', ar: 'بناء' },
  inspect: { en: 'Inspect', ar: 'فحص' },
  stats: { en: 'Damage', ar: 'الضرر' },
  guide: { en: 'Guide', ar: 'دليل' }
};

export const UI_TEXT = {
  startW1: { en: 'Start', ar: 'ابدأ' },
  inspectHint: {
    en: 'Tap a tower, your hero, an enemy or a rock on the field to see it here.',
    ar: 'اضغط على برج أو بطلك أو عدو أو صخرة في الساحة لتراه هنا.'
  },
  guideControls: {
    en: 'Drag a tower onto the field and let go. It floats above your finger so you can see the spot. You can also tap a card, slide the tower into place and press Build. On a keyboard: 1 to 0 and Q to I pick towers, Space sends the wave, F changes speed, Tab changes aim, M mutes, P pauses.',
    ar: 'اسحب البرج إلى الساحة وارفع إصبعك. يظهر البرج فوق إصبعك لترى المكان. أو اضغط على البطاقة، حرّك البرج إلى مكانه، ثم اضغط «ابنِ».'
  }
};

const AR = {
  // Title screen
  'Your record': 'سجلّك', 'level': 'مستوى', 'Get the Android app': 'حمّل تطبيق أندرويد', 'Android app': 'تطبيق أندرويد', 'Settings': 'الإعدادات',
  'Continue': 'أكمل', 'Play': 'العب', 'Heroes': 'الأبطال', 'Workshop': 'الورشة', 'Codex': 'الموسوعة', 'Today’s challenge': 'تحدّي اليوم', 'This week’s challenge': 'تحدّي الأسبوع', 'Won': 'فزت',
  // Choosing a battle
  'Choose a battle': 'اختر المعركة', 'All': 'الكل', 'Easy': 'سهل', 'Medium': 'متوسط', 'Hard': 'صعب', 'Expert': 'خبير', 'Hero': 'البطل', 'Rules': 'القواعد', 'Start': 'ابدأ', 'Close': 'إغلاق',
  // Heroes and workshop
  'Mastery': 'الإتقان', 'Unlock': 'افتح', 'Talents': 'المواهب', 'Shop': 'المتجر', 'Colours': 'الألوان',
  'Offensive': 'هجوم', 'Defensive': 'دفاع', 'Economic': 'اقتصاد', 'Support': 'دعم', 'Tactical': 'تكتيك',
  'Learn': 'تعلّم', 'Fully learned': 'مكتمل', 'Reset talents': 'أعد ضبط المواهب', 'Win battles and beat bosses to earn cores.': 'اكسب النوى بالفوز بالمعارك وهزيمة الزعماء.',
  'Towers': 'الأبراج', 'Battlefields': 'الساحات', 'In use': 'مستخدم', 'Owned': 'لديك', 'Shots and rings on the field take these colours.': 'تأخذ الطلقات والحلقات في الساحة هذه الألوان.',
  // Record
  'Battles': 'المعارك', 'Best wave': 'أفضل موجة', 'Kills': 'القتلات', 'Bosses': 'الزعماء', 'A secret': 'سرّ', 'You will know it when you find it.': 'ستعرفه حين تجده.', 'Last battles': 'آخر المعارك', 'Nothing here yet. Go and hold the gate.': 'لا شيء هنا بعد. اذهب واحمِ البوابة.',
  // Codex and inspector
  'Enemies': 'الأعداء', 'gold': 'ذهب', 'Gold': 'الذهب', 'Works well with': 'يعمل جيداً مع', 'Flies': 'يطير', 'Stealth': 'متخفٍّ', 'Mini-boss': 'زعيم صغير', 'Boss': 'زعيم', 'Health': 'الصحة', 'Speed': 'السرعة', 'Armor': 'الدرع', 'Layers': 'الطبقات', 'Inside': 'بداخله', 'Wave': 'الموجة', 'Shield': 'الدرع الطاقي', 'Shell': 'القشرة', 'Weak to': 'ضعيف أمام',
  'Revealed': 'مكشوف', 'Frozen': 'متجمّد', 'Chilled': 'مبرَّد', 'Burning': 'يحترق', 'Poisoned': 'مسموم', 'Stunned': 'مشلول', 'Weakened': 'مُضعَف', 'Immune to': 'منيع ضد', 'Takes': 'يتلقى', 'damage': 'من الضرر', 'guards against': 'يحتمي من',
  'Clear': 'أزِل', 'Damage': 'الضرر', 'Shots a second': 'طلقات/ثانية', 'Range': 'المدى', 'Whole map': 'الساحة كلها', 'Sell': 'بِع', 'Empty the vault': 'أفرغ الخزنة', 'Ascend': 'تسامٍ',
  'on high ground': 'على مرتفع', 'sees stealth': 'يرى المتخفّين', 'cannot be jammed': 'لا يُشوَّش', 'Paired:': 'مقترن:', 'Damage done:': 'الضرر:',
  'First': 'الأول', 'Last': 'الأخير', 'Strong': 'الأقوى', 'Weak': 'الأضعف', 'Near': 'الأقرب', 'Threat': 'الأخطر', 'Banned': 'ممنوع', 'Free': 'مجاناً',
  // Side panel
  'Damage done': 'الضرر', 'By type': 'حسب النوع', 'Relics': 'الآثار', 'Synergies': 'التآزر', 'Nothing yet. Build a tower and send a wave.': 'لا شيء بعد. ابنِ برجاً وأرسل موجة.', 'You choose your first relic after wave 3, then one every 10 waves.': 'تختار أول أثر بعد الموجة 3، ثم واحداً كل 10 موجات.', 'Some towers help each other when they stand close. The codex says which.': 'بعض الأبراج يساعد بعضها إن تقاربت. تجدها في الموسوعة.',
  // Boards
  'Coming up': 'القادم', 'Air': 'طيران', 'Regen': 'شفاء', 'Jammer': 'تشويش', 'Keep one relic': 'احتفظ بأثر واحد', 'Later': 'لاحقاً', 'Paused': 'متوقفة', 'Resume': 'تابع', 'Save': 'احفظ', 'Save and leave': 'احفظ واخرج',
  'The gate holds': 'صمدت البوابة', 'The core is lost': 'سقطت النواة', 'Experience': 'الخبرة', 'Cores': 'النوى', 'What did the work': 'من أنجز العمل', 'Main menu': 'القائمة', 'Keep going': 'واصل', 'Play again': 'العب مجدداً',
  // Settings
  'Volume': 'الصوت', 'Music': 'الموسيقى', 'Effects': 'المؤثرات', 'Mute': 'كتم', 'Vibration': 'الاهتزاز', 'Damage numbers': 'أرقام الضرر', 'Next wave starts by itself': 'تبدأ الموجة التالية وحدها', 'Graphics': 'الرسوميات', 'Low, saves battery': 'منخفض، يوفّر البطارية', 'High': 'عالٍ',
  'Screen rotation': 'اتجاه الشاشة', 'Follow phone': 'حسب الهاتف', 'Sideways': 'أفقي', 'Upright': 'عمودي', '120 Hz display': 'شاشة 120 هرتز', 'Off saves battery': 'إيقافها يوفّر البطارية', 'Sandbox': 'وضع التجربة', 'Try every tower, hero and map without unlocking them': 'جرّب كل الأبراج والأبطال والساحات دون فتحها',
  'Erase progress': 'امسح التقدّم', 'Tap again to erase': 'اضغط ثانية للمسح', 'Back to the battle': 'عُد إلى المعركة', 'Done': 'تم'
};

/** Arabic for a phrase that is written in English in the code; anything unknown stays as it is. */
export function loc(lang, en) { return lang === 'ar' ? (AR[en] || en) : en; }
