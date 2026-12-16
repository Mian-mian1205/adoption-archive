(function () {
  const S = window.SITE, SP = window.SPECIES, RC = SP.races, ST = window.STATUS, T = window.TRAITS;
  // 編號＝年月日＋當天第幾隻，收錄日期直接從編號算出
  const withDate = s => ({ ...s, date: `${s.id.slice(0, 4)}-${s.id.slice(4, 6)}-${s.id.slice(6, 8)}` });
  let list = [];
  const $ = (q, el = document) => el.querySelector(q);
  const page = $('#page');
  const filters = { race: new Set(), status: new Set(), q: '', sort: 'new' };
  const byNew = (a, b) => b.id.localeCompare(a.id);
  let openList = [], openIndex = 0;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (n, cls = '') => `<svg class="ic ${cls}"><use href="#i-${n}"/></svg>`;
  const orn = (cls = '') => `<span class="orn ${cls}" aria-hidden="true"><svg viewBox="0 0 120 16"><use href="#i-orn"/></svg></span>`;
  const money = n => `${S.currency} ${n.toLocaleString('en-US')}`;
  const fresh = {};   // 剛上傳、GitHub 還沒更新好的圖片，先用本機預覽
  const art = (s, wm) => s.image
    ? `<img src="${esc(fresh[s.image] || s.image)}" alt="${esc(s.id)}" loading="lazy">`
    : drawCreature(s, { watermark: wm ? S.watermark : '' });
  // ---- 中／英切換：中文版保留英文當裝飾，英文版完全不出現中文 ----
  const LANG_KEY = 'ponyfolio-lang';
  let lang = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'zh';
  const tx = (zh, en) => lang === 'en' ? en : zh;
  const zhOnly = s => lang === 'en' ? '' : s;   // 只在中文版出現的英文裝飾
  const TE = window.TRAITS_EN;
  const stName = k => tx(ST[k].name, ST[k].en);
  const rName = v => tx(v.name, v.en);
  const tr = (g, k) => tx(T[g][k], TE[g][k]);
  const unnamed = () => tx('未命名', 'Unnamed');
  // 小馬的名字、備註：英文版用英文欄位（沒填就當作沒有）
  const pName = s => tx(s.name, s.nameEn) || '';
  const pNote = s => tx(s.note, s.noteEn) || '';

  const seal = st => `<span class="seal" style="--stc:${ST[st].color}"><span>${stName(st)}</span></span>`;
  const tailName = s => s.races.includes('seapony') ? tx('魚尾', 'Fish tail') : tr('tail', s.traits.tail);
  // 混種：顏色和圖示用第一個種族，名稱全部列出
  const rcOf = s => RC[s.races[0]];
  const raceZh = s => s.races.map(r => RC[r].name).join(' × ');
  const raceEn = s => s.races.map(r => RC[r].en).join(' × ');
  const raceName = s => tx(raceZh(s), raceEn(s));
  // 搜尋兩種語言都找得到
  const traitText = s => [T.mane[s.traits.mane], T.tail[s.traits.tail], T.pattern[s.traits.pattern],
    TE.mane[s.traits.mane], TE.tail[s.traits.tail], TE.pattern[s.traits.pattern]].join(' ');
  const acc = s => `--accent:${rcOf(s).color}`;

  // ---- 拼貼素材 ----
  // [素材, 位置, 寬, 角度, 類別]：bk＝壓在區塊後面、flat＝墨印不加陰影、m-hide＝手機隱藏
  // 擺放原則：
  //  - 膠帶、貼紙（星星、蝴蝶結）、郵票一定壓在「兩張紙的交接處」（區塊邊緣＋底下露出的紙）
  //  - 迴紋針只夾在區塊或卡片的左上角、右上角
  //  - 花草的莖底部是平切的，用 stem 從區塊底下伸出來（left/top＝莖底部的位置）
  //  - 動植物、蝴蝶在同一頁只出現一次（首頁、目錄頁各算一頁；頁首兩頁共用）
  const TL = 'left:-53px;top:-12px', TR = 'right:-53px;top:-12px', BR = 'right:-53px;bottom:-12px';   // 四個角的膠帶
  const CLIP_L = 'left:34px;top:-46px', CLIP_R = 'left:calc(100% - 62px);top:-46px';                   // 左上、右上的迴紋針
  const DECO = {
    frontis: [
      ['daisy-vintage', 'left:30px;top:34px', 170, -40, 'bk stem'],
      ['washi-p7', BR, 130, -45, ''],
      ['pclip-gold', CLIP_R, 24, 4, ''],
      ['star-a', 'left:-64px;top:230px', 42, -8, 'm-hide'],
      ['wax-bronze', 'left:-78px;bottom:40px', 78, -10, 'm-hide'],
    ],
    recent: [
      ['alyssum', 'left:calc(100% - 40px);top:46px', 210, 85, 'bk stem'],
      ['tape-a10', TL, 130, -45, ''],
      ['heart-b', 'left:-56px;top:calc(18% + 130px)', 42, 10, 'm-hide'],
      ['binder-dark', 'left:calc(100% - 120px);top:-62px', 58, 3, ''],
    ],
    subs: [
      ['gypso-dried', 'left:calc(100% - 44px);top:150px', 150, -5, 'bk stem'],
      ['bow-linen', 'left:-50px;top:-46px', 96, -12, ''],
      ['bulldog-a', 'left:calc(100% - 110px);top:-46px', 68, 2, ''],
      ['wax-green', 'left:-88px;bottom:60px', 76, 8, 'm-hide'],
    ],
    adopt: [
      ['daisy-pressed', 'left:-54px;top:-60px', 120, -10, ''],
      ['washi-p14', TR, 130, 45, ''],
      ['star-c', 'left:-24px;top:calc(25% + 50px)', 42, 8, 'm-hide'],
    ],
    catalog: [
      ['card-grid-heart', 'left:-150px;top:30%', 165, -12, 'bk m-hide'],
      ['card-kraft-flower', 'right:-120px;top:40%', 160, 10, 'bk m-hide'],
      ['daisy-vintage', 'left:30px;top:34px', 170, -40, 'bk stem'],
      ['gypso-dried', 'left:46px;top:calc(100% - 44px)', 150, -170, 'bk stem'],
      ['washi-gingham', TR, 124, 45, ''],
      ['star-d', 'left:-24px;top:calc(46% + 70px)', 42, -6, 'm-hide'],
      ['bow-ribbon', 'left:-84px;top:calc(76% + 30px)', 86, -10, 'm-hide'],
      ['wax-crest', 'right:-80px;top:calc(20% + 60px)', 74, 10, 'm-hide'],
    ],
    folio: [],
  };
  // 素材來源：底紙（img/scrap，預先轉好的 WebP）、原本的花草與拼貼角（img/kit），其他小物是使用者新給的素材（img/deco）
  const KIT = new Set(['daisy-pressed', 'daisy-vintage', 'alyssum', 'gypso-dried', 'fern-green', 'news-fr']);
  // 花草莖底部在圖片寬度的哪個位置（%）
  const STEMX = { 'daisy-vintage': 52, alyssum: 79, 'gypso-dried': 2, 'fern-green': 98 };  // 有紙紋濾鏡的大張紙、手寫信已預先轉成 WebP 圖片（瀏覽器不用每次即時運算紙紋）
  const RASTER = new Set(['big-news', 'big-lined', 'news-eng', 'big-script', 'big-grid', 'big-kraft',
    'big-book', 'letter-a']);
  const srcOf = n => RASTER.has(n) ? `img/scrap/${n}.webp` : KIT.has(n) ? `img/kit/${n}.webp` : `img/deco/${n}.webp`;
  const piece = (n, cls, style) =>
    `<img class="${cls}" src="${srcOf(n)}" alt="" aria-hidden="true" loading="lazy" decoding="async" style="${style}">`;  const deco = key => DECO[key].map(([n, pos, w, r, cls]) => piece(n, 'dc ' + cls, `${pos};--w:${w}px;--r:${r}deg${STEMX[n] != null ? `;--ox:${STEMX[n]}%` : ''}`)).join('');

  // 背景：中間留底色，四周一圈拼貼紙片（放大、歪斜、露出多寡不一），邊緣點綴幾枝花草（固定亂數，每次排法一樣）
  const FRAME = ['big-news', 'big-kraft', 'letter-a', 'big-book', 'news-fr', 'big-grid', 'big-script', 'news-eng', 'big-lined'];
  const ASP = { 'big-news': 1.32, 'big-kraft': 1.08, 'letter-a': 1.32, 'big-book': 1.4, 'news-fr': 1.1, 'big-grid': 1.05, 'big-script': 1.26, 'news-eng': 1.17, 'big-lined': 1.24 };
  // 底紙邊緣的花草：[素材, 寬, 左右, 在整頁高度的位置]
  const EDGE_PLANTS = [['leaf-paper', 76, 0, .1],['sprig-d', 84, 1, .34], ['flower-dried', 96, 0, .6], ['sprig-a', 80, 1, .86]];
  const bg = $('.scrapbg'), top_ = $('.scraptop'), site = $('.site');
  function scatter() {
    const W = document.documentElement.clientWidth, H = site.offsetTop + site.offsetHeight + 40;
    const gut = site.getBoundingClientRect().left;
    const k = W < 700 ? .6 : W < 1100 ? .8 : W > 1700 ? 1.15 : 1;
    let s = 20261215, out = '';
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
      const a = Math.abs(rot * Math.PI / 180), cx = x + w / 2, cy = y + h / 2;
      const hw = (w * Math.cos(a) + h * Math.sin(a)) / 2, hh = (w * Math.sin(a) + h * Math.cos(a)) / 2;
      return !txt.some(([l, t, r, b]) => cx + hw > l - M && cx - hw < r + M && cy + hh > t - M && cy - hh < b + M);
    };
    const place = (n, x, y, w, h, rot) => { if (clear(x, y, w, h, rot)) out += put(n, x, y, w, rot); };
    // 外圈紙片的位置基準、往內伸的範圍
    const bx = narrow ? 10 : Math.round(Math.min(60, Math.max(24, gut * .18))), by = narrow ? 10 : Math.round(Math.min(48, bx * .8));
    const amp = narrow ? 10 : Math.min(110, gut * .35);
    let i = 0;
    // 1. 外圈拼貼：紙片放大、角度歪得比較多，每張露出多少不一定（多半一小條，偶爾露一大塊或只露一角）
    const fw = (narrow ? 260 : 420) * k, reach = narrow ? 30 : amp + 150;
    for (const side of [0, 1]) {
      let y = -fw * (.3 + rnd() * .4);
      while (y < H) {
        const n = FRAME[i++ % FRAME.length], w = fw * (.7 + rnd() * .7), h = w * ASP[n];
        const x = bx + 16 + rnd() * rnd() * reach - w;
        place(n, side ? W - x - w : x, y, w, h, tilt(3, 24));
        y += h * (narrow ? 1.5 : .3 + rnd() * .5);   // 手機只露一條細邊，放稀一點就好
      }
    }
    for (const side of [0, 1]) {
      let x = bx + rnd() * 120;
      while (x < W - bx - 60) {
        const n = FRAME[i++ % FRAME.length], w = fw * (.7 + rnd() * .6), h = w * ASP[n];
        const show = 16 + rnd() * rnd() * (narrow ? 20 : 90);
        const y = side ? H - by - show : by + show - h;
        place(n, x, y, w, h, tilt(3, 24));
        x += w * (.35 + rnd() * .45);
      }
    }
    // 四個角各疊兩張大的，角度更歪
    for (const [cx, cy] of [[0, 0], [W, 0], [0, H], [W, H]]) for (let j = 0; j < 2; j++) {
      const n = FRAME[i++ % FRAME.length], w = fw * (1.1 + rnd() * .4), h = w * ASP[n];
      place(n, cx - w / 2 + (cx ? -1 : 1) * rnd() * 90, cy - h / 2 + (cy ? -1 : 1) * rnd() * 90, w, h, tilt(12, 38));
    }
    // 2. 上層：邊緣幾枝花草，不靠近文字
    if (gut > 90) {
      for (const [n, w0, side, f] of EDGE_PLANTS) {
        const w = w0 * k, x = bx - w * .45;
        place(n, side ? W - x - w : x, 120 + (H - 360) * f, w, w * 1.3, tilt(4, 16));
      }
    }
    bg.style.height = top_.style.height = H + 'px';
    bg.innerHTML = out;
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
    $('#siteNameEn').textContent = zhOnly(S.nameEn);
    $('#siteNameEn').hidden = lang === 'en';
    $('#siteTagline').textContent = tx(S.tagline, S.taglineEn);
    $('#footerText').textContent = tx(`${S.nameEn} · ${S.name}`, S.nameEn);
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
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'en' ? 'zh' : 'en';
    localStorage.setItem(LANG_KEY, lang);
    applyStatic();
    const y = window.scrollY;
    if (list.length) route(true);
    if (!modal.hidden) drawDetail();
    window.scrollTo({ top: y, behavior: 'instant' });
  });

  const secTitle = (zh, en) => `<h3 class="sec-title"><span>${tx(zh, en)}</span>${zhOnly(`<em>${en}</em>`)}</h3>`;

  // ---- 標本卡 ----
  function card(s) {
    const rc = rcOf(s), st = ST[s.status];
    return `<button class="plate st-${s.status}" style="${acc(s)}" data-id="${s.id}"><i class="pclip"></i>
      <span class="window"><span class="photo">${art(s, true)}</span></span>
      <span class="plate-no">No. ${s.id}</span>
      ${s.status !== 'available' ? seal(s.status) : ''}
      <span class="plate-name">${pName(s) ? esc(pName(s)) : `<em>${unnamed()}</em>`} <small>${s.sex}</small></span>
      <span class="plate-sub">${icon(rc.icon)} ${raceName(s)}${zhOnly(`<i> · ${raceEn(s)}</i>`)}</span>
      <span class="plate-foot">
        <span class="status" style="--stc:${st.color}"><i class="dot"></i>${stName(s.status)}</span>
        ${s.status === 'available' ? `<b class="price">${money(s.price)}</b>` : ''}
      </span>
    </button>`;
  }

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
          ${zhOnly(`<span class="display-script">${SP.nameEn}</span>`)}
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
            <span>${pName(featured) ? esc(pName(featured)) + ' · ' : ''}${raceName(featured)} ${featured.sex} · ${money(featured.price)}</span>
          </figcaption>
        </figure>
      </section>

      <section class="sheet chapter">${deco('recent')}
        ${secTitle('最新收錄', 'Recent Entries')}
        ${orn('orn-c')}
        <div class="grid grid-4">${latest.map(card).join('')}</div>
        <p class="more"><a href="#catalog">${tx(`查看全部 ${list.length} 隻 →`, `View all ${list.length} ponies →`)}</a></p>
      </section>

      <section class="sheet chapter">${deco('subs')}
        ${secTitle('種族分類', 'The Races')}
        ${orn('orn-c')}
        <div class="subs">
          ${Object.entries(RC).map(([k, v]) => {
            const n = list.filter(s => s.races.includes(k)).length;
            return `<a class="sub-card" href="#catalog" data-race="${k}" style="--accent:${v.color}">
              <span class="medal pat"><span class="medal-in">${icon(v.icon)}</span></span>
              <b>${rName(v)}</b>
              ${zhOnly(`<i>${v.en}</i>`)}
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
          <li class="tag"><span class="tag-no">STEP 02</span><span class="step-ic">${icon('chat')}</span><b>${tx('私訊編號', 'Message')}</b><p>${tx('把編號私訊給我，確認還能認領。', 'Send me the number so I can check it is still available.')}</p></li>
          <li class="tag"><span class="tag-no">STEP 03</span><span class="step-ic">${icon('seal')}</span><b>${tx('完成登記', 'Adopt')}</b><p>${tx('付款後交付高解析圖檔，並在目錄登記為已認領。', 'After payment you receive the high-res file, and the pony is marked as adopted.')}</p></li>
        </ol>
        <p class="contact">${S.contact.map(c => `<span>${esc(c.type)}<b>${esc(c.value)}</b></span>`).join('<i>✦</i>')}</p>
      </section>`;

    page.querySelectorAll('.sub-card').forEach(a => a.addEventListener('click', () => {
      filters.race = new Set([a.dataset.race]); filters.status.clear(); filters.q = '';
    }));
    bindCards(latest);
    rescatter();
    $('.front-fig', page).addEventListener('click', () => openDetail([featured], 0));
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
            ${Object.entries(ST).map(([k, v]) => chip('status', k, `<i class="dot"></i>${stName(k)}`, v.color)).join('')}
          </div>
          <div class="frow frow-tools">
            <label class="search">${icon('search')}<input id="q" type="search" placeholder="${tx('搜尋編號、名字、特徵', 'Search number, name, traits')}" value="${esc(filters.q)}"></label>
            <div class="sort">
              ${[['new', tx('最新', 'Newest')], ['old', tx('最早', 'Oldest')], ['price', tx('價格', 'Price')]].map(([k, n]) =>
                `<button class="sbtn ${filters.sort === k ? 'on' : ''}" data-sort="${k}">${n}</button>`).join('')}
            </div>
            <button class="clear" id="clear">${tx('清除篩選', 'Clear filters')}</button>
          </div>
        </div>
        <p class="count" id="count"></p>
        <div class="grid" id="grid"></div>
      </section>`;

    page.querySelectorAll('.fchip').forEach(b => b.addEventListener('click', () => {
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
      filters.race.clear(); filters.status.clear(); filters.q = ''; renderCatalog();
    });
    drawGrid();
  }

  function drawGrid() {
    const q = filters.q.toLowerCase();
    let rows = list.filter(s =>
      (!filters.race.size || s.races.some(r => filters.race.has(r))) &&
      (!filters.status.size || filters.status.has(s.status)) &&
      (!q || [s.id, s.name, s.nameEn, traitText(s), raceZh(s), raceEn(s)].join(' ').toLowerCase().includes(q)));
    if (filters.sort === 'new') rows.sort(byNew);
    if (filters.sort === 'old') rows.sort((a, b) => a.id.localeCompare(b.id));
    if (filters.sort === 'price') rows.sort((a, b) => b.price - a.price);
    $('#count').textContent = tx(`共 ${rows.length} 隻`, `${rows.length} ${rows.length === 1 ? 'pony' : 'ponies'}`);
    $('#grid').innerHTML = rows.length ? rows.map(card).join('') : `<p class="empty">${tx('這一頁還是空白的，換個條件試試。', 'This page is still blank. Try other filters.')}</p>`;
    bindCards(rows);
    rescatter();
  }

  function bindCards(rows) {
    page.querySelectorAll('.plate').forEach(c => c.addEventListener('click', () => {
      openDetail(rows, rows.findIndex(s => s.id === c.dataset.id));
    }));
  }

  // ---- 詳情 ----
  const modal = $('#modal'), folio = $('#folio');
  function openDetail(rows, i) {
    openList = rows; openIndex = i;
    drawDetail();
    modal.hidden = false;
    document.body.classList.add('locked');
  }
  function closeDetail() { modal.hidden = true; document.body.classList.remove('locked'); }

  function drawDetail() {
    const s = openList[openIndex];
    const rc = rcOf(s), st = ST[s.status];
    folio.style.setProperty('--accent', rc.color);
    folio.scrollTop = 0;
    const swatch = window.PALETTE
      .map(([k, n, en]) => `<li><i style="background:${s.palette[k]}"></i><span>${tx(n, en)}</span><code>${s.palette[k].toUpperCase()}</code></li>`).join('');
    const traitRows = [[tx('種族', 'Race'), `${raceName(s)}${zhOnly(` <i class="en">${raceEn(s)}</i>`)}`], [tx('鬃毛', 'Mane'), tr('mane', s.traits.mane)], [tx('尾巴', 'Tail'), tailName(s)], [tx('花紋', 'Marks'), tr('pattern', s.traits.pattern)]]
      .map(([n, v]) => `<tr><th>${n}</th><td>${v}</td></tr>`).join('');
    $('#folioBody').innerHTML = `${deco('folio')}
      <div class="folio-art">
        <img class="ftape" src="img/deco/washi-p19.webp" alt="" aria-hidden="true">
        <div class="window big"><div class="photo">${art(s, true)}</div></div>
        ${s.status !== 'available' ? seal(s.status) : ''}
        <p class="caption">${tx('— 圖為示意，認領後交付無浮水印高解析檔 —', '— Preview only. Adopters receive the full-res file without watermark —')}</p>
      </div>
      <div class="folio-text">
        <p class="kicker">No. &nbsp;·&nbsp; ${raceEn(s)}</p>
        <h2 id="folioTitle" class="display-id">${s.id}</h2>
        <p class="folio-name">${pName(s) ? esc(pName(s)) : unnamed()} <span>${s.sex}</span> · ${raceName(s)}</p>
        <p class="folio-rar">${icon(rc.icon)} ${tx('誕生於', 'Born')} ${s.date.replace(/-/g, ' / ')}</p>
        ${orn()}
        <table class="traits">${traitRows}</table>
        <h4>${tx('色票 <i>Colour Chart</i>', 'Colour Chart')}</h4>
        <ul class="swatches">${swatch}</ul>
        ${pNote(s) ? `<p class="note">${tx(`「${esc(pNote(s))}」`, `“${esc(pNote(s))}”`)}</p>` : ''}
        <div class="deal">
          <span class="status" style="--stc:${st.color}"><i class="dot"></i>${stName(s.status)}</span>
          ${s.status === 'available' ? `<span class="price big">${money(s.price)}</span>` : ''}
          <span class="date">${tx('編號', 'No.')} ${s.id}</span>
        </div>
        <button class="btn btn-solid copy" ${s.status === 'adopted' ? 'disabled' : ''}>${icon('copy')}${s.status === 'adopted' ? tx('已被認領', 'Already adopted') : tx('複製編號，私訊認領', 'Copy number to adopt')}</button>
        ${admin.on ? `<div class="admin-acts"><button class="btn btn-line" data-edit="${s.id}">${icon('quill')}編輯</button><button class="btn btn-line danger" data-del="${s.id}">刪除</button></div>` : ''}
      </div>`;
    if (admin.on) {
      $('[data-edit]', modal).addEventListener('click', () => { closeDetail(); openEditor(s); });
      $('[data-del]', modal).addEventListener('click', () => removePony(s));
    }
    $('#prevBtn').hidden = openList.length < 2;
    $('#nextBtn').hidden = openList.length < 2;
    $('.copy', modal).addEventListener('click', () => {
      const text = tx(`你好，我想認領 ${s.id}${s.name ? `（${s.name}）` : ''}`, `Hi! I'd like to adopt ${s.id}${s.nameEn ? ` (${s.nameEn})` : ''}.`);
      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(
        () => toast(tx('已複製：', 'Copied: ') + text),
        () => toast(tx('請手動複製編號：', 'Please copy the number: ') + s.id));
    });
  }

  function step(d) { openIndex = (openIndex + d + openList.length) % openList.length; drawDetail(); }
  $('#prevBtn').addEventListener('click', () => step(-1));
  $('#nextBtn').addEventListener('click', () => step(1));
  modal.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeDetail));
  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeDetail();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  let tt;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(tt); tt = setTimeout(() => (t.hidden = true), 2600);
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
    list = (rows || await loadList()).map(withDate);
    route(true);
  }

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
  let editing = null, newImage = null, dropImage = false;
  const today = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  const nextId = () => {
    const p = today(), n = list.filter(s => s.id.startsWith(p)).map(s => +s.id.slice(8));
    return p + String((n.length ? Math.max(...n) : 0) + 1).padStart(2, '0');
  };
  const opts = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('');
  function openEditor(s) {
    editing = s; newImage = null; dropImage = false;
    const d = s || { id: nextId(), name: '', races: [], sex: '♀', status: 'available', price: 1200,
      traits: { mane: 'short', tail: 'long', pattern: 'none' },
      palette: { coat: '#d9c7a6', mane: '#6b4a32', eye: '#4f6b3a', mark: '#f3ead6', extra: '#d9c7a6' }, note: '' };
    $('#editTitle').textContent = s ? `編輯 ${s.id}` : '新增孩子';
    form.innerHTML = `
      <div class="ed-grid">
        <div class="ed-art">
          <div class="window"><span class="photo" id="edPhoto"></span></div>
          <label class="btn btn-line ed-file">${icon('copy')}選擇圖片<input type="file" id="edFile" accept="image/png,image/jpeg,image/webp" hidden></label>
          <button type="button" class="clear" id="edDrop"${d.image ? '' : ' hidden'}>移除圖片，改用示意剪影</button>
          <p class="ed-hint">圖片會自動縮到最長邊 1600px 再上傳。</p>
        </div>
        <div class="ed-fields">
          <label class="ed-row"><span>編號</span><input name="id" value="${esc(d.id)}" pattern="\\d{10}" required inputmode="numeric"><em>年月日＋當天第幾隻</em></label>
          <label class="ed-row"><span>名字</span><input name="name" value="${esc(d.name)}" placeholder="可以留空"></label>
          <label class="ed-row"><span>英文名字</span><input name="nameEn" value="${esc(d.nameEn)}" placeholder="英文版顯示用，可以留空"></label>
          <div class="ed-row"><span>性別</span>${['♀', '♂', ''].map(v => `<label class="ed-pill"><input type="radio" name="sex" value="${v}"${d.sex === v ? ' checked' : ''}>${v || '不設定'}</label>`).join('')}</div>
          <div class="ed-row ed-races"><span>種族</span><div>${Object.entries(RC).map(([k, v]) => `<label class="ed-pill" style="--fc:${v.color}"><input type="checkbox" name="races" value="${k}"${d.races.includes(k) ? ' checked' : ''}>${icon(v.icon)}${v.name}</label>`).join('')}<em>可以複選＝混種</em></div></div>
          <div class="ed-row"><span>狀態</span>${Object.entries(ST).map(([k, v]) => `<label class="ed-pill" style="--fc:${v.color}"><input type="radio" name="status" value="${k}"${d.status === k ? ' checked' : ''}>${v.name}</label>`).join('')}</div>
          <label class="ed-row"><span>價格</span><input name="price" type="number" min="0" step="50" value="${d.price}" required><em>${S.currency}</em></label>
          <div class="ed-row"><span>外觀</span>
            <select name="mane" aria-label="鬃毛">${opts(T.mane, d.traits.mane)}</select>
            <select name="tail" aria-label="尾巴">${opts(T.tail, d.traits.tail)}</select>
            <select name="pattern" aria-label="花紋">${opts(T.pattern, d.traits.pattern)}</select><em>示意剪影用</em></div>
          <div class="ed-row"><span>色票</span>${window.PALETTE.map(([k, n]) => `<label class="ed-color"><input type="color" name="c-${k}" value="${d.palette[k]}">${n}</label>`).join('')}</div>
          <label class="ed-row"><span>備註</span><textarea name="note" rows="2" placeholder="一句話介紹，可以留空">${esc(d.note)}</textarea></label>
          <label class="ed-row"><span>英文備註</span><textarea name="noteEn" rows="2" placeholder="英文版顯示用，可以留空">${esc(d.noteEn)}</textarea></label>
        </div>
      </div>
      <p class="ed-msg" id="edMsg"></p>
      <div class="ed-foot"><button type="button" class="btn btn-line" data-close>取消</button><button type="submit" class="btn btn-solid" id="edSave">儲存</button></div>`;
    form.querySelector('[data-close]').addEventListener('click', closeEditor);
    $('#edFile').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      newImage = await shrink(f); dropImage = false; $('#edDrop').hidden = false; preview();
    });
    $('#edDrop').addEventListener('click', () => { newImage = null; dropImage = true; $('#edFile').value = ''; $('#edDrop').hidden = true; preview(); });
    preview();
    editor.hidden = false; document.body.classList.add('locked');
    editor.querySelector('.folio').scrollTop = 0;
  }
  form.addEventListener('input', () => { if (!editor.hidden) preview(); });
  function closeEditor() { editor.hidden = true; document.body.classList.remove('locked'); }
  editor.querySelectorAll('.modal-backdrop, .folio-close').forEach(el => el.addEventListener('click', closeEditor));

  function readForm() {
    const f = new FormData(form), races = f.getAll('races');
    return {
      id: String(f.get('id')).trim(), name: String(f.get('name')).trim(), nameEn: String(f.get('nameEn')).trim(), races, sex: f.get('sex') || '',
      status: f.get('status'), price: Math.max(0, +f.get('price') || 0),
      traits: { mane: f.get('mane'), tail: f.get('tail'), pattern: f.get('pattern') },
      palette: Object.fromEntries(window.PALETTE.map(([k]) => [k, f.get('c-' + k)])),
      note: String(f.get('note')).trim(), noteEn: String(f.get('noteEn')).trim()
    };
  }
  function preview() {
    const d = readForm(), img = newImage ? newImage.url : (!dropImage && editing && editing.image) || '';
    if (!d.races.length) d.races = ['earth'];
    $('#edPhoto').innerHTML = img ? `<img src="${esc(img)}" alt="">` : drawCreature(d, {});
  }
  // 縮圖：最長邊 1600px；PNG 保留透明，其他存成 JPG
  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const png = file.type === 'image/png', type = png ? 'image/png' : 'image/jpeg';
    const blob = await new Promise(r => c.toBlob(r, type, .9));
    return { blob, ext: png ? 'png' : 'jpg', url: URL.createObjectURL(blob) };
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const d = readForm(), msg = $('#edMsg'), btn = $('#edSave');
    if (!/^\d{10}$/.test(d.id)) return (msg.textContent = '編號要是 10 位數字，例如 2026121501。');
    if (!d.races.length) return (msg.textContent = '請至少選一個種族。');
    const oldId = editing && editing.id;
    if (d.id !== oldId && list.some(s => s.id === d.id)) return (msg.textContent = `編號 ${d.id} 已經有了，換一個吧。`);
    btn.disabled = true; msg.textContent = '儲存中…';
    try {
      let image = dropImage ? '' : (editing && editing.image) || '';
      if (newImage) {
        msg.textContent = '上傳圖片中…';
        const p = `img/ponies/${d.id}-${Date.now().toString(36)}.${newImage.ext}`;
        await putFile(p, b64enc(new Uint8Array(await newImage.blob.arrayBuffer())), `上傳圖片 ${d.id}`, null);
        image = p; fresh[p] = newImage.url;
      }
      if (image) d.image = image;
      msg.textContent = '更新資料中…';
      const rows = await commitList(cur => [...cur.filter(s => s.id !== oldId && s.id !== d.id), d], `${editing ? '編輯' : '新增'} ${d.id}${d.name ? ' ' + d.name : ''}`);
      // 換了圖片或移除圖片：順手刪掉舊圖檔
      const old = editing && editing.image;
      if (old && old !== image && old.startsWith('img/ponies/')) delFile(old, `刪除舊圖片 ${oldId}`).catch(() => {});
      closeEditor();
      await reload(rows);
      toast(useMock ? '已儲存（本機）' : '已儲存，公開網站約 1 分鐘後更新');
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
      closeDetail();
      await reload(rows);
      toast('已刪除');
    } catch (err) { toast('刪除失敗：' + err.message); }
  }

  // ---- 路由 ----
  function route(force) {
    let h = location.hash.slice(1) || 'home';
    if (h === 'admin') { history.replaceState(null, '', '#home'); h = 'home'; setTimeout(openLogin); }
    const name = h === 'catalog' ? 'catalog' : 'home';
    document.querySelectorAll('.tickets a').forEach(a =>
      a.classList.toggle('on', a.dataset.page === (h === 'home-adopt' ? 'adopt' : name)));
    const top = () => window.scrollTo({ top: 0, behavior: 'instant' });
    if (name === 'catalog') { if (force !== true || page.querySelector('#grid')) { renderCatalog(); if (force !== true) top(); } return; }
    if (force === true || !page.querySelector('.frontis')) renderHome();
    if (force === true) return;
    if (h === 'home-adopt') $('#home-adopt').scrollIntoView({ behavior: 'smooth' });
    else top();
  }
  window.addEventListener('hashchange', () => route());

  // 啟動：這台電腦記得金鑰就直接進管理模式
  const saved = localStorage.getItem(TOKEN_KEY);
  if (saved && (useMock || GH.owner)) { admin.token = saved; admin.on = true; document.body.classList.add('is-admin'); $('#adminBar').hidden = false; }
  loadList().then(rows => { list = rows.map(withDate); route(); })
    .catch(() => { page.innerHTML = `<p class="empty">${tx('資料讀取失敗，請重新整理。', 'Could not load the data. Please refresh.')}</p>`; });
})();
