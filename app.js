(function () {
  const S = window.SITE, SP = window.SPECIES, RC = SP.races, ST = window.STATUS, T = window.TRAITS;
  // 編號＝年月日＋當天第幾隻，收錄日期直接從編號算出
  const withDate = s => ({ ...s, date: `${s.id.slice(0, 4)}-${s.id.slice(4, 6)}-${s.id.slice(6, 8)}` });
  let list = [], soon = [];   // soon＝籌備中的預告，不算進收錄數、不進目錄
  const setRows = rows => { const all = rows.map(withDate); list = all.filter(s => s.status !== 'upcoming'); soon = all.filter(s => s.status === 'upcoming'); };
  const $ = (q, el = document) => el.querySelector(q);
  const page = $('#page');
  const filters = { race: new Set(), status: new Set(), sale: new Set(), fav: false, q: '', sort: 'new' };
  const byNew = (a, b) => b.id.localeCompare(a.id);
  let openList = [], openIndex = 0;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n, cls = '') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;
  const orn = (cls = '') => `<span class="orn ${cls}" aria-hidden="true"><svg viewBox="0 0 120 16"><use href="#i-orn"/></svg></span>`;
  // 幣別：每隻小馬可以設 currency:'USD'（IG 美金競標），沒設就是網站預設的台幣
  const curOf = s => s && s.currency === 'USD' ? 'US$' : S.currency;
  const money = (n, s) => `${curOf(s)} ${(+n || 0).toLocaleString('en-US')}`;
  const USD_TWD = 32;   // 只用在「依價格排序」時把美金換算成台幣比大小
  // 販售方式：競標的顯示起標價，定價的顯示價格
  const SL = window.SALE;
  const isAuc = s => s.sale === 'auction';
  const shownPrice = s => (isAuc(s) ? (s.start || 0) : s.price) * (s.currency === 'USD' ? USD_TWD : 1);
  const priceTag = s => isAuc(s) ? `<small>${tx('起標', 'From')}</small> ${money(s.start, s)}` : money(s.price, s);
  // 預計結標時間：存成 2026-12-20T21:00，顯示成 12/20 21:00
  const endsParts = v => { const [d, t = ''] = String(v).split('T'), [y, m, dd] = d.split('-'); return { y, m: +m, d: +dd, t }; };
  const endsShort = v => { const e = endsParts(v); return `${e.m}/${e.d}`; };
  const endsLong = v => { const e = endsParts(v); return `${e.y} / ${e.m} / ${e.d}${e.t ? ' ' + e.t : ''}`; };
  const endsPast = v => new Date(v) < new Date();
  const showEnds = s => isAuc(s) && s.status === 'available' && s.ends;
  // 認領紀錄：已認領的顯示新主人帳號（有網址就能點）
  // 定價小馬的購買連結（VGen 等）：按鈕上顯示網站名稱
  const shopName = u => { try { const h = new URL(u).hostname.replace(/^www\./, ''); return /vgen\.co$/.test(h) ? 'VGen' : /ko-fi\.com$/.test(h) ? 'Ko-fi' : h; } catch { return tx('購買頁面', 'shop page'); } };
  const ownerTag = s => !s.owner ? '' : s.ownerUrl
    ? `<a href="${esc(s.ownerUrl)}" target="_blank" rel="noopener">${esc(s.owner)}</a>` : esc(s.owner);
  const copyText = text => navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject();
  const fresh = {};   // 剛上傳、GitHub 還沒更新好的圖片，先用本機預覽
  // 主頁照的範圍：x、y＝畫面對準圖片的哪個位置（0～100%，50 是正中間），z＝放大倍數（至少 1）
  // 只在圖片範圍內移動、只能放大，所以畫框永遠剛好被圖片填滿，不會露出空白或切邊
  const cropOf = c => ({ x: Math.min(100, Math.max(0, c && c.x != null ? +c.x : 50)), y: Math.min(100, Math.max(0, c && c.y != null ? +c.y : 50)), z: Math.max(1, (c && +c.z) || 1) });
  const cropCss = c => { if (!c) return ''; const { x, y, z } = cropOf(c); return `object-position:${x}% ${y}%;transform-origin:${x}% ${y}%;transform:scale(${z})`; };
  const art = (s, wm) => s.image
    ? `<img src="${esc(fresh[s.image] || s.image)}" alt="${esc(s.id)}" loading="lazy" style="${cropCss(s.crop)}">`
    : drawCreature(s, { watermark: wm ? S.watermark : '' });
  // ---- 中／英切換：小馬名字和區塊標題兩種語言並列，其他文字跟著切換（2026-12-21 使用者確認） ----
  // 第一次來的訪客看瀏覽器的語言設定：有中文就顯示中文，沒有就顯示英文；手動切換過就記住那個選擇
  const LANG_KEY = 'ponyfolio-lang';
  const savedLang = localStorage.getItem(LANG_KEY);
  let lang = savedLang === 'en' || savedLang === 'zh' ? savedLang
    : (navigator.languages || [navigator.language || 'zh']).some(l => /^zh/i.test(l)) ? 'zh' : 'en';
  const tx = (zh, en) => lang === 'en' ? en : zh;
  // 並列時的另一種語言，放在下面當小字
  const altText = (zh, en, cls) => { const t = tx(en, zh); return t ? `<span class="alt ${cls}" lang="${tx('en', 'zh-Hant')}">${tieX(esc(t))}</span>` : ''; };
  // 長名字換行時「×」留在行尾，不跑到下一行開頭
  const tieX = t => t.replace(/ × /g, '\u00a0× ');
  const TE = window.TRAITS_EN;
  const stName = k => tx(ST[k].name, ST[k].en);
  const rName = v => tx(v.name, v.en);
  const tr = (g, k) => tx(T[g][k], TE[g][k]);
  const unnamed = () => tx('未命名', 'Unnamed');
  // 小馬的名字、備註：英文版用英文欄位（沒填就當作沒有）
  const pName = s => tx(s.name, s.nameEn) || '';
  const nameAlt = s => pName(s) ? altText(s.name, s.nameEn, 'name-alt') : '';
  const pNote = s => tx(s.note, s.noteEn) || '';

  // ---- 收藏愛心：只記在訪客自己的瀏覽器，網站主人看不到誰收藏了什麼 ----
  const FAV_KEY = 'ponyfolio-favs';
  const favs = new Set((() => { try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; } catch { return []; } })());
  const favCount = () => list.filter(s => favs.has(s.id)).length;
  const favLabel = s => favs.has(s.id) ? tx('取消收藏', 'Remove from favourites') : tx('加入收藏', 'Add to favourites');
  function toggleFav(s) {
    const on = !favs.has(s.id);
    on ? favs.add(s.id) : favs.delete(s.id);
    sfx(on ? 'ding' : 'undo');
    try { localStorage.setItem(FAV_KEY, JSON.stringify([...favs])); } catch { /* 瀏覽器不給存就只在這次有效 */ }
    document.querySelectorAll(`[data-fav="${s.id}"]`).forEach(b => {
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      const t = b.querySelector('span'); if (t) t.textContent = on ? tx('已收藏', 'Saved') : tx('收藏', 'Save');
      else { b.setAttribute('aria-label', `${favLabel(s)} ${pName(s) || s.id}`); b.title = favLabel(s); }
    });
    const n = $('#favN'); if (n) n.textContent = favCount();
    if (filters.fav && $('#grid')) drawGrid();
    toast(on ? tx('已收藏，在個體目錄可以只看收藏', 'Saved. Find it under favourites in the catalogue') : tx('已取消收藏', 'Removed from favourites'));
  }

  const seal = st => `<span class="seal" style="--stc:${ST[st].color}"><span>${stName(st)}</span></span>`;
  // 混種：顏色和圖示用第一個種族，名稱全部列出
  const rcOf = s => RC[s.races[0]];
  const raceZh = s => s.races.map(r => RC[r].name).join(' × ');
  const raceEn = s => s.races.map(r => RC[r].en).join(' × ');
  const raceName = s => tx(raceZh(s), raceEn(s));
  // 搜尋兩種語言都找得到
  const traitText = s => [T.mane[s.traits.mane], T.tail[s.traits.tail], T.pattern[s.traits.pattern],
    TE.mane[s.traits.mane], TE.tail[s.traits.tail], TE.pattern[s.traits.pattern]].join(' ');
  const acc = s => `--accent:${(rcOf(s) || RC.earth).color}`;

  // ---- 拼貼素材 ----
  // [素材, 位置, 寬, 角度, 類別]：bk＝壓在區塊後面、flat＝墨印不加陰影、m-hide＝手機隱藏
  // 擺放原則（2026-12-18 使用者確認）：
  //  - 所有小物都放在區塊外面的左右空白處，不壓在區塊（大框）的邊上
  //  - 空白處放不下（視窗太窄）就不顯示，見 fitDeco()
  //  - 動植物在同一頁只出現一次（首頁、目錄頁各算一頁）
  // 每項：[素材, 左 L／右 R, 離區塊上緣多遠, 寬, 角度]
  // 素材（2026-12-19 使用者確認）：舊的只留迴紋針 pclip-gold、長尾夾 binder-dark、星星 star-a，其他都用使用者新給的（img/cut）
  // 兩種牛皮紙吊牌（方形 tag-rect、尖頭 tag-point）不當旁邊的裝飾，圖檔先保留以後可能會用
  const DECO = {
    frontis: [
      ['pansy', 'L', '30px', 84, -12],
      ['star-a', 'L', '62%', 40, -8],
      ['wax-red', 'R', '40px', 62, -10],
      ['postmark-ink', 'R', '55%', 104, -8],
    ],
    recent: [
      ['butterfly', 'L', '60%', 72, 10],
      ['doily', 'R', '20px', 88, 0],
      ['binder-dark', 'R', '68%', 52, 12],
    ],
    subs: [
      ['bow-script', 'L', '30px', 82, -10],
      ['star-paper', 'L', '62%', 60, 8],
      ['postmark-paper', 'R', '40px', 96, -6],
      ['clip-blue', 'R', '70%', 60, -8],
    ],
    adopt: [
      ['bouquet-tape', 'L', '20px', 92, -10],
      ['blossoms', 'R', '30%', 92, 12],
    ],
    catalog: [
      ['pansy', 'L', '30px', 80, -12],
      ['star-a', 'L', '52%', 40, -6],
      ['bow-script', 'L', '76%', 80, -10],
      ['wax-red', 'R', '40px', 60, 10],
      ['postmark-paper', 'R', '20%', 92, 6],
      ['butterfly', 'R', '44%', 70, -8],
      ['binder-dark', 'R', '70%', 52, 12],
    ],
    folio: [],
  };
  const DECO_GAP = 34;   // 小物和區塊之間至少留多少空隙（px）
  // 素材來源：邊紙 img/paper、小物和花草 img/cut（都是使用者 2026-12-19 給的素材去背），保留的舊小物在 img/deco

  // 四周的拼貼邊紙（使用者 2026-12-19 給的素材，img/paper）：[高寬比, 哪裡是實心的紙（20×20 格，每格 1 位元，16 進位）]
  const PAPER = {
    'stamp-letter': [1.001, '000007fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe00000'],
    'news-collage': [1.163, '000000100007c000fe000ff801ff803ffc03ffe07fff07fff87fffc3fffe3fffe1fffe0fff80ff8003f8000f8000f8000000'],
    'grid-sheet': [0.665, '000003fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe00000'],
    'coffee-letter': [1.348, 'ffffeffff0fffe0fffc0fff80fff80ffe00ffc00ff800ff800ff000fe000fc000fc000f0000f0000e0000c0000c000000000'],
    'letter-johnson': [1.049, '003e03ffe0ffff0ffff0ffff0ffff0ffff8ffff8ffff8ffff8ffff8ffff8ffff8ffff8ffff8ffffcffffeffffeffffe00000'],
    'type-wave': [0.697, '00000003c063ffc7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7ff82702004000000000'],
    'lorem-aged': [1.063, 'ffffcffffcffff0ffff0fffe0fffc0fff00ffc00ffc00ff800ff800ff800ff800ff800ff000fc000f0000e0000c000000000'],
    'grid-kraft': [0.423, '000007fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffe7fffc7fffc7fffc7fff800000'],
    'script-shard': [0.602, '0000000000000060000e0000e000fe00ffe03ffe07ffe0fffe1fffe7fffe3fffe05ffe01ffe003fe003fe001fc000fc00000'],
    'news-band': [0.413, '00000100003c0003e0003f8003fc003fe003ff003ffc03fff03fffe3ffff3ffff7ffff7ffff7ffff7ffff7ffff7ffff441fc'],
    'letter-torn': [1.531, '000007fff87fff07ffe07ffc07fe007fc007fc007f80079000700007800078000780007c0007c0007e0007e0007600000000'],
    'script-band': [0.478, '00000001fe00ffe7fffeffffeffffeffffeffffeffffeffffefffffffffffffffffffffffff003ff001ff000ff0007f00000'],
    'news-point': [0.529, '00000c0000c0000d8000ffe00fff00fffc0ffff0ffffeffffeffffcffff0fffe0fffc0ffe00ff000fe000f0000c000000000'],
    'grid-strip': [0.346, '000000707e7fffeffffeffffe7fffe7fffe7fffe7fffe7fffc7fffc7fffc7fffc7fff87fff87fff87fff87fff07c30000000'],
    'script-top': [0.664, '000007dff83fff81fff81fffc0fffc0fffc07ffc07ffc07ffc03ffc01ffc00ffc007fc003fc003fc001fc000fe000fe00000'],
    'floral-strip': [1.001, '00000000070000f0003e0003c0007c000fc001f8037f00ffe00ffc01fe001fc001f8003e0007800070000f0000a000000000'],
  };
  const MASK = {};
  for (const [n, [, hex]] of Object.entries(PAPER)) MASK[n] = [...hex].flatMap(h => [...parseInt(h, 16).toString(2).padStart(4, '0')].map(Number));
  const OLD_KEEP = new Set(['binder-dark', 'star-a']);
  const srcOf = n => PAPER[n] ? `img/paper/${n}.webp` : OLD_KEEP.has(n) ? `img/deco/${n}.webp` : `img/cut/${n}.webp`;
  const piece = (n, cls, style) =>
    `<img class="${cls}" src="${srcOf(n)}" alt="" aria-hidden="true" loading="lazy" decoding="async" style="${style}">`;
  const deco = key => DECO[key].map(([n, side, top, w, r]) =>
    piece(n, 'dc side side-' + side, `${side === 'L' ? 'right' : 'left'}:calc(100% + var(--push, ${DECO_GAP}px));top:${top};--w:${w}px;--r:${r}deg`)
      .replace('loading="lazy"', 'loading="eager"')).join('');
  // 小物圖片載入後才知道實際大小，載完再重新排一次位置
  document.addEventListener('load', e => { if (e.target.classList && e.target.classList.contains('dc')) rescatter(); }, true);
  // 卡片上的名字不換行：太長就把字縮小到剛好放得下（最小 10px）
  function fitNames() {
    // 卡片上的名字：太長先縮小字（最小 15px），還是放不下就換成兩行，不超出卡片
    document.querySelectorAll('.plate-name').forEach(el => {
      el.style.fontSize = ''; el.classList.remove('wrap');
      const p = el.parentElement, cs = getComputedStyle(p);
      const box = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      let fs = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > box && fs > 15) el.style.fontSize = (fs -= .5) + 'px';
      if (el.scrollWidth > box) { el.style.fontSize = ''; el.classList.add('wrap'); }
    });
  }
  // 頁面上的點 (X, Y) 有沒有落在這張紙實心的地方（把點轉回紙張自己的座標，再查格子）
  const paperAt = (p, X, Y) => {
    const a = p.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = X - p.x - p.w / 2, dy = Y - p.y - p.h / 2;
    const u = dx * c + dy * s + p.w / 2, v = -dx * s + dy * c + p.h / 2;
    if (u < 0 || v < 0 || u >= p.w || v >= p.h) return false;
    return MASK[p.n][Math.floor(v / p.h * 20) * 20 + Math.floor(u / p.w * 20)] === 1;
  };
  // 小物整個（外框四周再多 6px）底下都有紙
  const onPaper = (papers, x, y, w, h) => {
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
      const X = x - 6 + (w + 12) * i / 4, Y = y - 6 + (h + 12) * j / 4;
      if (!papers.some(p => paperAt(p, X, Y))) return false;
    }
    return true;
  };
  // 左右的小物放在最邊邊的紙上（底下整片都是紙的那段的正中間），紙不夠放不下就藏起來，不放在中間的空白處
  // 原本的高度放不下，就上下挪一點（最多 350px）找有紙、又不會壓到其他小物和花草的地方
  const DECO_SHIFT = [0, -50, 50, -100, 100, -150, 150, -200, 200, -250, 250, -300, 300, -350, 350];
  function fitDeco(papers, taken, W) {
    const sy = window.scrollY;
    document.querySelectorAll('.dc.side').forEach(el => {
      el.classList.remove('off'); el.style.removeProperty('--push'); el.style.removeProperty('--dy');
      const L = el.classList.contains('side-L');
      const s = el.closest('.sheet, .masthead, section') || el.parentElement, sr = s.getBoundingClientRect();
      const r = el.getBoundingClientRect();   // 旋轉後的外框
      const [a, b] = L ? [8, sr.left - 16 - r.width] : [sr.right + 16, W - 8 - r.width];   // 左上角可以放的範圍
      if (b < a) { el.classList.add('off'); return; }
      for (const dy of DECO_SHIFT) {
        const top = r.top + sy + dy;
        if (top < 8) continue;
        // 由外往內每 6px 試一次，找底下都是紙的最長一段，放在那段中間
        let best = null, run = null;
        for (let x = a; x <= b + .01; x += 6) {
          if (onPaper(papers, x, top, r.width, r.height)) { run = run ? [run[0], x] : [x, x]; if (!best || run[1] - run[0] > best[1] - best[0]) best = run; }
          else run = null;
        }
        if (!best) continue;
        const left = (best[0] + best[1]) / 2, box = [left, top, left + r.width, top + r.height];
        if (taken.some(([l, t, rr, bb]) => box[0] < rr + 10 && box[2] > l - 10 && box[1] < bb + 10 && box[3] > t - 10)) continue;
        const d = left - r.left;
        el.style.setProperty('--push', `${L ? DECO_GAP - d : DECO_GAP + d}px`);
        el.style.setProperty('--dy', dy + 'px');
        taken.push(box);
        return;
      }
      el.classList.add('off');
    });
  }

  // 背景：中間留底色，四周的拼貼邊紙把畫面圍一圈（2026-12-19 使用者確認），邊緣點綴幾枝花草（固定亂數，每次排法一樣）
  //  - 本來就有完整直角的紙放在四個角，直角對齊畫面的角
  //  - 其他紙把完整的那一邊朝外（可以轉 90°，不轉成上下顛倒），沿著四邊一張疊一張，中間不留縫
  //  - 網格紙細節少，放小一點；形狀不規則的紙只拿來疊在外圈上點綴
  const ASP = Object.fromEntries(Object.keys(PAPER).map(n => [n, PAPER[n][0]]));
  const GRID = new Set(['grid-sheet', 'grid-kraft', 'grid-strip']);
  // 方向編號：0 上、1 右、2 下、3 左；角：0 左上、1 右上、2 右下、3 左下
  // 四個角（依畫面左上、右上、右下、左下）：[紙, 紙本身完整的那個角]
  const CORNER_PAPERS = [['coffee-letter', 0], ['lorem-aged', 0], ['news-band', 2], ['letter-johnson', 3]];
  // 每張紙「平平的、像裁切過」的邊（2026-12-19 使用者確認：平邊只能朝畫面外，或被別張紙蓋住，不能露在裡面）
  const STRAIGHT = {
    'coffee-letter': [0, 3], 'letter-torn': [0, 3], 'lorem-aged': [0, 3], 'letter-johnson': [2, 3], 'news-band': [1],
    'news-point': [3], 'type-wave': [3], 'grid-strip': [0, 3], 'grid-kraft': [0], 'grid-sheet': [1, 3], 'script-top': [0, 1],
  };
  // 沿邊：[紙, 紙本身完整的那一邊]（沒有平邊的紙照這個方向擺）
  const EDGE_PAPERS = [
    ['stamp-letter', 3], ['grid-sheet', 3], ['letter-torn', 3], ['script-band', 1], ['type-wave', 3],
    ['grid-kraft', 0], ['letter-johnson', 2], ['script-top', 0], ['grid-strip', 0], ['coffee-letter', 3],
    ['lorem-aged', 3], ['news-band', 2],
  ];
  // 點綴：[紙, 左右, 在整頁高度的位置]
  // 剪報拼貼 news-collage 裡面的小剪報都是平邊，不當點綴（圖檔保留）
  const ACCENT_PAPERS = [['floral-strip', 1, .62]];
  // 邊紙上的花草：[素材, 寬, 左右, 在整頁高度的位置, 高寬比, 莖底部在圖片寬度的哪裡]
  // 擺放原則：莖底部是平切的，一律藏在一張邊紙底下，看起來是從紙下伸出來（不能露出切口）
  const EDGE_PLANTS = [['larkspur', 70, 0, .1, 1.94, .19], ['statice', 74, 1, .34, 1.76, .45], ['yarrow', 62, 0, .6, 1.91, .49],
    ['gypso-sprig', 96, 1, .86, 1.03, .42]];
  const bg = $('.scrapbg'), top_ = $('.scraptop'), site = $('.site');
  function scatter() {
    fitNames();
    const W = document.documentElement.clientWidth, H = site.offsetTop + site.offsetHeight + 40;
    const gut = site.getBoundingClientRect().left;
    const k = W < 700 ? .6 : W < 1100 ? .8 : W > 1700 ? 1.15 : 1;
    let s = 20261215;
    const parts = [];   // 依序疊上去的紙片和花草（後面的蓋前面的）
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const tilt = (a, b) => (rnd() < .5 ? -1 : 1) * (a + rnd() * (b - a));
    const put = (n, x, y, w, rot, cls = '') =>
      piece(n, cls, `left:${x | 0}px;top:${y | 0}px;width:${w | 0}px;transform:rotate(${rot.toFixed(1)}deg)`);
    const narrow = gut < 60;
    // 區塊外面的文字（頁首小字、頁尾）：背景紙片和花草都不要放在它們底下或旁邊（留 M 的距離）
    const sx = window.scrollX, sy = window.scrollY, txt = [], M = 60;
    const tw = document.createTreeWalker(site, NodeFilter.SHOW_TEXT);
    for (let t; (t = tw.nextNode());) {
      if (!t.textContent.trim() || t.parentElement.closest('.sheet, [hidden]')) continue;
      const rg = document.createRange(); rg.selectNodeContents(t);
      for (const q of rg.getClientRects()) if (q.width) txt.push([q.left + sx, q.top + sy, q.right + sx, q.bottom + sy]);
    }
    // 旋轉後的外框有沒有碰到文字範圍
    const clear = (x, y, w, h, rot) => {
      const a = rot * Math.PI / 180, co = Math.abs(Math.cos(a)), si = Math.abs(Math.sin(a)), cx = x + w / 2, cy = y + h / 2;
      const hw = (w * co + h * si) / 2, hh = (w * si + h * co) / 2;
      return !txt.some(([l, t, r, b]) => cx + hw > l - M && cx - hw < r + M && cy + hh > t - M && cy - hh < b + M);
    };
    const papers = [], plants = [];   // 放上去的紙片、花草（給 fitDeco 找紙的位置、避開花草）
    const place = (n, x, y, w, h, rot) => {
      if (!clear(x, y, w, h, rot) || !ASP[n]) return false;
      papers.push({ n, x, y, w, h, rot, at: parts.length }); parts.push(put(n, x, y, w, rot));
      return true;
    };
    // 外圈的寬度（從畫面邊往內伸多深）；紙的外緣再多伸出畫面一點，看起來是從畫面外延伸進來
    const band = narrow ? 16 : Math.max(70, Math.min(240, gut * .45)), over = narrow ? 8 : 28;
    const turn = (from, to) => ((to - from) % 4 + 4) % 4 * 90;   // 把紙的第 from 邊（或角）轉到畫面的第 to 邊（或角）要順時針轉幾度
    // 以「轉 90° 後看起來的大小」擺：cx, cy 是中心，th 是轉的角度
    const lay = (n, th, cx, cy, w, jit) => { const h = w * ASP[n]; return place(n, cx - w / 2, cy - h / 2, w, h, th + jit); };
    // 沿邊的紙要轉幾度：平邊不能朝上（會露在上一張紙上面）、不能朝裡面；朝下可以，因為下一張紙會蓋住
    //  - 有平邊的至少一條平邊朝外；沒有平邊的照「完整的那一邊」朝外
    //  - 有字的紙不上下顛倒，網格紙沒有字可以
    const spins = (n, s, t) => {
      const st = STRAIGHT[n] || [], ok = [0, 90, 270].concat(GRID.has(n) ? [180] : []).filter(th =>
        st.every(e => { const d = (e + th / 90) % 4; return d !== 0 && d !== (t + 2) % 4; })
        && (!st.length || st.some(e => (e + th / 90) % 4 === t)));   // 有平邊的，至少一邊要朝外
      const score = th => (st.some(e => (e + th / 90) % 4 === t) ? 2 : 0) + (th === turn(s, t) ? 1 : 0);
      return ok.sort((a, b) => score(b) - score(a));
    };
    // 紙 g 轉 th 度後朝下的平邊：沿著邊取樣（每個點取那一邊最外側的實心格），換成頁面座標；畫面外的點不用管
    const downEdge = (g, th, W) => {
      const m = MASK[g.n], a = g.rot * Math.PI / 180, co = Math.cos(a), si = Math.sin(a), pts = [];
      for (const e of STRAIGHT[g.n] || []) {
        if ((e + th / 90) % 4 !== 2) continue;
        for (let k = 1; k < 20; k += 2) {
          let u, v;
          for (let j = 0; j < 20; j++) {
            const [col, row] = e === 0 ? [k, j] : e === 1 ? [19 - j, k] : e === 2 ? [k, 19 - j] : [j, k];
            if (m[row * 20 + col] !== 1) continue;
            const q = .25 / 20;   // 那一格靠外側四分之一的位置
            [u, v] = e === 0 ? [(col + .5) / 20, row / 20 + q] : e === 1 ? [(col + 1) / 20 - q, (row + .5) / 20]
              : e === 2 ? [(col + .5) / 20, (row + 1) / 20 - q] : [col / 20 + q, (row + .5) / 20];
            break;
          }
          if (u == null) continue;
          const dx = (u - .5) * g.w, dy = (v - .5) * g.h, X = g.x + g.w / 2 + dx * co - dy * si, Y = g.y + g.h / 2 + dx * si + dy * co;
          if (X > 4 && X < W - 4) pts.push([X, Y]);
        }
      }
      return pts.length ? pts : null;
    };
    // 紙片要大塊、少重疊（2026-12-19 使用者確認：不要碎碎的小紙、不要太頻繁重疊）
    //  - 上下不另外排細條（頁首、頁尾的小字會讓它們被切成碎片），上下靠四個角收住
    //  - 兩側每張沿邊至少 0.9 倍外圈寬，下一張只蓋住前一張的一小段
    // 1. 先算四個角的大小（最後才畫，蓋在最上面）
    const corners = CORNER_PAPERS.map(([n, c], t) => {
      const th = turn(c, t), a = ASP[n], side90 = th % 180 === 90;
      const L = band * 2 + over, w = a < 1 ? L : L / a, h = w * a, vw = side90 ? h : w, vh = side90 ? w : h;   // 長邊＝L
      const cx = t === 0 || t === 3 ? vw / 2 - over : W - vw / 2 + over, cy = t < 2 ? vh / 2 - over : H - vh / 2 + over;
      return { n, th, cx, cy, w, vh };
    });
    // 2. 左右兩邊：從上面角落的紙下緣排到下面角落的紙上緣
    //  同一張紙重複用時，畫面上看起來的角度不能一樣（2026-12-19 使用者確認），所以每種「紙＋角度」只用一次；
    //  張數不夠就把每張放大（多出來的藏在畫面外），不重複用同一個角度
    const usedAng = {}, useCount = {};
    const mark = (n, th) => { (usedAng[n] = usedAng[n] || new Set()).add(th % 360); useCount[n] = (useCount[n] || 0) + 1; };
    corners.forEach(p => mark(p.n, p.th));
    // 三角形的信紙（大半在平邊那頭）放在兩側會被下一張蓋掉大半、變成碎條，只放在四個角
    const CORNER_ONLY = new Set(['letter-torn', 'coffee-letter', 'lorem-aged']);
    const STRIP = [...EDGE_PAPERS, ['news-point', 3], ['script-shard', 1]].filter(([n]) => !CORNER_ONLY.has(n));
    const lists = { 3: [], 1: [] }, last = {};
    for (let more = true; more;) {
      more = false;
      for (const t of [3, 1]) {
        let best = null, bs = 1e9;
        STRIP.forEach(([n, s], k) => {
          for (const th of spins(n, s, t)) {
            if (usedAng[n] && usedAng[n].has(th % 360)) continue;
            const pv = last[t] || [];   // 跟前兩張不同、網格紙不連著
            const sc = (useCount[n] || 0) * 100 + (pv.includes(n) ? 50 : 0) + (GRID.has(n) && pv.some(q => GRID.has(q)) ? 30 : 0) + k;
            if (sc < bs) { bs = sc; best = { n, th }; }
          }
        });
        if (!best) continue;
        lists[t].push(best); mark(best.n, best.th); last[t] = [best.n, ...(last[t] || [])].slice(0, 2); more = true;
      }
    }
    const placedN = {};   // 整頁每種紙已經放了幾張（四個角也算）
    corners.forEach(p => { placedN[p.n] = (placedN[p.n] || 0) + 1; });
    for (const t of [3, 1]) {
      const top = corners[t === 3 ? 0 : 1], bot = corners[t === 3 ? 3 : 2], U = lists[t];
      const start = top.vh * .82 - over, end = H - bot.vh * .82 + over;
      // 紙不夠排到底時才重複用：排在原本那批後面（離上一次出現很遠），而且每用一次就換一個明顯不同的傾斜角度
      //  螢幕比較窄時外圈細、每張紙比較短，一輪不夠排到底，最多再輪三次
      const half = Math.ceil(U.length / 2), L = [];
      for (let r = 0; r < 4; r++) U.forEach((o, k) => L.push({ ...U[(k + half * r) % U.length], again: r > 0 }));
      // 第 u 次用同一張紙＋同一個角度時的傾斜：正負交替、越後面越歪，跟之前用過的都差 2.5° 以上
      const reTilt = (j0, u) => { const sg = Math.sign(j0) || 1; return u === 1 ? -sg * (6.5 + rnd() * 2) : u === 2 ? sg * (8 + rnd() * 3) : -sg * (11 + rnd() * 2); };
      // 每張最多放大到原本的 1.5 倍（再大字和格線會變得很粗），先試排一次，排不到底就放大一點再試
      let target = (end - start) / Math.max(1, U.length * .8), out = [];
      for (let attempt = 0; attempt < 8; attempt++, target *= 1.1) {
        const seed = s, q = L.slice(), jits = {}, lastAt = {}, cnt = { ...placedN }; out = [];
        let pos = start, pend = null, prevV = 0;
        while (pos < end && q.length) {
          // pend：上一張朝下的平邊上的取樣點，下一張要整段蓋住；蓋不住就往後找一張蓋得住的
          // 每一格從還沒用的清單裡挑：蓋得住上一張的平邊、重複的離上一次夠遠，再挑整頁用得最少的那種紙（不要一直出現同一張）
          let pick = null, best = 1e9;
          const prevN = out.length ? out[out.length - 1].n : null;
          for (let k = 0; k < q.length; k++) {
            const { n, th } = q[k], a = ASP[n], side90 = th % 180 === 90, key = n + th, used = jits[key] || [];
            const vis = band * (.85 + rnd() * .3) * (GRID.has(n) ? .7 : 1);   // 露在畫面裡的深度
            const V = pend ? Math.max(vis, prevV + 16) : vis;   // 實際露出的深度
            const nat = side90 ? (V + over) / a : (V + over) * a;   // 原本大小時沿邊的長度
            // 排不到底時，每試一次沿邊的上限放寬一點（但還是不超過原本大小的 1.5 倍）
            const along0 = Math.max(band * 1.2, Math.min(target * (.92 + rnd() * .16), nat * 1.5, band * 2.6 * 1.1 ** attempt), nat);
            const jit = used.length ? reTilt(used[0], used.length) : tilt(1.5, 5);
            let w = side90 ? along0 : along0 / a, depth = side90 ? w * a : w;
            const minDepth = V + over + (Math.abs(jit) > 6 ? 40 + (Math.abs(jit) - 6) * 4 : 0);   // 歪比較多的，畫面外多藏一點，外側才不會露出空隙
            if (depth < minDepth) { w *= minDepth / depth; depth = minDepth; }
            const h = w * a, along = side90 ? w : h, c = V - depth / 2, cx = t === 3 ? c : W - c;
            // 上一張的平邊蓋不住時，這張往上多疊一點再試
            let g = null;
            for (const back of pend ? [0, .1, .2, .3] : [0]) {
              const cy = pos - along * back + along / 2;
              const tryG = { n, x: cx - w / 2, y: cy - h / 2, w, h, rot: th + jit, th, along, V, key, jit, back };
              if (!pend || !pend.some(([X, Y]) => !paperAt(tryG, X, Y))) { g = tryG; break; }
            }
            // 扣分：重複用的紙離上一次不到 1000px、蓋不住上一張的平邊最嚴重；再來是整頁已經用很多次、跟前一張同一種、網格紙連著
            const sc = (used.length && pos - (lastAt[key] ?? -1e9) < 1000 ? 1e6 : 0) + (g ? 0 : 1e5)
              + (cnt[n] || 0) * 100 + (n === prevN ? 500 : 0) + (GRID.has(n) && GRID.has(prevN) ? 200 : 0) + k;
            if (sc < best) { best = sc; pick = { ...(g || { n, x: cx - w / 2, y: pos + along / 2 - h / 2, w, h, rot: th + jit, th, along, V, key, jit, back: 0 }), k }; }
          }
          q.splice(pick.k, 1);
          if (end - pos < pick.along * .45) break;   // 剩下的空間會被下面角落的紙蓋掉大半，就不放
          if (clear(pick.x, pick.y, pick.w, pick.h, pick.rot)) {
            out.push(pick); pend = downEdge(pick, pick.th, W); prevV = pick.V;
            (jits[pick.key] = jits[pick.key] || []).push(pick.jit); lastAt[pick.key] = pos; cnt[pick.n] = (cnt[pick.n] || 0) + 1;
          }
          pos += pick.along * (.78 - pick.back + rnd() * .08);
        }
        if (pos >= end && !out.some(g => g.jit && Math.abs(g.jit) > 6) || attempt === 7) break;
        s = seed;
      }
      for (const g of out) { place(g.n, g.x, g.y, g.w, g.h, g.rot); placedN[g.n] = (placedN[g.n] || 0) + 1; }
    }    // 3. 點綴：形狀不規則的紙疊在外圈上
    if (!narrow) for (const [n, side, f] of ACCENT_PAPERS) {
      const w = band * (.9 + rnd() * .3), c = band * .45;
      lay(n, 0, side ? W - c : c, 200 + (H - 400) * f, w, tilt(8, 30));
    }
    // 4. 四個角：紙本身的直角對齊畫面的角，只歪一點點
    for (const p of corners) lay(p.n, p.th, p.cx, p.cy, p.w, tilt(1, 4));
    // 5. 花草：莖底部塞在一張邊紙底下（放在那張紙前面，讓紙蓋住切口），花朵從紙的上緣伸出來，不靠近文字
    const under = {};   // 第幾張紙底下要先放哪些花草
    if (gut > 90) {
      for (const [n, w0, side, f, asp, sx0] of EDGE_PLANTS) {
        const w = w0 * k, h = w * asp, hide = h * .14, X = side ? W - band * .45 : band * .45, want = 120 + (H - 360) * f;
        const rot = tilt(4, 12), a = rot * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
        const dx = sx0 * w - w / 2, dy = h / 2;   // 莖底部離圖片中心多遠
        const cand = papers.filter(p => (p.x + p.w / 2 < W / 2) === !side)
          .sort((p, q) => Math.abs(p.y + p.h / 2 - want) - Math.abs(q.y + q.h / 2 - want));
        // 花草身上的取樣點（莖底那一段以外）：轉成頁面座標
        const body = (cx, cy) => { const pts = [];
          for (let i = 0; i <= 5; i++) for (let j = 0; j <= 8; j++) {
            const u = w * (.12 + .76 * i / 5) - w / 2, v = h * (.86 * j / 8) - h / 2;
            pts.push([cx + u * c - v * sn, cy + u * sn + v * c]); }
          return pts; };
        let spot = null;
        for (const p of cand) {
          const r = Math.hypot(p.w, p.h) / 2, cy0 = p.y + p.h / 2;
          const above = papers.filter(q => q.at >= p.at), below = papers.filter(q => q.at < p.at);
          for (let Y = cy0 - r; Y < cy0 + r && !spot; Y += 4) {
            // 莖底那一段（hide 長）要整段被這張紙蓋住
            let ok = true;
            for (let j = 0; j <= 4 && ok; j++) for (const ox of [-4, 0, 4]) if (!paperAt(p, X + ox, Y - hide + hide * j / 4)) { ok = false; break; }
            if (!ok) continue;
            const Yb = Y + 6, cx = X - (dx * c - dy * sn), cy = Yb - (dx * sn + dy * c), pts = body(cx, cy);
            // 花朵和葉子：被上面的紙蓋到的不超過 15%，底下至少 60% 有紙墊著
            const hid = pts.filter(([a, b]) => above.some(q => paperAt(q, a, b))).length / pts.length;
            const held = pts.filter(([a, b]) => below.some(q => paperAt(q, a, b))).length / pts.length;
            if (hid > .15 || held < .6 || !clear(cx - w / 2, cy - h / 2, w, h, rot)) continue;
            const co = Math.abs(c), si = Math.abs(sn), hw = (w * co + h * si) / 2, hh = (w * si + h * co) / 2;
            const box = [cx - hw, cy - hh, cx + hw, cy + hh];
            if (!plants.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) spot = { p, cx, cy, box };
          }
          if (spot) break;
        }
        if (spot) {
          const { p, cx, cy, box } = spot;
          (under[p.at] = under[p.at] || []).push(put(n, cx - w / 2, cy - h / 2, w, rot));
          plants.push(box);
        }
      }
    }
    fitDeco(papers, plants, W);
    bg.style.height = top_.style.height = H + 'px';
    bg.innerHTML = parts.map((html, i) => (under[i] || []).join('') + html).join('');
    top_.innerHTML = '';
  }
  let st;
  const rescatter = () => { clearTimeout(st); st = setTimeout(scatter, 120); };
  window.addEventListener('resize', rescatter);
  document.fonts && document.fonts.ready.then(scatter);
  window.addEventListener('load', scatter);

  // ---- 基本文字（頁首、頁尾等固定文字；HTML 裡有 data-en 的會跟著換） ----
  function applyStatic() {
    document.documentElement.lang = tx('zh-Hant', 'en');
    document.title = tx(`${S.name}｜原創小馬認領圖鑑`, `${S.nameEn} | Original Pony Adoption Catalogue`);
    $('#siteName').textContent = tx(S.name, S.nameEn);
    $('#siteTagline').textContent = tx(S.tagline, S.taglineEn);
    $('#footerText').textContent = tx(S.name, S.nameEn);
    document.querySelectorAll('[data-en]').forEach(el => {
      if (el.dataset.zh == null) el.dataset.zh = el.textContent;
      el.textContent = tx(el.dataset.zh, el.dataset.en);
    });
    document.querySelectorAll('[data-en-label]').forEach(el => {
      if (el.dataset.zhLabel == null) el.dataset.zhLabel = el.getAttribute('aria-label');
      el.setAttribute('aria-label', tx(el.dataset.zhLabel, el.dataset.enLabel));
    });
    document.querySelectorAll('#langBtn [data-l]').forEach(b => b.classList.toggle('on', b.dataset.l === lang));
  }
  applyStatic();
  // 白天／夜晚：只換配色，內容都一樣；記在瀏覽器裡，下次打開維持同一個
  $('#themeBtn').addEventListener('click', () => {
    const night = document.documentElement.dataset.theme !== 'night';
    if (night) document.documentElement.dataset.theme = 'night'; else delete document.documentElement.dataset.theme;
    localStorage.setItem('folio-theme', night ? 'night' : 'day');
    $('meta[name=theme-color]').content = night ? '#1f1d22' : '#e5d9c3';
  });
  // 音效開關（聲音在 sound.js）
  const sfx = n => window.PonySound && PonySound.play(n);
  const soundBtn = $('#soundBtn');
  const drawSound = () => soundBtn.setAttribute('aria-pressed', !!(window.PonySound && PonySound.on));
  drawSound();
  // 滑鼠滑過的聲音：只有滑鼠真的移動才算（捲動或開視窗時東西跑到游標下不算），觸控不算
  const HOVER_LIFT = '.plate:not(.soon), .sub-card, .tag', HOVER_TIP = 'a[href], button:not(:disabled)';
  let hoverX = -1, hoverY = -1, hoverAt = 0;
  const mark = e => { hoverX = e.clientX; hoverY = e.clientY; };
  document.addEventListener('pointerover', e => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const moved = e.clientX !== hoverX || e.clientY !== hoverY; mark(e);
    const el = e.target.closest(`${HOVER_LIFT}, ${HOVER_TIP}`);
    if (!moved || !el || el.contains(e.relatedTarget) || el.closest('.plate.soon')) return;
    const now = performance.now();
    if (now - hoverAt < 80) return;
    hoverAt = now; sfx(el.matches(HOVER_LIFT) ? 'lift' : 'tip');
  });
  document.addEventListener('pointermove', mark, { passive: true });
  soundBtn.addEventListener('click', () => {
    if (!window.PonySound) return;
    PonySound.set(!PonySound.on); drawSound();
    toast(PonySound.on ? tx('音效已開啟', 'Sound on') : tx('音效已關閉', 'Sound off'));
  });
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'en' ? 'zh' : 'en';
    localStorage.setItem(LANG_KEY, lang);
    applyStatic();
    const y = window.scrollY;
    if (list.length) route(true);
    if (!modal.hidden) drawDetail();
    if (!rulesModal.hidden) drawRules();
    window.scrollTo({ top: y, behavior: 'instant' });
  });

  const secTitle = (zh, en) => `<h3 class="sec-title"><span>${tx(zh, en)}</span> ${altText(zh, en, 'sec-alt')}</h3>`;

  // ---- 標本卡 ----
  function card(s) {
    const rc = rcOf(s), st = ST[s.status];
    return `<div class="plate-cell"><button class="plate st-${s.status}" style="${acc(s)}" data-id="${s.id}"><i class="pclip"></i>
      <span class="window"><span class="photo">${art(s, true)}</span>${s.status !== 'available' ? seal(s.status) : ''}</span>
      <span class="plate-no">No. ${s.id}</span>
      <span class="plate-name">${pName(s) ? tieX(esc(pName(s))) : `<em>${unnamed()}</em>`}</span>
      ${nameAlt(s)}
      <span class="plate-sub">${icon(rc.icon)} ${raceName(s)}</span>
      <span class="plate-foot">
        <span class="status" style="--stc:${st.color}"><i class="dot"></i>${stName(s.status)}</span>
        ${s.status === 'available' ? `<b class="price">${priceTag(s)}</b>` : ''}
        ${s.status === 'adopted' && s.owner ? `<span class="owner">${esc(s.owner)}</span>` : ''}
      </span>
      ${showEnds(s) ? `<span class="plate-ends">${endsPast(s.ends) ? tx('結標時間請看貼文', 'See post for end time') : tx(`預計 ${endsShort(s.ends)} 結標`, `Ends around ${endsShort(s.ends)}`)}</span>` : ''}
    </button><button type="button" class="fav ${favs.has(s.id) ? 'on' : ''}" data-fav="${s.id}" aria-pressed="${favs.has(s.id)}" aria-label="${esc(`${favLabel(s)} ${pName(s) || s.id}`)}" title="${favLabel(s)}">${icon('heart')}</button></div>`;
  }

  // ---- 籌備中的預告卡：剪影（或主人上傳的局部圖）、名字和一句提示，都可以不填 ----
  //  預計月份過了還沒推出，就自動改成「敬請期待」，不用回來改
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const expectText = v => {
    const m = /^(\d{4})-(\d{2})$/.exec(v || ''), now = new Date();
    if (!m || +m[1] * 12 + +m[2] < now.getFullYear() * 12 + now.getMonth() + 1) return tx('敬請期待', 'Stay tuned');
    return tx(`預計 ${m[1]} 年 ${+m[2]} 月`, `Expected ${MONTHS[m[2] - 1]} ${m[1]}`);
  };
  const teaserArt = s => s.image ? art(s) : s.races.length ? drawCreature(s, { tease: true }) : '<span class="soon-q" aria-hidden="true">?</span>';
  function soonCard(s) {
    const rc = rcOf(s) || { color: 'var(--sepia)' };
    return `<div class="plate-cell"><article class="plate soon" style="--accent:${rc.color}"><i class="pclip"></i>
      <span class="window"><span class="photo">${teaserArt(s)}</span></span>
      <span class="plate-no">${tx('籌備中', 'Coming soon')}</span>
      <span class="plate-name">${pName(s) ? tieX(esc(pName(s))) : `<em>${tx('名字保密', 'Name kept secret')}</em>`}</span>
      ${nameAlt(s)}
      <span class="plate-sub">${s.races.length ? `${icon(rc.icon)} ${raceName(s)}` : tx('種族保密', 'Race kept secret')}</span>
      ${pNote(s) ? `<p class="soon-note">${esc(pNote(s))}</p>` : ''}
      <span class="plate-foot soon-when">${expectText(s.expect)}</span>
      ${admin.on ? `<span class="admin-acts"><button type="button" class="btn btn-line" data-soon-edit="${s.id}">編輯</button><button type="button" class="btn btn-line danger" data-soon-del="${s.id}">刪除</button></span>` : ''}
    </article></div>`;
  }

  // ---- 動態效果：往下捲才淡入、換頁淡入（系統設定「減少動態效果」時都不做） ----
  const calmMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const io = !calmMotion && 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -6% 0px' }) : null;
  if (io) document.documentElement.classList.add('reveal-on');
  // 區塊只淡入；卡片由下往上浮出，同一排從左到右依序出現
  function reveal(root) {
    if (!io) return;
    root.querySelectorAll('.sheet.chapter').forEach(el => { if (!el.classList.contains('rv')) { el.classList.add('rv', 'rv-fade'); io.observe(el); } });
    root.querySelectorAll('.plate-cell, .sub-card, .tag').forEach(el => {
      if (el.classList.contains('rv')) return;
      el.classList.add('rv'); el.style.setProperty('--rd', ([...el.parentElement.children].indexOf(el) % 5) * .07 + 's');
      io.observe(el);
    });
  }
  const fadeIn = el => { if (calmMotion || !el) return; el.classList.remove('pg-in'); void el.offsetWidth; el.classList.add('pg-in'); };

  // ---- 首頁 ----
  function renderHome() {
    const latest = list.slice().sort(byNew).slice(0, 4);
    const featured = list.slice().sort(byNew).find(s => s.status === 'available') || latest[0];
    const avail = list.filter(s => s.status === 'available').length;
    
    page.innerHTML = `
      <section class="sheet frontis">${deco('frontis')}
        <div class="front-text">
          <p class="kicker">Volume I &nbsp;✦&nbsp; Specimen Folio</p>
          <h2 class="display">${tx(SP.name, SP.nameEn)}</h2>
          ${orn()}
          <p class="lead">${esc(tx(SP.intro, SP.introEn))}</p>
          <dl class="tally">
            <div><dt>${tx('已收錄', 'Collected')}</dt><dd>${list.length}</dd></div>
            <div><dt>${tx('開放認領', 'Available')}</dt><dd>${avail}</dd></div>
            <div><dt>${tx('種族', 'Races')}</dt><dd>${Object.keys(RC).length}</dd></div>
          </dl>
          <div class="cta">
            <a class="btn btn-solid" href="#catalog">${tx('翻閱個體目錄', 'Browse the Catalogue')}</a>
            <a class="btn btn-line" href="#home-adopt">${tx('認領方式', 'How to Adopt')}</a>
          </div>
        </div>
        <figure class="front-fig" data-id="${featured.id}" style="${acc(featured)}">
          <div class="arch"><div class="photo">${art(featured, true)}</div></div>
          <figcaption class="label">
            <span class="label-k">${tx('最新開放 · Newest', 'Newest')}</span>
            <b>${featured.id}</b>
            <span>${pName(featured) ? esc(pName(featured)) + ' · ' : ''}${raceName(featured)} · ${priceTag(featured)}</span>
          </figcaption>
        </figure>
      </section>

      <section class="sheet chapter">${deco('recent')}
        ${secTitle('最新收錄', 'Recent Entries')}
        ${orn('orn-c')}
        <div class="grid grid-4" style="--n:${latest.length}">${latest.map(card).join('')}</div>
        <p class="more"><a href="#catalog">${tx(`查看全部 ${list.length} 隻 →`, `View all ${list.length} ponies →`)}</a></p>
      </section>

      ${soon.length ? `<section class="sheet chapter" id="home-soon">
        ${secTitle('籌備中', 'Coming Soon')}
        ${orn('orn-c')}
        <div class="grid soon-grid">${soon.slice().sort((a, b) => (a.expect || '9999').localeCompare(b.expect || '9999')).map(soonCard).join('')}</div>
      </section>` : ''}

      <section class="sheet chapter">${deco('subs')}
        ${secTitle('種族分類', 'The Races')}
        ${orn('orn-c')}
        <div class="subs">
          ${Object.entries(RC).map(([k, v]) => {
            const n = list.filter(s => s.races.includes(k)).length;
            return `<a class="sub-card" href="#catalog" data-race="${k}" style="--accent:${v.color}">
              <span class="medal pat"><span class="medal-in">${icon(v.icon)}</span></span>
              <b>${rName(v).replace(/\//g, '/<wbr>')}</b>
              <p>${esc(tx(v.desc, v.descEn))}</p>
              <span class="sub-n">${tx(`收錄 ${n} 隻 →`, `${n} collected →`)}</span>
            </a>`;
          }).join('')}
        </div>
      </section>

      <section class="sheet chapter" id="home-adopt">${deco('adopt')}
        ${secTitle('認領方式', 'How to Adopt')}
        ${orn('orn-c')}
        <ol class="steps">
          <li class="tag"><span class="tag-no">STEP 01</span><span class="step-ic">${icon('search')}</span><b>${tx('挑選個體', 'Choose')}</b><p>${tx('在目錄找到喜歡的孩子，記下牠的編號。', 'Find a pony you love in the catalogue and note its number.')}</p></li>
          <li class="tag"><span class="tag-no">STEP 02</span><span class="step-ic">${icon('chat')}</span><b>${tx('私訊或出價', 'Message or Bid')}</b><p>${tx('定價的把編號私訊給我；競標的到競標貼文留言出價。', 'Fixed price: message me the number. Auction: bid on the auction post.')}</p></li>
          <li class="tag"><span class="tag-no">STEP 03</span><span class="step-ic">${icon('seal')}</span><b>${tx('完成登記', 'Adopt')}</b><p>${tx('付款後交付高解析圖檔，並在目錄登記為已認領。', 'After payment you receive the high-res file, and the pony is marked as adopted.')}</p></li>
        </ol>
        <p class="contact">${S.contact.map(c => `<span>${esc(c.type)}${c.url
          ? `<a href="${esc(c.url)}" target="_blank" rel="noopener"><b>${esc(c.value)}</b></a>`
          : `<b>${esc(c.value)}</b>`}</span>`).join('<i>✦</i>')}</p>
        ${S.commission && S.commission.url ? `<p class="more"><a href="${esc(S.commission.url)}" target="_blank" rel="noopener">${tx('委託資訊與價目 →', 'Commission info & prices →')}</a></p>` : ''}
        ${rulesBlock()}
      </section>`;

    page.querySelectorAll('.sub-card').forEach(a => a.addEventListener('click', () => {
      filters.race = new Set([a.dataset.race]); filters.status.clear(); filters.sale.clear(); filters.fav = false; filters.q = '';
    }));
    bindCards(latest);
    page.querySelectorAll('[data-soon-edit]').forEach(b => b.addEventListener('click', () => openEditor(soon.find(s => s.id === b.dataset.soonEdit))));
    page.querySelectorAll('[data-soon-del]').forEach(b => b.addEventListener('click', () => removePony(soon.find(s => s.id === b.dataset.soonDel))));
    bindRules();
    fadeIn(page); reveal(page);
    rescatter();
    $('.front-fig', page).addEventListener('click', () => openDetail([featured], 0));
  }

  // ---- 領養規則：按按鈕彈出卡片（2026-12-19 使用者確認，取代原本的卷軸） ----
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const rulesModal = $('#rulesModal');
  function rulesBlock() {
    return `<div class="rules" id="rules">
      <button class="btn btn-line rules-btn" id="rulesBtn" type="button" aria-haspopup="dialog">
        ${icon('scroll')}${tx('領養規則', 'Terms of Adoption')}</button>
    </div>`;
  }
  function drawRules() {
    const R = window.RULES;
    $('#rulesBody').innerHTML = `
      <h2 class="scroll-title" id="rulesTitle">${tx('領養規則', 'Terms of Adoption')}</h2>
      ${orn('orn-c')}
      <p class="scroll-intro">${esc(tx(...R.intro))}</p>
      ${R.sections.map((sec, i) => `<section class="rule">
        <h4><span class="rule-no">${ROMAN[i] || i + 1}</span>${tx(sec.t, sec.en)}</h4>
        <ul>${sec.items.map(([zh, en]) => `<li>${esc(tx(zh, en))}</li>`).join('')}</ul>
      </section>`).join('')}
      ${S.commission && S.commission.url ? `<p class="scroll-link"><a href="${esc(S.commission.url)}" target="_blank" rel="noopener">${tx('委託資訊與價目 →', 'Commission info & prices →')}</a></p>` : ''}
      <p class="scroll-foot">${tx('最後更新', 'Last updated')} ${esc(R.updated)}</p>`;
  }
  let rulesT;
  function openRules() {
    clearTimeout(rulesT); rulesModal.classList.remove('closing');
    if (rulesModal.hidden) sfx('unfold');
    drawRules(); rulesModal.hidden = false; document.body.classList.add('locked');
    $('.rules-card', rulesModal).scrollTop = 0; fadeIn($('.rules-card', rulesModal));
    $('.folio-close', rulesModal).focus({ preventScroll: true });
  }
  function closeRules() {
    if (rulesModal.hidden || rulesModal.classList.contains('closing')) return;
    const done = () => { rulesModal.classList.remove('closing'); rulesModal.hidden = true; if (modal.hidden) document.body.classList.remove('locked'); };
    if (calmMotion) done(); else { rulesModal.classList.add('closing'); rulesT = setTimeout(done, 200); }
    if (location.hash === '#rules') history.replaceState(null, '', '#home-adopt');
    const b = $('#rulesBtn'); if (b) b.focus({ preventScroll: true });
  }
  rulesModal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeRules));
  document.addEventListener('keydown', e => { if (!rulesModal.hidden && e.key === 'Escape') closeRules(); });
  function bindRules() {
    const b = $('#rulesBtn'); if (b) b.addEventListener('click', openRules);
  }
  // ---- 目錄 ----
  function renderCatalog() {
    const chip = (group, key, inner, color) =>
      `<button class="fchip ${filters[group].has(key) ? 'on' : ''}" data-g="${group}" data-k="${key}" style="--fc:${color}">${inner}</button>`;
    page.innerHTML = `
      <section class="sheet chapter">${deco('catalog')}
        ${secTitle('個體目錄', 'Specimen Catalogue')}
        ${orn('orn-c')}
        <div class="filters">
          <div class="frow"><span class="flabel">${tx('種族', 'Race')}</span>
            ${Object.entries(RC).map(([k, v]) => chip('race', k, `${icon(v.icon)}${rName(v)}`, v.color)).join('')}
          </div>
          <div class="frow"><span class="flabel">${tx('狀態', 'Status')}</span>
            ${Object.entries(ST).filter(([k]) => k !== 'upcoming').map(([k, v]) => chip('status', k, `<i class="dot"></i>${stName(k)}`, v.color)).join('')}
          </div>
          <div class="frow"><span class="flabel">${tx('方式', 'Sale')}</span>
            ${Object.entries(SL).map(([k, v]) => chip('sale', k, tx(v.name, v.en), v.color)).join('')}
          </div>
          <div class="frow frow-tools">
            <label class="search">${icon('search')}<input id="q" type="search" placeholder="${tx('搜尋編號、名字、特徵', 'Search number, name, traits')}" value="${esc(filters.q)}"></label>
            <div class="sort">
              ${[['new', tx('最新', 'Newest')], ['old', tx('最早', 'Oldest')], ['price', tx('價格', 'Price')]].map(([k, n]) =>
                `<button class="sbtn ${filters.sort === k ? 'on' : ''}" data-sort="${k}">${n}</button>`).join('')}
            </div>
            <button type="button" class="fchip fav-chip ${filters.fav ? 'on' : ''}" id="favOnly" aria-pressed="${filters.fav}" style="--fc:var(--rose)">${icon('heart')}${tx('我的收藏', 'Favourites')} <b id="favN">${favCount()}</b></button>
            <button class="clear" id="clear">${tx('清除篩選', 'Clear filters')}</button>
          </div>
        </div>
        <p class="count" id="count"></p>
        <div class="grid" id="grid"></div>
      </section>`;

    $('#favOnly').addEventListener('click', e => {
      filters.fav = !filters.fav; e.currentTarget.classList.toggle('on', filters.fav); e.currentTarget.setAttribute('aria-pressed', filters.fav); drawGrid();
    });
    page.querySelectorAll('.fchip[data-g]').forEach(b => b.addEventListener('click', () => {
      const set = filters[b.dataset.g];
      set.has(b.dataset.k) ? set.delete(b.dataset.k) : set.add(b.dataset.k);
      b.classList.toggle('on'); drawGrid();
    }));
    page.querySelectorAll('.sbtn').forEach(b => b.addEventListener('click', () => {
      filters.sort = b.dataset.sort;
      page.querySelectorAll('.sbtn').forEach(x => x.classList.toggle('on', x === b)); drawGrid();
    }));
    $('#q').addEventListener('input', e => { filters.q = e.target.value.trim(); drawGrid(); });
    $('#clear').addEventListener('click', () => {
      filters.race.clear(); filters.status.clear(); filters.sale.clear(); filters.fav = false; filters.q = ''; renderCatalog();
    });
    fadeIn(page);
    drawGrid();
  }

  function drawGrid() {
    const q = filters.q.toLowerCase();
    let rows = list.filter(s =>
      (!filters.fav || favs.has(s.id)) &&
      (!filters.race.size || s.races.some(r => filters.race.has(r))) &&
      (!filters.status.size || filters.status.has(s.status)) &&
      (!filters.sale.size || filters.sale.has(s.sale || 'fixed')) &&
      (!q || [s.id, s.name, s.nameEn, traitText(s), raceZh(s), raceEn(s)].join(' ').toLowerCase().includes(q)));
    if (filters.sort === 'new') rows.sort(byNew);
    if (filters.sort === 'old') rows.sort((a, b) => a.id.localeCompare(b.id));
    if (filters.sort === 'price') rows.sort((a, b) => shownPrice(b) - shownPrice(a));
    $('#count').textContent = tx(`共 ${rows.length} 隻`, `${rows.length} ${rows.length === 1 ? 'pony' : 'ponies'}`);
    $('#grid').innerHTML = rows.length ? rows.map(card).join('') : `<p class="empty">${filters.fav && !favCount()
      ? tx('還沒有收藏的孩子。點卡片右上角的愛心，就會出現在這裡。', 'No favourites yet. Tap the heart on a card and it will show up here.')
      : tx('這一頁還是空白的，換個條件試試。', 'This page is still blank. Try other filters.')}</p>`;
    bindCards(rows);
    fitNames();   // 先縮好名字再顯示，不會閃一下超出卡片
    reveal(page);
    rescatter();
  }

  function bindCards(rows) {
    page.querySelectorAll('.plate[data-id]').forEach(c => c.addEventListener('click', () => {
      openDetail(rows, rows.findIndex(s => s.id === c.dataset.id));
    }));
    page.querySelectorAll('.fav[data-fav]').forEach(b => b.addEventListener('click', () => toggleFav(rows.find(s => s.id === b.dataset.fav))));
  }

  // ---- 詳情 ----
  const modal = $('#modal'), folio = $('#folio');
  // 打開詳情時網址變成 #p/編號（可以分享單隻），關掉時換回原本的網址
  let baseHash = '#home';
  // 分享用的網址是 p/編號.html，貼到社群會顯示那一隻的圖；還沒做分享頁的就用 #p/編號
  const ponyUrl = s => s.share ? new URL(`p/${s.id}.html`, location.href.split('#')[0]).href : `${location.href.split('#')[0]}#p/${s.id}`;
  let closeT;
  function openDetail(rows, i) {
    clearTimeout(closeT); modal.classList.remove('closing');
    openList = rows; openIndex = i;
    sfx('flip');
    if (!location.hash.startsWith('#p/')) baseHash = location.hash || '#home';
    drawDetail();
    modal.hidden = false;
    document.body.classList.add('locked');
    placeWheel();
  }
  // 關掉時先淡出（0.2 秒）再藏起來
  function closeDetail() {
    if (modal.hidden || modal.classList.contains('closing')) return;
    const done = () => { modal.classList.remove('closing'); modal.hidden = true; if (rulesModal.hidden) document.body.classList.remove('locked'); };
    if (calmMotion) done(); else { modal.classList.add('closing'); closeT = setTimeout(done, 200); }
    if (location.hash.startsWith('#p/')) history.replaceState(null, '', baseHash);
  }

  // ---- 各部位色票：colors = { coat: ['#..', ...], mane: [...], ... }；舊資料沒有的話用 palette 推出來 ----
  const PARTS = [['coat', '膚色', 'Coat'], ['mane', '鬃毛', 'Mane'], ['tail', '尾巴', 'Tail'], ['eye', '眼睛', 'Eyes'],
    ['mark', '花紋', 'Marks'], ['horn', '角', 'Horn'], ['wings', '翅膀', 'Wings'], ['extra', '角翅', 'Horn/Wings']];
  const NO_EXTRA = ['earth', 'zebra', 'seapony'];
  const parseHex = v => (String(v || '').match(/#?[0-9a-f]{6}\b/gi) || []).map(h => '#' + h.replace('#', '').toLowerCase());
  const colorsOf = s => {
    if (s.colors) return s.colors;
    const p = s.palette || {}, hasExtra = s.races.some(r => !NO_EXTRA.includes(r));
    return { coat: [p.coat], mane: [p.mane], tail: [p.mane], eye: [p.eye], mark: [p.mark], ...(hasExtra ? { extra: [p.extra] } : {}) };
  };
  // 顏色完全一樣的部位合併成一列，例如「膚色｜鬃毛」
  const colorGroups = s => {
    const c = colorsOf(s), out = [];
    for (const [k, zh, en] of PARTS) {
      const list = (c[k] || []).filter(Boolean); if (!list.length) continue;
      const key = list.join(',').toLowerCase(), hit = out.find(g => g.key === key);
      if (hit) { hit.zh.push(zh); hit.en.push(en); } else out.push({ key, list, zh: [zh], en: [en] });
    }
    return out;
  };
  const diamonds = list => `<ul class="dia">${list.map(h => `<li><i style="--c:${esc(h)}"></i><code>${esc(h.toUpperCase())}</code></li>`).join('')}</ul>`;
  // 色票輪盤：雕花金屬外框＋可轉的色票盤，插在詳情卡左邊後面，只露出左半邊（2026-12-18 使用者設計）
  // 外圈＝色塊，內側每格寫部位＋色號；整圈排滿，顏色少的會重複，轉起來一直輪迴
  const WHEEL_MIN = 8, WHEEL_EXT = 168 / 146;   // 至少 8 格（每格夠寬放兩行字）；外框尖端到圓心的距離 ÷ 外框半徑
  const wPt = (r, a) => { const t = a * Math.PI / 180; return `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`; };
  function wheelFrame() {
    let f = '<circle class="cw-band" r="138" stroke="url(#cwMetal)"/><circle class="cw-edge" r="146"/><circle class="cw-edge" r="130"/>'
      + '<circle class="cw-groove" r="142.6"/><circle class="cw-groove" r="133.4"/><circle class="cw-edge thin" r="149.5"/>';
    // 外緣的小尖刺
    for (let a = 22.5; a < 360; a += 45) f += `<path class="cw-orn" transform="rotate(${a})" d="M145-4L158 0L145 4Z"/>`;
    // 一圈小圓珠（避開雕花的位置）
    for (let a = 3; a < 360; a += 6) {
      const d = a % 90, near = Math.min(d, 90 - d);
      if (near > 15 && Math.abs(d - 45) > 7) f += `<circle class="cw-bead" r="1.5" transform="rotate(${a}) translate(138 0)"/>`;
    }
    // 斜角：四芒星
    for (const a of [45, 135, 225, 315]) f += `<path class="cw-orn" transform="rotate(${a}) translate(138 0)" d="M0-12L2.6-2.6L15 0L2.6 2.6L0 12L-2.6 2.6L-11 0L-2.6-2.6Z"/><circle class="cw-bead" r="1.3" transform="rotate(${a}) translate(138 0)"/>`;
    // 上下左右：羅盤星圓章＋向外的尖飾＋沿著外框的葉形尖刺
    const star = [...Array(16)].map((_, i) => wPt(i % 2 ? 3 : (i % 4 ? 6 : 8.6), i * 22.5 - 90)).join('L');
    for (const a of [0, 90, 180, 270]) f += `<g transform="rotate(${a}) translate(138 0)">
      <path class="cw-orn" d="M0-12L-4-26L0-36L4-26ZM0 12L-4 26L0 36L4 26Z"/>
      <path class="cw-orn" d="M10 0L17-5.5L30 0L17 5.5Z"/><circle class="cw-orn" cx="11" r="3.2"/>
      <circle class="cw-orn" r="13"/><circle class="cw-edge" r="10"/><path class="cw-star" d="M${star}Z"/><circle class="cw-bead" r="1.6"/></g>`;
    return f.replace(/class="cw-orn"/g, 'class="cw-orn" fill="url(#cwMetal)"');
  }
  function colorWheel(s) {
    const groups = colorGroups(s), N = groups.reduce((n, g) => n + g.list.length, 0);
    if (!N) return '';
    const reps = Math.ceil(WHEEL_MIN / N), w = 360 / (N * reps), A0 = 258;   // 第一格從左上開始，往下排
    const sector = (r0, r1, a0, a1) => `M${wPt(r1, a0)}A${r1} ${r1} 0 0 1 ${wPt(r1, a1)}L${wPt(r0, a1)}A${r0} ${r0} 0 0 0 ${wPt(r0, a0)}Z`;
    const line = (r0, r1, a) => `<path class="cw-sep" d="M${wPt(r0, a)}L${wPt(r1, a)}"/>`;
    // 每一格：部位名稱（小標，紫色）在上、色號（內文，白灰）在下，兩行都從外往內、靠左對齊（2026-12-18 使用者確認）
    let out = '', k = 0;
    for (let r = 0; r < reps; r++) for (const g of groups) {
      const part = esc(tx(g.zh.join('｜'), g.en.join('/')));
      g.list.forEach((h, j) => {
        const a1 = A0 - k * w, a0 = a1 - w, mid = a1 - w / 2;
        out += line(j ? 40 : 18, 130, a1);
        out += `<path class="cw-sw" d="${sector(100, 130, a0, a1)}" fill="${esc(h)}"/>`;
        out += `<g transform="rotate(${(mid - 180).toFixed(2)})"><text class="cw-part" x="-93" y="-5.6">${part}</text>`
          + `<text class="cw-hex" x="-93" y="6">${esc(h.toUpperCase())}</text></g>`;
        k++;
      });
    }
    return `<svg class="cwheel" viewBox="-168 -168 336 336" aria-hidden="true">
      <defs><linearGradient id="cwMetal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" class="m-hi"/><stop offset=".3" class="m-mid"/><stop offset=".5" class="m-lo"/><stop offset=".72" class="m-mid"/><stop offset="1" class="m-hi"/>
      </linearGradient></defs>
      <circle class="cw-hit" r="166"/>
      <g class="cw-disk"><circle class="cw-disc" r="131"/><circle class="cw-rim" r="98"/>${out}
        <circle class="cw-hub" r="7"/><circle class="cw-hub-dot" r="2.4"/></g>
      <g class="cw-frame">${wheelFrame()}</g></svg>`;
  }
  // 索引標籤：上一隻、下一隻各一張，用那一隻的種族色染紙，寫上名字，塞在詳情卡右邊的紙底下只露出一截
  // 右邊空間不夠（平板、手機）就改放在紙的上緣，像資料夾的標籤（2026-12-21 使用者要求，取代原本的圓形箭頭）
  const TAB_ROOM = 52, tabs = $('#indexTabs');
  function drawTabs() {
    const n = openList.length;
    tabs.hidden = n < 2;
    if (n < 2) return;
    for (const [btn, d, zh, en] of [[$('#prevBtn'), -1, '上一隻', 'Previous'], [$('#nextBtn'), 1, '下一隻', 'Next']]) {
      const o = openList[(openIndex + d + n) % n], name = pName(o) || `No. ${o.id}`;
      btn.style.setProperty('--accent', rcOf(o).color);
      btn.innerHTML = `<small>${tx(zh, en)}</small><b>${esc(name)}</b>`;
      btn.setAttribute('aria-label', tx(`${zh}：${name}`, `${en}: ${name}`));
    }
  }
  function placeTabs() {
    if (modal.hidden || tabs.hidden) return;
    modal.classList.remove('tabs-top');
    const right = folio.offsetLeft + folio.offsetWidth;
    const top = modal.clientWidth - right < TAB_ROOM - 4;
    modal.classList.toggle('tabs-top', top);
    Object.assign(tabs.style, top
      ? { left: folio.offsetLeft + 'px', top: folio.offsetTop + 'px', width: folio.offsetWidth + 'px' }
      : { left: right + 'px', top: folio.offsetTop + 'px', width: '' });
  }
  if ('ResizeObserver' in window) new ResizeObserver(() => placeTabs()).observe(folio);   // 每一隻的內容長短不同，紙的高度變了就重新對齊
  // 輪盤位置：圓心在卡片左邊緣，卡片往右讓出空間；放不下就改用右欄的菱形色票列表
  const wheelWrap = $('#cwheel');
  const wheel = { rot: 0, vel: 0, raf: 0, drag: null, step: 30 };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // 每轉過一格「喀」一聲；轉很快時最多每 45 毫秒一聲，不會糊成一片
  let notch = 0, notchAt = 0;
  const wheelTick = () => {
    const n = Math.round(wheel.rot / wheel.step), now = performance.now();
    if (n === notch) return;
    notch = n;
    if (now - notchAt > 45) { notchAt = now; sfx('tick'); }
  };
  const turnWheel = () => { wheelTick(); const d = $('.cw-disk', wheelWrap); if (d) d.setAttribute('transform', `rotate(${wheel.rot.toFixed(2)})`); };
  function mountWheel(s) {
    cancelAnimationFrame(wheel.raf); wheel.raf = 0; wheel.vel = 0; wheel.rot = 0; notch = 0;
    const svg = colorWheel(s), N = colorGroups(s).reduce((n, g) => n + g.list.length, 0);
    wheel.step = N ? 360 / (N * Math.ceil(WHEEL_MIN / N)) : 30;
    wheelWrap.innerHTML = svg;
    wheelWrap.dataset.on = svg ? '1' : '';
    wheelWrap.style.animation = 'none'; void wheelWrap.offsetWidth; wheelWrap.style.animation = '';
    placeWheel();
  }
  function placeWheel() { modal.classList.remove('tabs-top'); layoutWheel(); placeTabs(); }
  function layoutWheel() {
    modal.classList.remove('wheel-side'); folio.classList.remove('wheel-on');
    folio.style.width = folio.style.marginLeft = '';
    wheelWrap.hidden = true; document.body.classList.remove('cw-clean');
    if (modal.hidden || !wheelWrap.dataset.on) return;
    const vw = modal.clientWidth, vh = modal.clientHeight;
    let pick = null;
    for (const R of [180, 160, 140]) {
      if (R * WHEEL_EXT * 2 > vh - 16 && R > 140) continue;
      const G = Math.ceil(R * WHEEL_EXT - 4);   // 左邊要留的寬度：尖端離螢幕邊 10px，圓心在卡片邊往內 14px
      let fw = Math.min(1000, vw - 48), L = Math.max((vw - fw) / 2, G);
      if (vw - fw - L < TAB_ROOM) fw = vw - L - TAB_ROOM;   // 右邊留給索引標籤
      if (fw >= 820) { pick = { R, L, fw }; break; }
    }
    if (!pick) return;
    modal.classList.add('wheel-side'); folio.classList.add('wheel-on');
    folio.style.width = pick.fw + 'px'; folio.style.marginLeft = pick.L + 'px';
    const photo = $('.window.big', folio), fr = folio.getBoundingClientRect(), pr = photo.getBoundingClientRect();
    const reach = pick.R * WHEEL_EXT + 8, size = 336 * pick.R / 146;
    let cy = folio.offsetTop + (pr.top + pr.height / 2 - fr.top);
    cy = vh > reach * 2 ? Math.min(Math.max(cy, reach), vh - reach) : vh / 2;
    const cx = folio.offsetLeft + 14, k = pick.R / 146;
    Object.assign(wheelWrap.style, { width: size + 'px', left: (cx - size / 2) + 'px', top: (cy - size / 2) + 'px' });
    wheelWrap.hidden = false;
    // 全畫面紙紋在色塊那一圈挖空，色票才是原本的顏色
    const rs = document.documentElement.style;
    rs.setProperty('--cw-cx', cx + 'px'); rs.setProperty('--cw-cy', cy + 'px'); rs.setProperty('--cw-x', (cx + 4) + 'px');
    rs.setProperty('--cw-r0', (99.6 * k) + 'px'); rs.setProperty('--cw-r1', (130.4 * k) + 'px');
    document.body.classList.add('cw-clean');
  }
  window.addEventListener('resize', () => { if (!modal.hidden) placeWheel(); });
  // 轉動：拖曳（放開後會慣性滑一下）、滑鼠滾輪、方向鍵
  const wheelAngle = e => { const r = wheelWrap.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
  const coast = () => {
    if (Math.abs(wheel.vel) < .03) { wheel.raf = 0; return; }
    wheel.rot += wheel.vel; wheel.vel *= .94; turnWheel(); wheel.raf = requestAnimationFrame(coast);
  };
  wheelWrap.addEventListener('pointerdown', e => {
    e.preventDefault(); wheelWrap.focus({ preventScroll: true });   // 拖曳時不要選到字（仍可接著用方向鍵）
    cancelAnimationFrame(wheel.raf); wheel.vel = 0;
    wheel.drag = { a: wheelAngle(e), t: performance.now() };
    wheelWrap.setPointerCapture(e.pointerId); wheelWrap.classList.add('grab');
  });
  wheelWrap.addEventListener('pointermove', e => {
    if (!wheel.drag) return;
    const a = wheelAngle(e), now = performance.now();
    const d = ((a - wheel.drag.a + 540) % 360) - 180;
    wheel.rot += d; wheel.vel = Math.max(-14, Math.min(14, d / Math.max(1, (now - wheel.drag.t) / 16)));
    wheel.drag = { a, t: now }; turnWheel();
  });
  const endDrag = () => {
    if (!wheel.drag) return;
    if (performance.now() - wheel.drag.t > 80) wheel.vel = 0;
    wheel.drag = null; wheelWrap.classList.remove('grab');
    if (!reduceMotion.matches) wheel.raf = requestAnimationFrame(coast);
  };
  wheelWrap.addEventListener('pointerup', endDrag);
  wheelWrap.addEventListener('pointercancel', endDrag);
  wheelWrap.addEventListener('wheel', e => {
    e.preventDefault(); cancelAnimationFrame(wheel.raf); wheel.vel = 0;
    wheel.rot -= (e.deltaY || e.deltaX) * (e.deltaMode ? 12 : .12); turnWheel();
  }, { passive: false });
  wheelWrap.addEventListener('keydown', e => {
    const d = { ArrowUp: 1, ArrowLeft: 1, ArrowDown: -1, ArrowRight: -1 }[e.key];
    if (!d) return;
    e.preventDefault(); wheel.rot += d * wheel.step; turnWheel();
  });
  // 靈感來源：一串符號（emoji），一個字一張線索卡
  const splitGlyphs = t => {
    const v = String(t || '').replace(/\s+/g, '');
    if (!v) return [];
    return window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(v)].map(x => x.segment) : [...v];
  };
  const inspoOf = s => splitGlyphs(s.inspo);
  // 簡單介紹：一行一段；「✦」開頭是小標，「──⋆✦⋆──」是分隔線
  const storyOf = s => lang === 'en' ? s.storyEn : s.story;
  // 介紹裡不顯示表情符號（2026-12-18 使用者確認）；原本 emoji 開頭的短行（「🎭 個性」）改成跟「✦ 性格」一樣的小標
  const EMOJI = /[\p{Extended_Pictographic}\u{1F3FB}-\u{1F3FF}️‍]/gu;
  const storyHtml = t => String(t).replace(/\r/g, '').split('\n').map(l => {
    const raw = l.trim(), wasEmojiHead = raw.length <= 16 && /^\p{Extended_Pictographic}/u.test(raw);
    const v = raw.replace(EMOJI, '').replace(/\s{2,}/g, ' ').trim();
    if (wasEmojiHead && v) return `<p class="st-k"><i>✦</i>${esc(v)}</p>`;
    if (!v) return '<p class="st-gap"></p>';
    if (/^[─━—\-\s⋆⋅·✦*]+$/.test(v)) return `<p class="st-div">${esc(v)}</p>`;
    if (v.startsWith('✦')) return `<p class="st-k"><i>✦</i>${esc(v.slice(1).trim())}</p>`;
    // 「背景故事(可忽略)」這行也當小標，樣式跟「✦ 性格」一樣（原文不用加 ✦）
    if (v.length <= 40 && /^(背景故事|background story)/i.test(v)) return `<p class="st-k"><i>✦</i>${esc(v)}</p>`;
    if (/^[-•・]\s*/.test(v)) return `<p class="st-li">${esc(v.replace(/^[-•・]\s*/, ''))}</p>`;
    return `<p>${esc(v)}</p>`;
  }).join('');

  function drawDetail() {
    const s = openList[openIndex];
    const rc = rcOf(s), st = ST[s.status], auc = isAuc(s);
    history.replaceState(null, '', '#p/' + s.id);
    folio.style.setProperty('--accent', rc.color);
    folio.scrollTop = 0;
    const colorRows = colorGroups(s)
      .map(g => `<tr><th>${tx(g.zh.join('｜'), g.en.join(' | '))}</th><td>${diamonds(g.list)}</td></tr>`).join('');
    const story = storyOf(s);
    $('#folioBody').innerHTML = `${deco('folio')}
      <div class="folio-art">
        <div class="art-frame"><div class="window big">${s.image
          ? `<button type="button" class="photo zoomable" data-zoom aria-haspopup="dialog" aria-label="${tx('放大看完整圖片', 'View the full image')}">${art(s, true)}</button>
             <span class="zoom-hint" aria-hidden="true">${icon('search')}${tx('點圖看完整大圖', 'Tap to view full image')}</span>`
          : `<div class="photo">${art(s, true)}</div>`}</div>
        ${s.status !== 'available' ? seal(s.status) : ''}</div>
        <p class="caption">${tx('— 圖為示意，認領後交付無浮水印高解析檔 —', '— Preview only. Adopters receive the full-res file without watermark —')}</p>
        ${inspoOf(s).length ? `<div class="inspo"><h4>${tx('靈感來源', 'Inspiration')}</h4>
          <ul class="clues" style="--n:${Math.min(3, inspoOf(s).length)}">${inspoOf(s).map(g => `<li><span class="pin" aria-hidden="true"></span><b>${esc(g)}</b></li>`).join('')}</ul></div>` : ''}
      </div>
      <div class="folio-text">
        <p class="kicker">No.</p>
        <div class="id-line"><h2 id="folioTitle" class="display-id">${s.id}</h2><span class="id-race">${raceEn(s)}</span></div>
        <p class="folio-name">${pName(s) ? tieX(esc(pName(s))) : unnamed()} · ${raceName(s)}</p>
        ${nameAlt(s)}
        <!-- 狀態、價格、認領按鈕放在名字下面，一打開就看得到；故事接在後面完整展開（2026-12-21 使用者確認） -->
        <div class="deal">
          <span class="status" style="--stc:${st.color}"><i class="dot"></i>${stName(s.status)}</span>
          ${s.status === 'available' ? (auc ? `<span class="sale-tag">${tx('競標', 'Auction')}</span>` : `<span class="price big">${money(s.price, s)}</span>`)
            : s.status === 'adopted' && s.sold ? `<span class="price big"><small>${tx('成交', 'Sold for')}</small> ${money(s.sold, s)}</span>` : ''}
          <button type="button" class="fav-btn ${favs.has(s.id) ? 'on' : ''}" data-fav="${s.id}" aria-pressed="${favs.has(s.id)}">${icon('heart')}<span>${favs.has(s.id) ? tx('已收藏', 'Saved') : tx('收藏', 'Save')}</span></button>
        </div>
        ${auc && s.status === 'available' ? `<dl class="auction">
          <div><dt>${tx('起標價', 'Starting bid')}</dt><dd>${money(s.start, s)}</dd></div>
          <div><dt>${tx('每標', 'Increment')}</dt><dd>${money(s.step, s)}<small>${tx(' 或倍數', ' or multiples')}</small></dd></div>
          <div><dt>${tx('買斷價', 'Autobuy')}</dt><dd>${money(s.price, s)}</dd></div>
          ${showEnds(s) ? `<div class="auc-ends">${endsPast(s.ends)
            ? tx('已過預計結標時間，實際結標請看競標貼文', 'Past the expected end time. Please check the auction post.')
            : tx(`預計結標：${endsLong(s.ends)}（有新出價會往後延）`, `Expected to end: ${endsLong(s.ends)} (new bids push it back)`)}</div>` : ''}
        </dl>` : ''}
        ${s.status === 'adopted' && s.owner ? `<p class="owner-line">${tx('認領者', 'Adopted by')}<b>${ownerTag(s)}</b></p>` : ''}
        ${auc && s.status === 'available' && s.post ? `<a class="btn btn-solid copy" href="${esc(s.post)}" target="_blank" rel="noopener">${icon('chat')}${tx('前往競標貼文出價', 'Bid on the auction post')}</a>` : ''}
        ${!auc && s.status === 'available' && s.shop ? `<a class="btn btn-solid copy" href="${esc(s.shop)}" target="_blank" rel="noopener">${icon('chat')}${tx(`前往 ${shopName(s.shop)} 認領`, `Adopt on ${shopName(s.shop)}`)}</a>` : ''}
        <button class="btn ${s.status === 'available' && ((auc && s.post) || (!auc && s.shop)) ? 'btn-line' : 'btn-solid'} copy" data-copy ${s.status === 'adopted' ? 'disabled' : ''}>${icon('copy')}${s.status === 'adopted' ? tx('已被認領', 'Already adopted') : auc ? tx('複製編號，私訊詢問', 'Copy number to ask') : tx('複製編號，私訊認領', 'Copy number to adopt')}</button>
        <p class="deal-links"><button type="button" class="linkish" data-share>${tx('分享這隻', 'Share this pony')}</button><i>✦</i><a class="linkish" href="#rules" data-rules>${tx('認領前請先看領養規則', 'Read the terms before adopting')}</a></p>
        <hr class="dash">
        ${colorRows ? `<div class="colors-list"><table class="traits colors">${colorRows}</table><hr class="dash"></div>` : ''}
        ${story ? `<div class="story">${storyHtml(story)}</div>` : ''}
        ${pNote(s) ? `<p class="note">${tx(`「${esc(pNote(s))}」`, `“${esc(pNote(s))}”`)}</p>` : ''}
        ${admin.on ? `<div class="admin-acts"><button class="btn btn-line" data-edit="${s.id}">${icon('quill')}編輯</button><button class="btn btn-line danger" data-del="${s.id}">刪除</button></div>` : ''}
      </div>`;
    if (admin.on) {
      $('[data-edit]', modal).addEventListener('click', () => { closeDetail(); openEditor(s); });
      $('[data-del]', modal).addEventListener('click', () => removePony(s));
    }
    drawTabs();
    mountWheel(s);
    $('[data-copy]', modal).addEventListener('click', () => {
      sfx('stamp');
      const text = auc
        ? tx(`你好，我想詢問競標的 ${s.id}${s.name ? `（${s.name}）` : ''}`, `Hi! I have a question about the auction for ${s.id}${s.nameEn ? ` (${s.nameEn})` : ''}.`)
        : tx(`你好，我想認領 ${s.id}${s.name ? `（${s.name}）` : ''}`, `Hi! I'd like to adopt ${s.id}${s.nameEn ? ` (${s.nameEn})` : ''}.`);
      copyText(text).then(
        () => toast(tx('已複製：', 'Copied: ') + text),
        () => toast(tx('請手動複製編號：', 'Please copy the number: ') + s.id));
    });
    $('.fav-btn', modal).addEventListener('click', () => toggleFav(s));
    $('[data-share]', modal).addEventListener('click', () => {
      const url = ponyUrl(s);
      // 手機用系統的分享選單，電腦直接複製連結
      if (navigator.share && matchMedia('(pointer: coarse)').matches)
        return navigator.share({ title: `${tx(S.name, S.nameEn)}｜No. ${s.id}`, url }).catch(() => {});
      copyText(url).then(() => toast(tx('已複製這隻的連結', 'Link copied')), () => toast(url));
    });
    const zb = $('[data-zoom]', modal); if (zb) zb.addEventListener('click', () => openZoom(s));
    $('[data-rules]', modal).addEventListener('click', e => {
      e.preventDefault(); closeDetail();
      location.hash === '#rules' ? route() : (location.hash = '#rules');
    });
  }

  function step(d) { sfx('flip'); openIndex = (openIndex + d + openList.length) % openList.length; drawDetail(); fadeIn($('#folioBody')); }
  $('#prevBtn').addEventListener('click', () => step(-1));
  $('#nextBtn').addEventListener('click', () => step(1));
  modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeDetail));
  document.addEventListener('keydown', e => {
    if (modal.hidden || !zoomModal.hidden) return;   // 放大看圖開著時，鍵盤只管放大的視窗
    if (e.key === 'Escape') closeDetail();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  // ---- 放大看圖：點詳情頁的主圖，彈出完整一隻（不裁切，浮水印照樣在）----
  //  在大圖上點一下放大 2.2 倍看細節，滑鼠移動（手機用手指拖）看不同地方，再點一下縮回
  const zoomModal = $('#zoomModal'), zoomView = $('#zoomView'), zoomImg = $('#zoomImg');
  let zoomT, zoomFrom, zoomDown = null;
  const zoomOrigin = e => {
    const r = zoomView.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)), y = Math.min(100, Math.max(0, (e.clientY - r.top) / r.height * 100));
    zoomImg.style.transformOrigin = `${x}% ${y}%`;
  };
  const zoomTip = () => {
    const on = zoomView.classList.contains('on');
    $('#zoomTip').textContent = on ? tx('再點一下縮回', 'Click again to zoom out') : tx('點圖放大看細節', 'Click to zoom in');
    zoomView.setAttribute('aria-label', on ? tx('縮回完整圖片', 'Zoom out') : tx('放大看細節', 'Zoom in'));
  };
  function openZoom(s) {
    clearTimeout(zoomT); zoomModal.classList.remove('closing');
    zoomFrom = document.activeElement;
    zoomView.classList.remove('on'); zoomImg.style.transformOrigin = '';
    zoomModal.style.setProperty('--accent', rcOf(s).color);   // 圖片底色跟詳情頁一樣用種族色
    zoomImg.src = fresh[s.image] || s.image; zoomImg.alt = `${s.id} ${pName(s) || ''}`.trim();
    $('#zoomCap').innerHTML = `<span><b>No. ${s.id}</b>${pName(s) ? ` ${esc(pName(s))}` : ''}</span><span class="zoom-tip" id="zoomTip"></span>`;
    zoomTip();
    zoomModal.hidden = false; fadeIn($('.zoom-card', zoomModal));
    $('.folio-close', zoomModal).focus({ preventScroll: true });
  }
  function closeZoom() {
    if (zoomModal.hidden || zoomModal.classList.contains('closing')) return;
    const done = () => { zoomModal.classList.remove('closing'); zoomModal.hidden = true; };
    if (calmMotion) done(); else { zoomModal.classList.add('closing'); zoomT = setTimeout(done, 200); }
    if (zoomFrom && zoomFrom.isConnected) zoomFrom.focus({ preventScroll: true });
  }
  zoomModal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeZoom));
  zoomView.addEventListener('pointerdown', e => { zoomDown = [e.clientX, e.clientY]; });
  zoomView.addEventListener('click', e => {
    // 手指拖曳看細節後放開，不算「點一下」
    if (zoomDown && Math.hypot(e.clientX - zoomDown[0], e.clientY - zoomDown[1]) > 8) return;
    if (e.detail) zoomOrigin(e); else zoomImg.style.transformOrigin = '';
    zoomView.classList.toggle('on'); zoomTip();
  });
  zoomView.addEventListener('pointermove', e => {
    if (zoomView.classList.contains('on') && (e.pointerType === 'mouse' || e.buttons)) zoomOrigin(e);
  });
  zoomView.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoomView.click(); } });
  document.addEventListener('keydown', e => { if (!zoomModal.hidden && e.key === 'Escape') closeZoom(); });

  // 提示訊息：滑進來、停 2.6 秒、淡出後藏起來
  let tt, th;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg;
    clearTimeout(tt); clearTimeout(th);
    t.hidden = false; void t.offsetWidth; t.classList.add('show');
    tt = setTimeout(() => { t.classList.remove('show'); th = setTimeout(() => (t.hidden = true), 300); }, 2600);
  }

  // ============================================================
  // 管理模式：只有貼過 GitHub 金鑰的瀏覽器會出現新增／編輯／刪除
  // 存檔＝透過 GitHub 檔案 API 直接改 data/ponies.json（圖片放 img/ponies/）
  // 本機預覽（localhost）且還沒填 GitHub 設定時，改用 serve.js 的模擬 API
  // ============================================================
  const GH = S.github || {};
  const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const useMock = isLocal;   // 本機預覽一律存進本機檔案，不動到線上的 GitHub
  const API = useMock ? `${location.origin}/__gh` : 'https://api.github.com';
  const REPO = useMock ? 'local/site' : `${GH.owner}/${GH.repo}`;
  const BRANCH = GH.branch || 'main';
  const DATA_PATH = 'data/ponies.json';
  const TOKEN_KEY = 'ponyfolio-token';
  const admin = { on: false, token: '' };

  const b64enc = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const b64dec = b64 => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), c => c.charCodeAt(0)));
  async function gh(method, p, body) {
    const r = await fetch(`${API}/repos/${REPO}${p}`, {
      method, cache: 'no-store',
      headers: { Authorization: `Bearer ${admin.token}`, Accept: 'application/vnd.github+json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(data.message || r.status); e.status = r.status; throw e; }
    return data;
  }
  const getFile = async p => { try { return await gh('GET', `/contents/${p}?ref=${BRANCH}`); } catch (e) { if (e.status === 404) return null; throw e; } };
  const putFile = (p, b64, message, sha) => gh('PUT', `/contents/${p}`, { message, content: b64, branch: BRANCH, ...(sha ? { sha } : {}) });
  const delFile = async (p, message) => { const f = await getFile(p); if (f) await gh('DELETE', `/contents/${p}`, { message, sha: f.sha, branch: BRANCH }); };
  // 讀最新資料 → 修改 → 寫回（同時有別的修改時會重試一次）
  async function commitList(change, message) {
    for (let tries = 0; tries < 2; tries++) {
      const f = await getFile(DATA_PATH);
      const cur = f ? JSON.parse(b64dec(f.content)) : [];
      const next = change(cur).sort((a, b) => a.id.localeCompare(b.id));
      try {
        await putFile(DATA_PATH, b64enc(new TextEncoder().encode(JSON.stringify(next, null, 2) + '\n')), message, f && f.sha);
        return next;
      } catch (e) { if (e.status !== 409 || tries) throw e; }
    }
  }

  async function loadList() {
    if (admin.on) {
      try { const f = await getFile(DATA_PATH); if (f) return JSON.parse(b64dec(f.content)); } catch (e) { /* 讀不到就用公開檔 */ }
    }
    const r = await fetch(`${DATA_PATH}?v=${Date.now()}`, { cache: 'no-store' });
    return r.json();
  }
  async function reload(rows) {
    setRows(rows || await loadList());
    route(true);
  }

  // ---- 分享頁（share.js，管理模式才載入）：p/編號.html ＋ img/share/編號.jpg ----
  let shareJs;
  const loadShare = () => shareJs || (shareJs = new Promise((ok, no) => {
    const ver = (document.querySelector('script[src^="app.js"]').src.split('?')[1] || '');
    const el = Object.assign(document.createElement('script'), { src: 'share.js?' + ver, onload: () => ok(window.PonyShare), onerror: () => { shareJs = null; no(new Error('share.js 讀不到')); } });
    document.head.append(el);
  }));
  const shareFiles = id => [`p/${id}.html`, `img/share/${id}.jpg`];
  // 會印在分享圖上的內容有變，才需要重做
  const shareKey = s => JSON.stringify([s.id, s.name, s.nameEn, s.races, s.image || '', cropOf(s.crop), s.image ? '' : [s.traits, s.palette]]);
  async function makeShare(s) {
    const P = await loadShare(), ver = Date.now().toString(36), [page, pic] = shareFiles(s.id);
    const o = { id: s.id, name: s.name, nameEn: s.nameEn, raceZh: raceZh(s), raceEn: raceEn(s), color: rcOf(s).color, crop: cropOf(s.crop),
      src: s.image ? fresh[s.image] || s.image : '', svg: s.image ? '' : drawCreature(s, { watermark: S.watermark }), site: S.name, siteEn: S.nameEn };
    const put = async (p, bytes) => { const f = await getFile(p); await putFile(p, b64enc(bytes), `分享頁 ${s.id}`, f && f.sha); };
    await put(pic, new Uint8Array(await (await P.image(o)).arrayBuffer()));
    await put(page, new TextEncoder().encode(P.html(o, S.url, ver)));
    return ver;
  }
  const dropShare = async id => { for (const p of shareFiles(id)) await delFile(p, `刪除分享頁 ${id}`).catch(() => {}); };
  $('#adminShare').addEventListener('click', async e => {
    const btn = e.currentTarget, done = {};
    if (!confirm(`要重做全部 ${list.length} 隻的分享圖嗎？\n平常儲存小馬時會自動做，只有改了網站名稱才需要全部重做。`)) return;
    btn.disabled = true;
    try {
      for (const s of list) { toast(`製作分享圖 ${Object.keys(done).length + 1} / ${list.length}`); done[s.id] = await makeShare(s); }
      await reload(await commitList(cur => cur.map(s => done[s.id] ? { ...s, share: done[s.id] } : s), '重做分享圖'));
      toast('分享圖都做好了');
    } catch (err) { toast('分享圖沒做完：' + err.message); } finally { btn.disabled = false; }
  });

  // ---- 登入 ----
  const login = $('#login');
  function openLogin() {
    if (admin.on) return;
    login.hidden = false; document.body.classList.add('locked');
    $('#loginMsg').textContent = useMock ? '本機試用：金鑰欄位隨便填一個字就可以。' : '';
    $('#loginToken').focus();
  }
  function closeLogin() { login.hidden = true; document.body.classList.remove('locked'); }
  login.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeLogin));
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const token = $('#loginToken').value.trim(), msg = $('#loginMsg');
    if (!token) return;
    if (!useMock && !GH.owner) { msg.textContent = '還沒在 data.js 填 GitHub 帳號與倉庫名稱。'; return; }
    msg.textContent = '確認中…';
    admin.token = token;
    try {
      const repo = await gh('GET', '');
      if (!repo.permissions || !repo.permissions.push) throw new Error('這把金鑰沒有寫入權限');
      localStorage.setItem(TOKEN_KEY, token);
      $('#loginToken').value = '';
      closeLogin(); setAdmin(true); toast('已進入管理模式');
    } catch (err) {
      admin.token = '';
      msg.textContent = err.status === 401 ? '金鑰不正確或已過期。' : err.status === 404 ? '找不到倉庫，或金鑰沒有這個倉庫的權限。' : '登入失敗：' + err.message;
    }
  });
  function setAdmin(on) {
    admin.on = on;
    document.body.classList.toggle('is-admin', on);
    $('#adminBar').hidden = !on;
    if (!on) { admin.token = ''; localStorage.removeItem(TOKEN_KEY); }
    reload();
  }
  $('#adminLink').addEventListener('click', e => { e.preventDefault(); admin.on ? toast('已經在管理模式') : openLogin(); });
  $('#adminLogout').addEventListener('click', () => { setAdmin(false); toast('已登出，這台電腦不再記住金鑰'); });
  $('#adminAdd').addEventListener('click', () => openEditor(null));

  // ---- 新增／編輯 ----
  const editor = $('#editor'), form = $('#editForm');
  let editing = null, newImage = null, dropImage = false, rawFile = null;
  const MAX_SIDE = 1000;   // 上傳圖片的最長邊
  const today = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  const nextId = () => {
    const p = today(), n = [...list, ...soon].filter(s => s.id.startsWith(p) && !(editing && s.id === editing.id)).map(s => +s.id.slice(8));
    return p + String((n.length ? Math.max(...n) : 0) + 1).padStart(2, '0');
  };
  const opts = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('');
  function openEditor(s) {
    editing = s; newImage = null; dropImage = false; rawFile = null;
    const d = s || { id: nextId(), name: '', races: [], status: 'available', price: 1200,
      traits: { mane: 'short', tail: 'long', pattern: 'none' },
      palette: { coat: '#d9c7a6', mane: '#6b4a32', eye: '#4f6b3a', mark: '#f3ead6', extra: '#d9c7a6' }, note: '' };
    $('#editTitle').textContent = s ? `編輯 ${s.id}` : '新增孩子';
    form.innerHTML = `
      <div class="ed-grid">
        <div class="ed-art">
          <div class="window big" style="${acc(d)}"><span class="photo" id="edPhoto"></span></div>
          <div class="ed-crop" id="edCrop">
            <p class="ed-hint">拖曳圖片可以移動範圍</p>
            <label class="ed-zoom">放大 <input type="range" name="cz" min="1" max="3" step="0.01" value="${cropOf(d.crop).z}"></label>
            <button type="button" class="clear" id="edCropReset">範圍重設</button>
            <input type="hidden" name="cx" value="${cropOf(d.crop).x}"><input type="hidden" name="cy" value="${cropOf(d.crop).y}">
          </div>
          <label class="btn btn-line ed-file">${icon('copy')}選擇圖片<input type="file" id="edFile" accept="image/png,image/jpeg,image/webp" hidden></label>
          <label class="ed-check"><input type="checkbox" id="edWm"${S.watermark ? ' checked' : ' disabled'}>印上浮水印「${esc(S.watermark || '未設定')}」</label>
          <button type="button" class="clear" id="edDrop"${d.image ? '' : ' hidden'}>移除圖片，改用示意剪影</button>
          <p class="ed-hint">圖片會縮到最長邊 ${MAX_SIDE}px 再上傳，公開倉庫裡的檔案誰都能下載，高解析原檔請留在自己電腦。</p>
        </div>
        <div class="ed-fields">
          <label class="ed-row ed-live"><span>編號</span><input name="id" value="${esc(d.id)}" pattern="\\d{10}" required inputmode="numeric"><em>年月日＋當天第幾隻</em></label>
          <label class="ed-row"><span>名字</span><input name="name" value="${esc(d.name)}" placeholder="可以留空"></label>
          <label class="ed-row"><span>英文名字</span><input name="nameEn" value="${esc(d.nameEn)}" placeholder="英文版顯示用，可以留空"></label>
          <div class="ed-row ed-races"><span>種族</span><div>${Object.entries(RC).map(([k, v]) => `<label class="ed-pill" style="--fc:${v.color}"><input type="checkbox" name="races" value="${k}"${d.races.includes(k) ? ' checked' : ''}>${icon(v.icon)}${v.name}</label>`).join('')}<em>可以複選＝混種</em></div></div>
          <div class="ed-row"><span>狀態</span>${Object.entries(ST).map(([k, v]) => `<label class="ed-pill" style="--fc:${v.color}"><input type="radio" name="status" value="${k}"${d.status === k ? ' checked' : ''}>${v.name}</label>`).join('')}</div>
          <p class="ed-hint ed-soon">籌備中＝預告卡，只會出現在首頁的「籌備中」。名字、種族、備註都可以留空，備註會變成卡片上的一句提示；沒放圖片就顯示剪影。圖片和文字存了就是公開的，想保密的先不要放。正式推出時把狀態改成「開放認領」，編號會自動換成當天的。</p>
          <label class="ed-row ed-soon"><span>預計推出</span><input name="expect" type="month" value="${esc(d.expect)}"><em>可以留空；月份過了會自動顯示「敬請期待」</em></label>
          <div class="ed-row ed-live"><span>方式</span>${Object.entries(SL).map(([k, v]) => `<label class="ed-pill" style="--fc:${v.color}"><input type="radio" name="sale" value="${k}"${(d.sale || 'fixed') === k ? ' checked' : ''}>${v.name}</label>`).join('')}</div>
          <div class="ed-row ed-live"><span>幣別</span>${[['TWD', '台幣 ' + S.currency], ['USD', '美金 US$']].map(([v, n]) => `<label class="ed-pill"><input type="radio" name="currency" value="${v}"${(d.currency === 'USD' ? 'USD' : 'TWD') === v ? ' checked' : ''}>${n}</label>`).join('')}<em>IG 用美金競標的選美金</em></div>
          <div class="ed-row ed-auc"><span>競標</span>
            <label class="ed-sub">起標價 <input name="start" type="number" min="0" step="any" value="${d.start ?? 800}"></label>
            <label class="ed-sub">每標 <input name="step" type="number" min="0" step="any" value="${d.step ?? 50}"></label><em class="ed-cur">${curOf(d)}</em></div>
          <label class="ed-row ed-live"><span id="edPriceLabel">價格</span><input name="price" type="number" min="0" step="any" value="${d.price ?? 1200}" required><em class="ed-cur">${curOf(d)}</em></label>
          <label class="ed-row ed-fix"><span>購買連結</span><input name="shop" type="url" value="${esc(d.shop)}" placeholder="VGen 等購買頁面網址，可以留空"></label>
          <label class="ed-row ed-auc"><span>競標貼文</span><input name="post" type="url" value="${esc(d.post)}" placeholder="FB／IG 貼文網址，可以留空"></label>
          <label class="ed-row ed-auc"><span>預計結標</span><input name="ends" type="datetime-local" value="${esc(d.ends)}"><em>可以留空；有新出價時記得改</em></label>
          <div class="ed-row ed-owner"><span>認領者</span>
            <input name="owner" value="${esc(d.owner)}" placeholder="帳號，例如 @xxx（要先問過買家）">
            <input name="ownerUrl" type="url" value="${esc(d.ownerUrl)}" placeholder="主頁網址，可以留空"></div>
          <div class="ed-row"><span>外觀</span>
            <select name="mane" aria-label="鬃毛">${opts(T.mane, d.traits.mane)}</select>
            <select name="tail" aria-label="尾巴">${opts(T.tail, d.traits.tail)}</select>
            <select name="pattern" aria-label="花紋">${opts(T.pattern, d.traits.pattern)}</select><em>示意剪影用</em></div>
          <p class="ed-sec ed-live">色票<em>每個部位可以放好幾個色碼，用空白或逗號隔開；顏色完全一樣的部位會自動合併成一列（例如「膚色｜鬃毛」）；不需要的部位留空</em></p>
          ${PARTS.filter(([k]) => k !== 'extra' || (s && colorsOf(s).extra)).map(([k, n]) => `<label class="ed-row ed-col ed-live"><span>${n}</span><input name="col-${k}" value="${esc((colorsOf(d)[k] || []).filter(Boolean).map(h => h.toUpperCase()).join(' '))}" placeholder="例如 #B1A0DD #2A3E89" spellcheck="false"><b class="ed-dia"></b></label>`).join('')}
          <label class="ed-row ed-live"><span>靈感來源</span><input name="inspo" value="${esc(d.inspo)}" placeholder="貼上符號，例如 🫠⭐️🛌，一個符號一張卡；可以留空"></label>
          <label class="ed-row ed-live"><span>簡單介紹</span><textarea name="story" rows="8" placeholder="可以留空。一行一段；「✦」開頭會變成小標">${esc(d.story)}</textarea></label>
          <label class="ed-row ed-live"><span>英文介紹</span><textarea name="storyEn" rows="5" placeholder="英文版顯示用，可以留空">${esc(d.storyEn)}</textarea></label>
          <label class="ed-row"><span>備註</span><textarea name="note" rows="2" placeholder="一句話介紹，可以留空">${esc(d.note)}</textarea></label>
          <label class="ed-row"><span>英文備註</span><textarea name="noteEn" rows="2" placeholder="英文版顯示用，可以留空">${esc(d.noteEn)}</textarea></label>
        </div>
      </div>
      <p class="ed-msg" id="edMsg"></p>
      <div class="ed-foot"><button type="button" class="btn btn-line" data-close>取消</button><button type="submit" class="btn btn-solid" id="edSave">儲存</button></div>`;
    form.querySelector('[data-close]').addEventListener('click', closeEditor);
    const prep = async () => {
      if (newImage) URL.revokeObjectURL(newImage.url);
      newImage = rawFile ? await shrink(rawFile, $('#edWm').checked) : null; preview();
    };
    $('#edFile').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      rawFile = f; dropImage = false; $('#edDrop').hidden = false; setCrop(50, 50, 1); await prep();
    });
    // 主頁照範圍：在預覽圖上拖曳移動，滑桿放大
    const setCrop = (x, y, z) => { form.cx.value = x; form.cy.value = y; if (z != null) form.cz.value = z; };
    $('#edCropReset').addEventListener('click', () => { setCrop(50, 50, 1); preview(); });
    const ph = $('#edPhoto');
    ph.addEventListener('pointerdown', e => {
      const im = ph.querySelector('img'); if (!im || !im.naturalWidth) return;
      e.preventDefault(); ph.setPointerCapture(e.pointerId);
      const sx = e.clientX, sy = e.clientY, x0 = +form.cx.value, y0 = +form.cy.value, z = +form.cz.value || 1;
      // 圖片填滿畫框後多出來可以移動的距離（px），手指移多少、圖就跟著移多少
      const W = im.clientWidth, H = im.clientHeight, k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const rangeX = W * (z - 1) + z * (im.naturalWidth * k - W), rangeY = H * (z - 1) + z * (im.naturalHeight * k - H);
      const move = ev => {
        const clamp = v => Math.min(100, Math.max(0, v));
        setCrop(rangeX > 0.5 ? +clamp(x0 - (ev.clientX - sx) / rangeX * 100).toFixed(1) : x0,
          rangeY > 0.5 ? +clamp(y0 - (ev.clientY - sy) / rangeY * 100).toFixed(1) : y0);
        im.setAttribute('style', cropCss(readForm().crop || {}));
      };
      const up = () => { ph.removeEventListener('pointermove', move); ph.removeEventListener('pointerup', up); ph.removeEventListener('pointercancel', up); };
      ph.addEventListener('pointermove', move); ph.addEventListener('pointerup', up); ph.addEventListener('pointercancel', up);
    });
    // 預告正式推出：編號換成當天的（編號＝收錄日期）
    form.querySelectorAll('[name=status]').forEach(r => r.addEventListener('change', () => {
      if (editing && editing.status === 'upcoming') form.id.value = r.value === 'upcoming' ? editing.id : nextId();
    }));
    $('#edWm').addEventListener('change', prep);
    $('#edDrop').addEventListener('click', () => { rawFile = null; newImage = null; dropImage = true; $('#edFile').value = ''; $('#edDrop').hidden = true; preview(); });
    preview();
    editor.hidden = false; document.body.classList.add('locked');
    editor.querySelector('.folio').scrollTop = 0;
  }
  form.addEventListener('input', () => { if (!editor.hidden) preview(); });
  function closeEditor() { editor.hidden = true; document.body.classList.remove('locked'); }
  editor.querySelectorAll('.modal-backdrop, .folio-close').forEach(el => el.addEventListener('click', closeEditor));

  function readForm() {
    const f = new FormData(form), races = f.getAll('races');
    const auction = f.get('sale') === 'auction';
    // 籌備中：只存預告會用到的欄位（資料檔是公開的，故事、色票、價格先不放上去）
    if (f.get('status') === 'upcoming') return {
      id: String(f.get('id')).trim(), name: String(f.get('name')).trim(), nameEn: String(f.get('nameEn')).trim(), races, status: 'upcoming',
      ...(f.get('expect') ? { expect: f.get('expect') } : {}),
      ...(+f.get('cx') !== 50 || +f.get('cy') !== 50 || +f.get('cz') !== 1 ? { crop: cropOf({ x: f.get('cx'), y: f.get('cy'), z: f.get('cz') }) } : {}),
      traits: { mane: f.get('mane'), tail: f.get('tail'), pattern: f.get('pattern') },
      note: String(f.get('note')).trim(), noteEn: String(f.get('noteEn')).trim()
    };
    // 各部位色票；示意剪影用的 palette 取每個部位的第一個顏色
    const colors = {};
    for (const [k] of PARTS) { const list = parseHex(f.get('col-' + k)); if (list.length) colors[k] = list; }
    const first = (...ks) => { for (const k of ks) if (colors[k]) return colors[k][0]; return ''; };
    const coat = first('coat') || '#d9c7a6';
    const palette = { coat, mane: first('mane', 'tail') || '#6b4a32', eye: first('eye') || '#4f6b3a', mark: first('mark') || coat, extra: first('horn', 'wings', 'extra') || coat };
    return {
      id: String(f.get('id')).trim(), name: String(f.get('name')).trim(), nameEn: String(f.get('nameEn')).trim(), races,
      status: f.get('status'), price: Math.max(0, +f.get('price') || 0),
      // 定價的不存競標欄位，資料比較乾淨
      ...(auction ? { sale: 'auction', start: Math.max(0, +f.get('start') || 0), step: Math.max(0, +f.get('step') || 0), post: String(f.get('post') || '').trim(), ends: String(f.get('ends') || '') } : {}),
      // 認領者只在「已認領」時存
      ...(f.get('status') === 'adopted' && String(f.get('owner') || '').trim()
        ? { owner: String(f.get('owner')).trim(), ownerUrl: String(f.get('ownerUrl') || '').trim() } : {}),
      // 成交價：表單沒有這欄，編輯已認領的小馬時沿用原本的值，不讓它被洗掉
      ...(f.get('status') === 'adopted' && editing && editing.sold ? { sold: editing.sold } : {}),
      ...(f.get('currency') === 'USD' ? { currency: 'USD' } : {}),
      ...(f.get('sale') !== 'auction' && String(f.get('shop') || '').trim() ? { shop: String(f.get('shop')).trim() } : {}),
      // 主頁照範圍：沒調過（置中、原尺寸）就不存
      ...(f.get('cx') != null && (+f.get('cx') !== 50 || +f.get('cy') !== 50 || +f.get('cz') !== 1)
        ? { crop: cropOf({ x: f.get('cx'), y: f.get('cy'), z: f.get('cz') }) } : {}),
      traits: { mane: f.get('mane'), tail: f.get('tail'), pattern: f.get('pattern') },
      colors, palette,
      note: String(f.get('note')).trim(), noteEn: String(f.get('noteEn')).trim(),
      ...(String(f.get('inspo') || '').trim() ? { inspo: String(f.get('inspo')).replace(/\s+/g, '') } : {}),
      ...(String(f.get('story') || '').trim() ? { story: String(f.get('story')).replace(/\r/g, '').trim() } : {}),
      ...(String(f.get('storyEn') || '').trim() ? { storyEn: String(f.get('storyEn')).replace(/\r/g, '').trim() } : {})
    };
  }
  function preview() {
    const d = readForm(), img = newImage ? newImage.url : (!dropImage && editing && editing.image) || '';
    // 選競標才出現起標價、每標、貼文網址；價格欄改叫買斷價
    const up = d.status === 'upcoming';
    form.querySelectorAll('.ed-live').forEach(el => (el.hidden = up));
    form.querySelectorAll('.ed-soon').forEach(el => (el.hidden = !up));
    form.querySelectorAll('.ed-auc').forEach(el => (el.hidden = up || !isAuc(d)));
    form.querySelectorAll('.ed-fix').forEach(el => (el.hidden = up || isAuc(d)));
    form.querySelectorAll('.ed-owner').forEach(el => (el.hidden = d.status !== 'adopted'));
    $('#edPriceLabel').textContent = isAuc(d) ? '買斷價' : '價格';
    form.querySelectorAll('.ed-cur').forEach(el => (el.textContent = curOf(d)));
    if (!d.races.length && !up) d.races = ['earth'];
    $('#edPhoto').innerHTML = img ? `<img src="${esc(img)}" alt="" draggable="false" style="${cropCss(d.crop)}">` : up ? teaserArt(d) : drawCreature(d, {});
    $('#edCrop').hidden = !img;
    form.querySelectorAll('.ed-col').forEach(row => { row.querySelector('.ed-dia').innerHTML = parseHex(row.querySelector('input').value).map(h => `<i style="--c:${h}"></i>`).join(''); });
  }
  // 縮圖：最長邊 MAX_SIDE；可以印上浮水印；PNG 保留透明，其他存成 JPG
  async function shrink(file, wm) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    const g = c.getContext('2d');
    g.drawImage(bmp, 0, 0, c.width, c.height);
    if (wm && S.watermark) {
      await document.fonts.load('italic 600 40px "Cormorant Garamond"').catch(() => {});
      stamp(g, c.width, c.height, S.watermark);
    }
    const png = file.type === 'image/png', type = png ? 'image/png' : 'image/jpeg';
    const blob = await new Promise(r => c.toBlob(r, type, .86));
    return { blob, ext: png ? 'png' : 'jpg', url: URL.createObjectURL(blob) };
  }
  // 浮水印：斜斜地鋪滿整張，深色字＋淺色描邊，深色、淺色的圖上都看得到
  function stamp(g, w, h, text) {
    const fs = Math.max(18, Math.round(Math.min(w, h) / 9));
    g.save();
    g.translate(w / 2, h / 2); g.rotate(-20 * Math.PI / 180);
    g.font = `italic 600 ${fs}px "Cormorant Garamond", serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if ('letterSpacing' in g) g.letterSpacing = `${Math.round(fs * .18)}px`;
    const tw = g.measureText(text).width + fs * 2.2, th = fs * 2.6, R = Math.hypot(w, h) / 2 + tw;
    g.lineWidth = Math.max(1, fs / 20); g.lineJoin = 'round';
    g.strokeStyle = 'rgba(255,255,255,.32)'; g.fillStyle = 'rgba(58,48,41,.17)';
    let row = 0;
    for (let y = -R; y <= R; y += th, row++)
      for (let x = -R + (row % 2) * tw / 2; x <= R; x += tw) { g.strokeText(text, x, y); g.fillText(text, x, y); }
    g.restore();
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = readForm(), msg = $('#edMsg'), btn = $('#edSave');
    if (!/^\d{10}$/.test(d.id)) return (msg.textContent = '編號要是 10 位數字，例如 2026121501。');
    const up = d.status === 'upcoming';
    if (!d.races.length && !up) return (msg.textContent = '請至少選一個種族。');
    if (isAuc(d) && (!d.start || !d.step)) return (msg.textContent = '競標要填起標價和每標金額。');
    if (isAuc(d) && d.price && d.price < d.start) return (msg.textContent = '買斷價不能比起標價低。');
    if (d.post && !/^https?:\/\//.test(d.post)) return (msg.textContent = '競標貼文網址要以 https:// 開頭。');
    if (d.shop && !/^https?:\/\//.test(d.shop)) return (msg.textContent = '購買連結要以 https:// 開頭。');
    if (d.ownerUrl && !/^https?:\/\//.test(d.ownerUrl)) return (msg.textContent = '認領者主頁網址要以 https:// 開頭。');
    const oldId = editing && editing.id;
    if (up && editing && editing.status !== 'upcoming' && !confirm('改成「籌備中」會拿掉這隻的價格、色票、故事和認領紀錄，確定嗎？')) return;
    if (d.id !== oldId && [...list, ...soon].some(s => s.id === d.id)) return (msg.textContent = `編號 ${d.id} 已經有了，換一個吧。`);
    btn.disabled = true; msg.textContent = '儲存中…';
    try {
      let image = dropImage ? '' : (editing && editing.image) || '';
      if (newImage) {
        msg.textContent = '上傳圖片中…';
        const p = `img/ponies/${d.id}-${Date.now().toString(36)}.${newImage.ext}`;
        await putFile(p, b64enc(new Uint8Array(await newImage.blob.arrayBuffer())), `上傳圖片 ${d.id}`, null);
        image = p; fresh[p] = newImage.url;
      }
      if (image) d.image = image; else delete d.crop;
      // 分享頁：跟圖片一起先放好，資料才指過去；做失敗也照樣儲存，分享時改用一般連結
      let shareErr = '';
      if (!up) {
        if (editing && editing.share && shareKey(editing) === shareKey(d)) d.share = editing.share;
        else { msg.textContent = '製作分享圖中…'; try { d.share = await makeShare(d); } catch (err) { console.error(err); shareErr = '（分享圖沒做成功，可以再存一次）'; } }
      }
      msg.textContent = '更新資料中…';
      const rows = await commitList(cur => [...cur.filter(s => s.id !== oldId && s.id !== d.id), d], `${editing ? '編輯' : '新增'} ${d.id}${d.name ? ' ' + d.name : ''}`);
      // 換了圖片或移除圖片：順手刪掉舊圖檔
      const old = editing && editing.image;
      if (old && old !== image && old.startsWith('img/ponies/')) delFile(old, `刪除舊圖片 ${oldId}`).catch(() => {});
      if (editing && editing.share && (up || oldId !== d.id)) dropShare(oldId);
      closeEditor();
      await reload(rows);
      toast((useMock ? '已儲存（本機）' : '已儲存，公開網站約 1 分鐘後更新') + shareErr);
    } catch (err) {
      msg.textContent = (err.status === 401 ? '金鑰失效了，請登出再重新登入。' : '儲存失敗：' + err.message);
    } finally { btn.disabled = false; }
  });

  async function removePony(s) {
    if (!confirm(`確定要刪除 ${s.id}${s.name ? `（${s.name}）` : ''} 嗎？\n刪除後網站上就看不到牠了（GitHub 的修改紀錄裡還找得回來）。`)) return;
    try {
      toast('刪除中…');
      const rows = await commitList(cur => cur.filter(x => x.id !== s.id), `刪除 ${s.id}${s.name ? ' ' + s.name : ''}`);
      if (s.image && s.image.startsWith('img/ponies/')) await delFile(s.image, `刪除圖片 ${s.id}`).catch(() => {});
      if (s.share) await dropShare(s.id);
      closeDetail();
      await reload(rows);
      toast('已刪除');
    } catch (err) { toast('刪除失敗：' + err.message); }
  }

  // ---- 路由 ----
  function route(force) {
    let h = location.hash.slice(1) || 'home';
    if (h === 'admin') { history.replaceState(null, '', '#home'); h = 'home'; setTimeout(openLogin); }
    // #p/編號：單隻小馬的分享連結，底下的頁面用打開前的那一頁（直接開連結就用首頁）
    let pid = '';
    if (h.startsWith('p/')) { pid = h.slice(2); h = baseHash.slice(1) || 'home'; if (h.startsWith('p/')) h = 'home'; }
    const name = h === 'catalog' ? 'catalog' : 'home';
    document.querySelectorAll('.tickets a').forEach(a =>
      a.classList.toggle('on', a.dataset.page === (h === 'home-adopt' || h === 'rules' ? 'adopt' : name)));
    const top = () => window.scrollTo({ top: 0, behavior: 'instant' });
    const showPony = () => {
      if (!pid || !modal.hidden) return;
      const rows = list.slice().sort(byNew), i = rows.findIndex(s => s.id === pid);
      if (i < 0) { history.replaceState(null, '', '#' + h); toast(tx(`找不到編號 ${pid}`, `No pony numbered ${pid}`)); }
      else openDetail(rows, i);
    };
    if (name === 'catalog') { if (force !== true || page.querySelector('#grid')) { renderCatalog(); if (force !== true && !pid) top(); } showPony(); return; }
    if (force === true || !page.querySelector('.frontis')) renderHome();
    showPony();
    if (force === true || pid) return;
    if (h === 'home-adopt') $('#home-adopt').scrollIntoView({ behavior: 'smooth' });
    else if (h === 'rules') { $('#rules').scrollIntoView({ behavior: 'instant', block: 'center' }); openRules(); }
    else top();
  }
  window.addEventListener('hashchange', () => route());

  // 啟動：這台電腦記得金鑰就直接進管理模式
  const saved = localStorage.getItem(TOKEN_KEY);
  if (saved && (useMock || GH.owner)) { admin.token = saved; admin.on = true; document.body.classList.add('is-admin'); $('#adminBar').hidden = false; }
  loadList().then(rows => { setRows(rows); route(); })
    .catch(() => { page.innerHTML = `<p class="empty">${tx('資料讀取失敗，請重新整理。', 'Could not load the data. Please refresh.')}</p>`; });
})();
