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
  eyebrow: { en: 'Wardens of Solaria • v3.0 Masterwork Edition', ar: 'حُرّاس سولاريا • الإصدار 3.0 الكامل' },
  subtitle: {
    en: 'Command 18 original towers with 270 cross-path upgrades, Sunforge Ascendancy I–III, 12 Bastion Relics, 8 leveling heroes, 12 interactive battlefields, and 5 multi-phase bosses against the Hollow Swarm.',
    ar: 'قُد 18 برجاً أصلياً مع 270 ترقية متفرعة، وترقية التسامي I–III، و12 أثر باسشن، و8 أبطال متطورين، و12 خريطة تفاعلية، و5 زعماء متعددي المراحل.'
  },
  continueMatch: { en: '▶ Continue Saved Match', ar: '▶ كمّل المباراة المحفوظة' },
  playModes: { en: '⚔ Play Campaign & Modes', ar: '⚔ العب الحملة والأطوار' },
  heroHall: { en: '🛡 Hero Hall', ar: '🛡 قاعة الأبطال' },
  talentsShop: { en: '★ Talents, Unlocks & Skins', ar: '★ المواهب والمتجر والمظاهر' },
  profileAch: { en: '📊 Profile & Achievements', ar: '📊 الملف والإنجازات' },
  codex: { en: '📖 Tower & Enemy Codex', ar: '📖 موسوعة الأبراج والأعداء' },
  settings: { en: '⚙ Settings & Sandbox', ar: '⚙ الإعدادات والتجربة' },
  downloadApk: { en: '📱 Download Android APK (Offline)', ar: '📱 تحميل APK أندرويد (أوفلاين)' },
  fighting: { en: 'Fighting...', ar: 'جاري القتال...' },
  startW1: { en: '▶ Start W1', ar: '▶ ابدأ م1' },
  pausedTitle: { en: 'Match Paused — Wave', ar: 'اللعبة متوقفة — موجة' },
  resume: { en: '▶ Resume Defense', ar: '▶ كمّل الدفاع' },
  saveMatch: { en: '💾 Save Match Progress', ar: '💾 احفظ التقدم' },
  settingsAudio: { en: '⚙ Settings & Audio', ar: '⚙ الإعدادات والصوت' },
  quitMenu: { en: '⌂ Quit to Main Menu', ar: '⌂ رجوع للقائمة الرئيسية' },
  victory: { en: '🏆 VICTORY!', ar: '🏆 انتصار!' },
  defeat: { en: '✕ CORE BREACHED', ar: '✕ تم اختراق النواة' },
  mainMenu: { en: '⌂ Main Menu', ar: '⌂ القائمة الرئيسية' },
  playAgain: { en: '↻ Play Again', ar: '↻ العب مرة ثانية' },
  continueEndless: { en: '∞ Continue Endless', ar: '∞ كمّل طور اللانهائي' },
  inspectHint: {
    en: 'Tap any placed Tower, Hero, Enemy, or Obstacle on the battlefield to inspect upgrades, Ascendancy, cross-paths, targeting & stats.',
    ar: 'اضغط على أي برج أو بطل أو عدو أو صخرة في الخريطة عشان تشوف تفاصيله والترقيات والتسامي.'
  },
  guideControls: {
    en: 'Tap/Click Tower → Place (Drop on touch) • Tap any Enemy to inspect • Hotkeys 1-0, Q/W/E/R/T/Y/U/I • Tab Cycle Target • M Mute • Space Send Wave • F Speed • P/Esc Pause',
    ar: 'اضغط على البرج ← ضعه على الخريطة (Drop باللمس) • اضغط على أي عدو لفحصه • M كتم الصوت • Tab تغيير الاستهداف • Space الموجة التالية • F السرعة • P/Esc إيقاف'
  }
};
