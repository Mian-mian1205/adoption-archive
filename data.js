// ============================================================
// 網站資料（目前全部是「假資料」，之後換成勉勉的正式設定）
// 小馬資料在 data/ponies.json，建議用網站的管理模式新增、編輯。
// 編號規則：年月日＋當天第幾隻，例如 2026121501＝2026/12/15 的第 1 隻
// ============================================================

window.SITE = {
  name: '小馬收藏冊',            // 暫定名稱，之後換正式的
  nameEn: 'The Pony Folio',
  tagline: '原創小馬 · 個體認領圖鑑',
  taglineEn: 'Original Ponies · Adoption Catalogue',
  contact: [
    { type: 'Discord', value: 'mianmian_sample' },
    { type: 'Instagram', value: '@mianmian.sample' }
  ],
  currency: 'NT$',
  watermark: 'SAMPLE',
  // GitHub 存檔設定：網站放上 GitHub 後填入帳號與倉庫名稱
  github: { owner: 'Mian-mian1205', repo: 'adoption-archive', branch: 'main' }
};

// 物種與種族
window.SPECIES = {
  name: '原創小馬',
  nameEn: 'Original Ponies',
  intro: '這裡收錄我設計的原創小馬。每一隻都有自己的種族、毛色與個性，編號就是牠誕生的日子。找到喜歡的孩子，就把編號私訊給我吧。',
  introEn: 'A collection of original ponies I designed. Each one has its own race, colouring and personality, and its number is the day it was born. Found one you love? Just message me its number.',
  // color：種族代表色（深一點，米色紙上才看得清楚）；icon：圖示代碼（在 index.html 的 symbol）
  races: {
    earth:      { name: '陸馬',   en: 'Earth Pony',  icon: 'shoe',    color: '#8a6a45', desc: '沒有角也沒有翅膀，力氣大、踏實可靠，和土地與植物特別親近。', descEn: 'No horn and no wings. Strong, steady and especially close to the land and plants.' },
    pegasus:    { name: '天馬',   en: 'Pegasus',     icon: 'feather', color: '#5b7386', desc: '背上長著羽翼，能飛上天空、踩在雲上。', descEn: 'Feathered wings let them fly through the sky and walk on clouds.' },
    unicorn:    { name: '獨角獸', en: 'Unicorn',     icon: 'horn',    color: '#85729a', desc: '額前有一支角，可以透過角施展魔法。', descEn: 'A single horn on the forehead channels their magic.' },
    alicorn:    { name: '天角獸', en: 'Alicorn',     icon: 'crown',   color: '#a87b2c', desc: '同時擁有角與羽翼，非常稀少。', descEn: 'Both a horn and wings. Very rare.' },
    bat:        { name: '蝙蝠馬', en: 'Bat Pony',    icon: 'batwing', color: '#4f4a63', desc: '蝠翼、尖耳和簇毛，習慣在夜裡活動。', descEn: 'Leathery wings, pointed ears and ear tufts. Most active at night.' },
    kirin:      { name: '麒麟',   en: 'Kirin',       icon: 'flame',   color: '#a5584a', desc: '有角與鱗片、蓬鬆的鬃毛和獅子般的尾巴。', descEn: 'Horns and scales, a fluffy mane and a lion-like tail.' },
    seapony:    { name: '海馬',   en: 'Seapony',     icon: 'wave',    color: '#4f7f7d', desc: '下半身是魚尾，帶著鰭與鱗，生活在海裡。', descEn: 'A fish tail with fins and scales. They live in the sea.' },
    zebra:      { name: '斑馬',   en: 'Zebra',       icon: 'stripes', color: '#3e3129', desc: '全身條紋、豎直的短鬃，熟悉草藥與古老的知識。', descEn: 'Striped all over with a short upright mane. Wise in herbs and old lore.' },
    hippogriff: { name: '鷹馬',   en: 'Hippogriff',  icon: 'beak',    color: '#857447', desc: '前半身像鷹、後半身像馬，有喙也有翅膀。', descEn: 'Eagle in front and horse behind, with a beak and wings.' },
    changeling: { name: '幻形靈', en: 'Changeling',  icon: 'bug',     color: '#5f7048', desc: '甲殼與透明蟲翅，腳上有孔洞，可以變換外形。', descEn: 'A shell-like body, clear insect wings and holey legs. They can change shape.' }
  }
};

// 販售狀態
window.STATUS = {
  available: { name: '開放認領', en: 'Available', color: '#5f7048' },
  hold:      { name: '保留中',   en: 'On Hold',   color: '#a87b2c' },
  adopted:   { name: '已認領',   en: 'Adopted',   color: '#a5584a' }
};

// 外觀特徵（畫圖用的代碼 → 顯示名稱）
window.TRAITS = {
  mane:    { short: '短鬃', long: '長直鬃', curly: '捲鬃', braid: '編辮' },
  tail:    { long: '長尾', short: '短尾', curly: '捲尾' },
  pattern: { none: '素色', socks: '白襪', spots: '斑點', star: '額星' }
};
window.TRAITS_EN = {
  mane:    { short: 'Short', long: 'Long & straight', curly: 'Curly', braid: 'Braided' },
  tail:    { long: 'Long', short: 'Short', curly: 'Curly' },
  pattern: { none: 'Solid', socks: 'Socks', spots: 'Spots', star: 'Star' }
};
// 色票名稱
window.PALETTE = [['coat', '毛色', 'Coat'], ['mane', '鬃毛', 'Mane'], ['eye', '眼睛', 'Eyes'], ['mark', '花紋', 'Marks'], ['extra', '角翅', 'Horn/Wings']];

// 個體資料放在 data/ponies.json（管理模式會直接改這個檔）
