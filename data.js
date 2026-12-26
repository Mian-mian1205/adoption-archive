// ============================================================
// 網站設定：名稱、聯絡方式、領養規則、種族等（網站名稱還是暫定）
// 小馬資料在 data/ponies.json，建議用網站的管理模式新增、編輯。
// 編號規則：年月日＋當天第幾隻，例如 2026121501＝2026/12/15 的第 1 隻
// ============================================================

window.SITE = {
  name: '小馬收藏冊',            // 暫定名稱，之後換正式的
  nameEn: 'The Pony Folio',
  tagline: '原創小馬 · 個體認領圖鑑',
  taglineEn: 'Original Ponies · Adoption Catalogue',
  artist: 'Mian Mian',          // 規則裡「註明設計者」用的名字
  contact: [
    { type: 'Facebook', value: 'Mian Mian', url: 'https://www.facebook.com/mian.mian.459393/' },
    { type: 'Instagram', value: '@mian_mian1205', url: 'https://www.instagram.com/mian_mian1205/' }
  ],
  // 委託資訊：填上網址後，認領方式下面會出現「委託資訊」連結（留空就不顯示）
  commission: { url: 'https://clair24552015.wixsite.com/mysite' },
  currency: 'NT$',
  watermark: 'SAMPLE',          // 示意剪影和「之後上傳」的圖都會印上這段字（已上傳的圖不會跟著改）
  url: 'https://mian-mian1205.github.io/adoption-archive/',   // 網站網址，分享預覽圖要用完整網址（最後要有 /）
  // GitHub 存檔設定：網站放上 GitHub 後填入帳號與倉庫名稱
  github: { owner: 'Mian-mian1205', repo: 'adoption-archive', branch: 'main' }
};

// 領養規則（認領方式下面的「領養規則」卷軸）：每段一個標題，每條 [中文, 英文]
window.RULES = {
  updated: '2026 / 12 / 17',
  intro: ['認領前請先讀完這份規則。私訊認領、出價或付款，即表示你已閱讀並同意以下內容。',
          'Please read these terms before adopting. Messaging to adopt, bidding or paying means you have read and agree to them.'],
  sections: [
    { t: '認領方式', en: 'How It Works', items: [
      ['定價：私訊編號給我，先確認者先得。',
       'Fixed price: message me the number. First confirmed, first served.'],
      ['競標：在競標貼文留言出價。起標價、每標金額與買斷價依每隻標示，加價須為每標金額或其倍數。',
       'Auction: bid in the comments of the auction post. The starting bid, increment and autobuy price are listed for each pony. Raise by the increment or a multiple of it.'],
      ['競標同時在 Facebook 和 Instagram 進行。',
       'Running simultaneously on Facebook and Instagram.'],
      ['請勿刪除或編輯出價留言，刪除的出價視為棄標。',
       'Please do not delete or edit your bid. A deleted bid counts as withdrawn.'],
      ['競標於最後一次出價後 48 小時結束；有人出買斷價即立即結標。',
       'Each auction ends 48 hours after the last bid, or right away when someone takes the AB (autobuy).'],
      ['網站上的預計結標時間僅供參考，有新的出價會往後延，實際以貼文為準。',
       'The expected end time on this site is only a guide. New bids push it back, so please check the post.'],
      ['得標後請在 48 小時內付款，逾時將改由下一位出價者認領。',
       'Winners please pay within 48 hours. Otherwise the pony goes to the next highest bidder.']
    ]},
    { t: '付款與交付', en: 'Payment & Delivery', items: [
      ['付款方式：國內銀行轉帳；國外 PayPal 或 Ko-fi。', 'Payment via PayPal or Ko-fi (bank transfer within Taiwan).'],
      ['確認收款後，交付無浮水印的高解析 PNG 檔，去背版與簡易背景版各一張，並在目錄登記為已認領。',
       'Once payment is confirmed, you receive full-resolution PNG files without watermark, one transparent and one with a simple background, and the pony is marked as adopted.'],
      ['色票編號可以在網站上每隻小馬的詳情頁查看。',
       'Colour codes for each pony are listed on its page on this site.'],
      ['檔案送出後恕不退款。', 'No refunds after the files have been sent.']
    ]},
    { t: '使用與授權', en: 'Usage & Rights', items: [
      ['可當空殼設：名字、故事背景、個性都由你自由設定。',
       'Feel free to create their name, backstory, personality, and more!'],
      ['首次公開發布角色時，請註明設計者勉勉。',
       'The first time you post the character publicly, please credit Mian Mian as the designer.'],
      ['可以小幅調整外觀、顏色，請保留角色的主要特徵。',
       'Small changes to the look or colours are fine. Please keep the main features of the design.'],
      ['商用（販售周邊、營利作品等）價格 ×1.5，請在認領時告知。',
       'Commercial use (merch, paid projects, etc.) ×1.5. Please tell me when you adopt.'],
      ['禁止用於 AI 訓練、AI 生成或 NFT。', 'No AI training, AI generation or NFTs.']
    ]},
    { t: '轉售與轉讓', en: 'Resale & Transfer', items: [
      ['僅限買斷者可轉售角色，轉售價格請勿高於原價（另外加購的繪圖不在此限）。',
       'Only AB owners may resell, and not above the original price (extra artwork aside).']
    ]},
    { t: '買斷福利', en: 'AB Owner Perks', items: [
      ['贈送一張此角色的半身上色塗鴉。', 'Includes one free colored half-body sketch of this character.'],
      ['日後委託我繪製此角色，永久享有 8 折優惠。', 'Future commissions of this character will always receive a 20% discount.']
    ]}
  ]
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
    pegasus:    { name: '天馬',   en: 'Pegasus',     icon: 'feather', color: '#5b7386', desc: '背上長著羽翼，能飛上天空、踩在雲上，還能操控天氣。', descEn: 'Feathered wings let them fly through the sky and walk on clouds. They can control the weather too.' },
    unicorn:    { name: '獨角獸', en: 'Unicorn',     icon: 'horn',    color: '#85729a', desc: '額前有一支角，可以透過角施展魔法。', descEn: 'A single horn on the forehead channels their magic.' },
    alicorn:    { name: '天角獸', en: 'Alicorn',     icon: 'crown',   color: '#a87b2c', desc: '同時擁有角、羽翼和陸馬般的力量，非常稀少。', descEn: 'A horn, wings and the strength of an earth pony. Very rare.' },
    bat:        { name: '蝙蝠馬', en: 'Bat Pony',    icon: 'batwing', color: '#4f4a63', desc: '有蝠翼和尖耳，習慣在夜裡活動。', descEn: 'Leathery wings and pointed ears. Most active at night.' },
    kirin:      { name: '麒麟',   en: 'Kirin',       icon: 'flame',   color: '#a5584a', desc: '有角與鱗片、蓬鬆的鬃毛和獅子般的尾巴，極度憤怒時全身會燃起火焰。', descEn: 'Horns and scales, a fluffy mane and a lion-like tail. Extreme anger sets their whole body ablaze.' },
    seapony:    { name: '海馬',   en: 'Seapony',     icon: 'wave',    color: '#4f7f7d', desc: '下半身是魚尾，帶著鰭與鱗，生活在海裡。', descEn: 'A fish tail with fins and scales. They live in the sea.' },
    zebra:      { name: '斑馬',   en: 'Zebra',       icon: 'stripes', color: '#3e3129', desc: '身體遍布條紋，熟悉草藥與古老的知識。', descEn: 'Striped all over. Wise in herbs and old lore.' },
    hippogriff: { name: '鷹馬',   en: 'Hippogriff',  icon: 'beak',    color: '#857447', desc: '前半身像鷹、後半身像馬，有喙也有翅膀，有些能變身成海馬。', descEn: 'Eagle in front and horse behind, with a beak and wings. Some can turn into seaponies.' },
    changeling: { name: '幻形靈', en: 'Changeling',  icon: 'bug',     color: '#5f7048', desc: '可以變換外形。蛻變前是黑色甲殼、四肢有孔洞；蛻變後孔洞消失，全身色彩鮮豔。', descEn: 'They can change shape. Before metamorphosis: a black shell and holes in the legs. After: no holes, and bright, vivid colours.' },
    special:    { name: '混種馬/特殊種', en: 'Hybrid / Special', icon: 'spark', color: '#9a5b78', desc: '混合其他生物的特徵，或不屬於以上任何種族的特別孩子。', descEn: 'Ponies that mix in traits from other creatures, or don’t fit any race above.' }
  }
};

// 販售狀態
window.STATUS = {
  available: { name: '開放認領', en: 'Available', color: '#5f7048' },
  hold:      { name: '保留中',   en: 'On Hold',   color: '#a87b2c' },
  adopted:   { name: '已認領',   en: 'Adopted',   color: '#a5584a' },
  // 籌備中＝首頁的預告卡，不算進收錄數，也不會出現在目錄
  upcoming:  { name: '籌備中',   en: 'Coming Soon', color: '#8a6a45' }
};

// 販售方式：定價直接認領，或競標（起標價 start、每標 step、買斷價＝price、競標貼文 post）
window.SALE = {
  fixed:   { name: '定價', en: 'Fixed price', color: '#5e5246' },
  auction: { name: '競標', en: 'Auction',     color: '#85729a' }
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
