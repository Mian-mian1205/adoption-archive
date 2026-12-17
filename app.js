(function () {
  const S = window.SITE, SP = window.SPECIES, RC = SP.races, ST = window.STATUS, T = window.TRAITS;
  // 編號＝年月日＋當天第幾隻，收錄日期直接從編號算出
  const withDate = s => ({ ...s, date: `${s.id.slice(0, 4)}-${s.id.slice(4, 6)}-${s.id.slice(6, 8)}` });
  let list = [];
  const $ = (q, el = document) => el.querySelector(q);
  const page = $('#page');
  const filters = { race: new Set(), status: new Set(), sale: new Set(), q: '', sort: 'new' };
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
  // ---- 中／英切換：中文版保留英文當裝飾，英文版完全不出現中文 ----
  const LANG_KEY = 'ponyfolio-lang';
  let lang = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'zh';
  const tx = (zh, en) => lang === 'en' ? en : zh;
  const TE = window.TRAITS_EN;
  const stName = k => tx(ST[k].name, ST[k].en);
  const rName = v => tx(v.name, v.en);
  const tr = (g, k) => tx(T[g][k], TE[g][k]);
  const unnamed = () => tx('未命名', 'Unnamed');
  // 小馬的名字、備註：英文版用英文欄位（沒填就當作沒有）
  const pName = s => tx(s.name, s.nameEn) || '';
  const pNote = s => tx(s.note, s.noteEn) || '';

  const seal = st => `<span class="seal" style="--stc:${ST[st].color}"><span>${stName(st)}</span></span>`;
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
  // 擺放原則（2026-12-18 使用者確認）：
  //  - 所有小物都放在區塊外面的左右空白處，不壓在區塊（大框）的邊上
  //  - 空白處放不下（視窗太窄）就不顯示，見 fitDeco()
  //  - 動植物在同一頁只出現一次（首頁、目錄頁各算一頁）
  // 每項：[素材, 左 L／右 R, 離區塊上緣多遠, 寬, 角度]
  const DECO = {
    frontis: [
      ['daisy-vintage', 'L', '30px', 104, -12],
      ['star-a', 'L', '62%', 42, -8],
      ['wax-bronze', 'R', '40px', 76, -10],
      ['washi-p7', 'R', '52%', 120, -35],
    ],
    recent: [
      ['tape-a10', 'L', '40px', 120, -30],
      ['heart-b', 'L', '60%', 42, 10],
      ['alyssum', 'R', '20px', 112, 8],
      ['binder-dark', 'R', '68%', 54, 12],
    ],
    subs: [
      ['bow-linen', 'L', '30px', 90, -12],
      ['wax-green', 'L', '62%', 72, 8],
      ['gypso-dried', 'R', '40px', 104, -8],
      ['bulldog-a', 'R', '70%', 60, -8],
    ],
    adopt: [
      ['daisy-pressed', 'L', '20px', 104, -10],
      ['star-c', 'L', '62%', 42, 8],
      ['washi-p14', 'R', '30%', 120, 35],
    ],
    catalog: [
      ['daisy-vintage', 'L', '30px', 104, -12],
      ['card-grid-heart', 'L', '22%', 104, -6],
      ['star-d', 'L', '52%', 42, -6],
      ['bow-ribbon', 'L', '76%', 86, -10],
      ['washi-gingham', 'R', '40px', 120, 35],
      ['wax-crest', 'R', '16%', 74, 10],
      ['card-kraft-flower', 'R', '38%', 104, 6],
      ['gypso-dried', 'R', '68%', 104, -8],
    ],
    folio: [],
  };
  const DECO_GAP = 34;   // 小物和區塊之間至少留多少空隙（px）
  // 素材來源：底紙（img/scrap，預先轉好的 WebP）、原本的花草與拼貼角（img/kit），其他小物是使用者新給的素材（img/deco）
  const KIT = new Set(['daisy-pressed', 'daisy-vintage', 'alyssum', 'gypso-dried', 'news-fr']);
  // 花草莖底部在圖片寬度的哪個位置（%）
  // 有紙紋濾鏡的大張紙、手寫信已預先轉成 WebP 圖片（瀏覽器不用每次即時運算紙紋）
  const RASTER = new Set(['big-news', 'big-lined', 'news-eng', 'big-script', 'big-grid', 'big-kraft',
    'big-book', 'letter-a']);
  const srcOf = n => RASTER.has(n) ? `img/scrap/${n}.webp` : KIT.has(n) ? `img/kit/${n}.webp` : `img/deco/${n}.webp`;
  const piece = (n, cls, style) =>
    `<img class="${cls}" src="${srcOf(n)}" alt="" aria-hidden="true" loading="lazy" decoding="async" style="${style}">`;
  const deco = key => DECO[key].map(([n, side, top, w, r]) =>
    piece(n, 'dc side side-' + side, `${side === 'L' ? 'right' : 'left'}:calc(100% + var(--push, ${DECO_GAP}px));top:${top};--w:${w}px;--r:${r}deg`)).join('');
  // 卡片上的名字不換行：太長就把字縮小到剛好放得下（最小 10px）
  function fitNames() {
    document.querySelectorAll('.plate-name').forEach(el => {
      el.style.fontSize = '';
      const box = el.parentElement.clientWidth;
      let fs = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > box && fs > 10) el.style.fontSize = (fs -= .5) + 'px';
    });
  }
  // 左右空白放不下的小物先藏起來（整個要在畫面內，旋轉後的外框也算）
  function fitDeco() {
    const W = document.documentElement.clientWidth;
    document.querySelectorAll('.dc.side').forEach(el => {
      el.classList.remove('off'); el.style.removeProperty('--push');
      // 旋轉後外框會變大，量實際距離，不夠 DECO_GAP 就再往外推
      const s = el.closest('.sheet, .masthead, section') || el.parentElement, sr = s.getBoundingClientRect();
      let r = el.getBoundingClientRect();
      const d = el.classList.contains('side-L') ? sr.left - r.right : r.left - sr.right;
      if (d < DECO_GAP) { el.style.setProperty('--push', `${DECO_GAP * 2 - d}px`); r = el.getBoundingClientRect(); }
      if (r.left < 6 || r.right > W - 6) el.classList.add('off');
    });
  }

  // 背景：中間留底色，四周一圈拼貼紙片（放大、歪斜、露出多寡不一），邊緣點綴幾枝花草（固定亂數，每次排法一樣）
  const FRAME = ['big-news', 'big-kraft', 'letter-a', 'big-book', 'news-fr', 'big-grid', 'big-script', 'news-eng', 'big-lined'];
  const ASP = { 'big-news': 1.32, 'big-kraft': 1.08, 'letter-a': 1.32, 'big-book': 1.4, 'news-fr': 1.1, 'big-grid': 1.05, 'big-script': 1.26, 'news-eng': 1.17, 'big-lined': 1.24 };
  // 底紙邊緣的花草：[素材, 寬, 左右, 在整頁高度的位置]
  const EDGE_PLANTS = [['leaf-paper', 76, 0, .1],['sprig-d', 84, 1, .34], ['flower-dried', 96, 0, .6], ['sprig-a', 80, 1, .86]];
  const bg = $('.scrapbg'), top_ = $('.scraptop'), site = $('.site');
  function scatter() {
    fitNames();
    fitDeco();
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
  $('#langBtn').addEventListener('click', () => {
    lang = lang === 'en' ? 'zh' : 'en';
    localStorage.setItem(LANG_KEY, lang);
    applyStatic();
    const y = window.scrollY;
    if (list.length) route(true);
    if (!modal.hidden) drawDetail();
    window.scrollTo({ top: y, behavior: 'instant' });
  });

  const secTitle = (zh, en) => `<h3 class="sec-title"><span>${tx(zh, en)}</span></h3>`;

  // ---- 標本卡 ----
  function card(s) {
    const rc = rcOf(s), st = ST[s.status];
    return `<button class="plate st-${s.status}" style="${acc(s)}" data-id="${s.id}"><i class="pclip"></i>
      <span class="window"><span class="photo">${art(s, true)}</span></span>
      <span class="plate-no">No. ${s.id}</span>
      ${s.status !== 'available' ? seal(s.status) : ''}
      <span class="plate-name">${pName(s) ? esc(pName(s)) : `<em>${unnamed()}</em>`} <small>${s.sex}</small></span>
      <span class="plate-sub">${icon(rc.icon)} ${raceName(s)}</span>
      <span class="plate-foot">
        <span class="status" style="--stc:${st.color}"><i class="dot"></i>${stName(s.status)}</span>
        ${s.status === 'available' ? `<b class="price">${priceTag(s)}</b>` : ''}
        ${s.status === 'adopted' && s.owner ? `<span class="owner">${esc(s.owner)}</span>` : ''}
      </span>
      ${showEnds(s) ? `<span class="plate-ends">${endsPast(s.ends) ? tx('結標時間請看貼文', 'See post for end time') : tx(`預計 ${endsShort(s.ends)} 結標`, `Ends around ${endsShort(s.ends)}`)}</span>` : ''}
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
            <span>${pName(featured) ? esc(pName(featured)) + ' · ' : ''}${raceName(featured)} ${featured.sex} · ${priceTag(featured)}</span>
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
      filters.race = new Set([a.dataset.race]); filters.status.clear(); filters.sale.clear(); filters.q = '';
    }));
    bindCards(latest);
    bindRules();
    rescatter();
    $('.front-fig', page).addEventListener('click', () => openDetail([featured], 0));
  }

  // ---- 領養規則：按按鈕，卷軸往下展開 ----
  let rulesOpen = false;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  function rulesBlock() {
    const R = window.RULES;
    return `<div class="rules" id="rules">
      <button class="btn btn-line rules-btn" id="rulesBtn" type="button" aria-expanded="${rulesOpen}" aria-controls="rulesScroll">
        ${icon('scroll')}${tx('領養規則', 'Terms of Adoption')}<span class="chev" aria-hidden="true">▾</span></button>
      <div class="scroll${rulesOpen ? ' open' : ''}" id="rulesScroll">
        <span class="rod" aria-hidden="true"></span>
        <div class="scroll-paper"${rulesOpen ? '' : ' inert'}><div class="scroll-in">
          <h3 class="scroll-title">${tx('領養規則', 'Terms of Adoption')}</h3>
          ${orn('orn-c')}
          <p class="scroll-intro">${esc(tx(...R.intro))}</p>
          ${R.sections.map((sec, i) => `<section class="rule">
            <h4><span class="rule-no">${ROMAN[i] || i + 1}</span>${tx(sec.t, sec.en)}</h4>
            <ul>${sec.items.map(([zh, en]) => `<li>${esc(tx(zh, en))}</li>`).join('')}</ul>
          </section>`).join('')}
          ${S.commission && S.commission.url ? `<p class="scroll-link"><a href="${esc(S.commission.url)}" target="_blank" rel="noopener">${tx('委託資訊與價目 →', 'Commission info & prices →')}</a></p>` : ''}
          <p class="scroll-foot">${tx('最後更新', 'Last updated')} ${esc(R.updated)}</p>
        </div></div>
        <span class="rod" aria-hidden="true"></span>
      </div>
    </div>`;
  }
  function setRules(open) {
    rulesOpen = open;
    const sc = $('#rulesScroll'); if (!sc) return;
    sc.classList.toggle('open', open);
    $('#rulesBtn').setAttribute('aria-expanded', open);
    sc.querySelector('.scroll-paper').inert = !open;
  }
  function bindRules() {
    const sc = $('#rulesScroll'); if (!sc) return;
    $('#rulesBtn').addEventListener('click', () => setRules(!rulesOpen));
    sc.addEventListener('click', () => { if (!rulesOpen) setRules(true); });   // 捲起來時點卷軸本身也能打開
    sc.querySelector('.scroll-paper').addEventListener('transitionend', rescatter);   // 頁面變長，背景拼貼重排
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
          <div class="frow"><span class="flabel">${tx('方式', 'Sale')}</span>
            ${Object.entries(SL).map(([k, v]) => chip('sale', k, tx(v.name, v.en), v.color)).join('')}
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
      filters.race.clear(); filters.status.clear(); filters.sale.clear(); filters.q = ''; renderCatalog();
    });
    drawGrid();
  }

  function drawGrid() {
    const q = filters.q.toLowerCase();
    let rows = list.filter(s =>
      (!filters.race.size || s.races.some(r => filters.race.has(r))) &&
      (!filters.status.size || filters.status.has(s.status)) &&
      (!filters.sale.size || filters.sale.has(s.sale || 'fixed')) &&
      (!q || [s.id, s.name, s.nameEn, traitText(s), raceZh(s), raceEn(s)].join(' ').toLowerCase().includes(q)));
    if (filters.sort === 'new') rows.sort(byNew);
    if (filters.sort === 'old') rows.sort((a, b) => a.id.localeCompare(b.id));
    if (filters.sort === 'price') rows.sort((a, b) => shownPrice(b) - shownPrice(a));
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
  // 打開詳情時網址變成 #p/編號（可以分享單隻），關掉時換回原本的網址
  let baseHash = '#home';
  const ponyUrl = s => `${location.href.split('#')[0]}#p/${s.id}`;
  function openDetail(rows, i) {
    openList = rows; openIndex = i;
    if (!location.hash.startsWith('#p/')) baseHash = location.hash || '#home';
    drawDetail();
    modal.hidden = false;
    document.body.classList.add('locked');
  }
  function closeDetail() {
    modal.hidden = true; document.body.classList.remove('locked');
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
  // 靈感來源：一串符號（emoji），一個字一張線索卡
  const splitGlyphs = t => {
    const v = String(t || '').replace(/\s+/g, '');
    if (!v) return [];
    return window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(v)].map(x => x.segment) : [...v];
  };
  const inspoOf = s => splitGlyphs(s.inspo);
  // 簡單介紹：一行一段；「✦」開頭是小標，「──⋆✦⋆──」是分隔線
  const storyOf = s => lang === 'en' ? s.storyEn : s.story;
  const storyHtml = t => String(t).replace(/\r/g, '').split('\n').map(l => {
    const v = l.trim();
    if (!v) return '<p class="st-gap"></p>';
    if (/^[─━—\-\s⋆⋅·✦*]+$/.test(v)) return `<p class="st-div">${esc(v)}</p>`;
    if (v.startsWith('✦')) return `<p class="st-k"><i>✦</i>${esc(v.slice(1).trim())}</p>`;
    // 「背景故事(可忽略)」這行也當小標，樣式跟「✦ 性格」一樣（原文不用加 ✦）
    if (v.length <= 40 && /^(背景故事|background story)/i.test(v)) return `<p class="st-k"><i>✦</i>${esc(v)}</p>`;
    // 「🎭 個性」這種 emoji 開頭的短行＝段落大標
    if (v.length <= 16 && /^\p{Extended_Pictographic}/u.test(v)) return `<p class="st-h">${esc(v)}</p>`;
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
        <img class="ftape" src="img/deco/washi-p19.webp" alt="" aria-hidden="true">
        <div class="art-frame"><div class="window big"><div class="photo">${art(s, true)}</div></div>
        ${s.status !== 'available' ? seal(s.status) : ''}</div>
        <p class="caption">${tx('— 圖為示意，認領後交付無浮水印高解析檔 —', '— Preview only. Adopters receive the full-res file without watermark —')}</p>
        ${inspoOf(s).length ? `<div class="inspo"><h4>${tx('靈感來源', 'Inspiration')}</h4>
          <ul class="clues" style="--n:${Math.min(3, inspoOf(s).length)}">${inspoOf(s).map(g => `<li><span class="pin" aria-hidden="true"></span><b>${esc(g)}</b></li>`).join('')}</ul></div>` : ''}
      </div>
      <div class="folio-text">
        <p class="kicker">No.</p>
        <div class="id-line"><h2 id="folioTitle" class="display-id">${s.id}</h2><span class="id-race">${raceEn(s)}</span></div>
        <p class="folio-name">${pName(s) ? esc(pName(s)) : unnamed()} <span>${s.sex}</span> · ${raceName(s)}</p>
        <hr class="dash">
        <table class="traits colors">${colorRows}</table>
        <hr class="dash">
        ${story ? `<div class="story">${storyHtml(story)}</div>` : ''}
        ${pNote(s) ? `<p class="note">${tx(`「${esc(pNote(s))}」`, `“${esc(pNote(s))}”`)}</p>` : ''}
        <div class="deal">
          <span class="status" style="--stc:${st.color}"><i class="dot"></i>${stName(s.status)}</span>
          ${s.status === 'available' ? (auc ? `<span class="sale-tag">${tx('競標', 'Auction')}</span>` : `<span class="price big">${money(s.price, s)}</span>`)
            : s.status === 'adopted' && s.sold ? `<span class="price big"><small>${tx('成交', 'Sold for')}</small> ${money(s.sold, s)}</span>` : ''}
          <span class="date">${tx('編號', 'No.')} ${s.id}</span>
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
        ${admin.on ? `<div class="admin-acts"><button class="btn btn-line" data-edit="${s.id}">${icon('quill')}編輯</button><button class="btn btn-line danger" data-del="${s.id}">刪除</button></div>` : ''}
      </div>`;
    if (admin.on) {
      $('[data-edit]', modal).addEventListener('click', () => { closeDetail(); openEditor(s); });
      $('[data-del]', modal).addEventListener('click', () => removePony(s));
    }
    $('#prevBtn').hidden = openList.length < 2;
    $('#nextBtn').hidden = openList.length < 2;
    $('[data-copy]', modal).addEventListener('click', () => {
      const text = auc
        ? tx(`你好，我想詢問競標的 ${s.id}${s.name ? `（${s.name}）` : ''}`, `Hi! I have a question about the auction for ${s.id}${s.nameEn ? ` (${s.nameEn})` : ''}.`)
        : tx(`你好，我想認領 ${s.id}${s.name ? `（${s.name}）` : ''}`, `Hi! I'd like to adopt ${s.id}${s.nameEn ? ` (${s.nameEn})` : ''}.`);
      copyText(text).then(
        () => toast(tx('已複製：', 'Copied: ') + text),
        () => toast(tx('請手動複製編號：', 'Please copy the number: ') + s.id));
    });
    $('[data-share]', modal).addEventListener('click', () => {
      const url = ponyUrl(s);
      // 手機用系統的分享選單，電腦直接複製連結
      if (navigator.share && matchMedia('(pointer: coarse)').matches)
        return navigator.share({ title: `${tx(S.name, S.nameEn)}｜No. ${s.id}`, url }).catch(() => {});
      copyText(url).then(() => toast(tx('已複製這隻的連結', 'Link copied')), () => toast(url));
    });
    $('[data-rules]', modal).addEventListener('click', e => {
      e.preventDefault(); closeDetail();
      location.hash === '#rules' ? route() : (location.hash = '#rules');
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
  let editing = null, newImage = null, dropImage = false, rawFile = null;
  const MAX_SIDE = 1000;   // 上傳圖片的最長邊
  const today = () => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  const nextId = () => {
    const p = today(), n = list.filter(s => s.id.startsWith(p)).map(s => +s.id.slice(8));
    return p + String((n.length ? Math.max(...n) : 0) + 1).padStart(2, '0');
  };
  const opts = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('');
  function openEditor(s) {
    editing = s; newImage = null; dropImage = false; rawFile = null;
    const d = s || { id: nextId(), name: '', races: [], sex: '♀', status: 'available', price: 1200,
      traits: { mane: 'short', tail: 'long', pattern: 'none' },
      palette: { coat: '#d9c7a6', mane: '#6b4a32', eye: '#4f6b3a', mark: '#f3ead6', extra: '#d9c7a6' }, note: '' };
    $('#editTitle').textContent = s ? `編輯 ${s.id}` : '新增孩子';
    form.innerHTML = `
      <div class="ed-grid">
        <div class="ed-art">
          <div class="window"><span class="photo" id="edPhoto"></span></div>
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
          <label class="ed-row"><span>編號</span><input name="id" value="${esc(d.id)}" pattern="\\d{10}" required inputmode="numeric"><em>年月日＋當天第幾隻</em></label>
          <label class="ed-row"><span>名字</span><input name="name" value="${esc(d.name)}" placeholder="可以留空"></label>
          <label class="ed-row"><span>英文名字</span><input name="nameEn" value="${esc(d.nameEn)}" placeholder="英文版顯示用，可以留空"></label>
          <div class="ed-row"><span>性別</span>${['♀', '♂', ''].map(v => `<label class="ed-pill"><input type="radio" name="sex" value="${v}"${d.sex === v ? ' checked' : ''}>${v || '不設定'}</label>`).join('')}</div>
          <div class="ed-row ed-races"><span>種族</span><div>${Object.entries(RC).map(([k, v]) => `<label class="ed-pill" style="--fc:${v.color}"><input type="checkbox" name="races" value="${k}"${d.races.includes(k) ? ' checked' : ''}>${icon(v.icon)}${v.name}</label>`).join('')}<em>可以複選＝混種</em></div></div>
          <div class="ed-row"><span>狀態</span>${Object.entries(ST).map(([k, v]) => `<label class="ed-pill" style="--fc:${v.color}"><input type="radio" name="status" value="${k}"${d.status === k ? ' checked' : ''}>${v.name}</label>`).join('')}</div>
          <div class="ed-row"><span>方式</span>${Object.entries(SL).map(([k, v]) => `<label class="ed-pill" style="--fc:${v.color}"><input type="radio" name="sale" value="${k}"${(d.sale || 'fixed') === k ? ' checked' : ''}>${v.name}</label>`).join('')}</div>
          <div class="ed-row"><span>幣別</span>${[['TWD', '台幣 ' + S.currency], ['USD', '美金 US$']].map(([v, n]) => `<label class="ed-pill"><input type="radio" name="currency" value="${v}"${(d.currency === 'USD' ? 'USD' : 'TWD') === v ? ' checked' : ''}>${n}</label>`).join('')}<em>IG 用美金競標的選美金</em></div>
          <div class="ed-row ed-auc"><span>競標</span>
            <label class="ed-sub">起標價 <input name="start" type="number" min="0" step="any" value="${d.start ?? 800}"></label>
            <label class="ed-sub">每標 <input name="step" type="number" min="0" step="any" value="${d.step ?? 50}"></label><em class="ed-cur">${curOf(d)}</em></div>
          <label class="ed-row"><span id="edPriceLabel">價格</span><input name="price" type="number" min="0" step="any" value="${d.price}" required><em class="ed-cur">${curOf(d)}</em></label>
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
          <p class="ed-sec">色票<em>每個部位可以放好幾個色碼，用空白或逗號隔開；顏色完全一樣的部位會自動合併成一列（例如「膚色｜鬃毛」）；不需要的部位留空</em></p>
          ${PARTS.filter(([k]) => k !== 'extra' || (s && colorsOf(s).extra)).map(([k, n]) => `<label class="ed-row ed-col"><span>${n}</span><input name="col-${k}" value="${esc((colorsOf(d)[k] || []).filter(Boolean).map(h => h.toUpperCase()).join(' '))}" placeholder="例如 #B1A0DD #2A3E89" spellcheck="false"><b class="ed-dia"></b></label>`).join('')}
          <label class="ed-row"><span>靈感來源</span><input name="inspo" value="${esc(d.inspo)}" placeholder="貼上符號，例如 🫠⭐️🛌，一個符號一張卡；可以留空"></label>
          <label class="ed-row"><span>簡單介紹</span><textarea name="story" rows="8" placeholder="可以留空。一行一段；「✦」開頭會變成小標">${esc(d.story)}</textarea></label>
          <label class="ed-row"><span>英文介紹</span><textarea name="storyEn" rows="5" placeholder="英文版顯示用，可以留空">${esc(d.storyEn)}</textarea></label>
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
    // 各部位色票；示意剪影用的 palette 取每個部位的第一個顏色
    const colors = {};
    for (const [k] of PARTS) { const list = parseHex(f.get('col-' + k)); if (list.length) colors[k] = list; }
    const first = (...ks) => { for (const k of ks) if (colors[k]) return colors[k][0]; return ''; };
    const coat = first('coat') || '#d9c7a6';
    const palette = { coat, mane: first('mane', 'tail') || '#6b4a32', eye: first('eye') || '#4f6b3a', mark: first('mark') || coat, extra: first('horn', 'wings', 'extra') || coat };
    return {
      id: String(f.get('id')).trim(), name: String(f.get('name')).trim(), nameEn: String(f.get('nameEn')).trim(), races, sex: f.get('sex') || '',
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
    form.querySelectorAll('.ed-auc').forEach(el => (el.hidden = !isAuc(d)));
    form.querySelectorAll('.ed-fix').forEach(el => (el.hidden = isAuc(d)));
    form.querySelectorAll('.ed-owner').forEach(el => (el.hidden = d.status !== 'adopted'));
    $('#edPriceLabel').textContent = isAuc(d) ? '買斷價' : '價格';
    form.querySelectorAll('.ed-cur').forEach(el => (el.textContent = curOf(d)));
    if (!d.races.length) d.races = ['earth'];
    $('#edPhoto').innerHTML = img ? `<img src="${esc(img)}" alt="" draggable="false" style="${cropCss(d.crop)}">` : drawCreature(d, {});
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
    if (!d.races.length) return (msg.textContent = '請至少選一個種族。');
    if (isAuc(d) && (!d.start || !d.step)) return (msg.textContent = '競標要填起標價和每標金額。');
    if (isAuc(d) && d.price && d.price < d.start) return (msg.textContent = '買斷價不能比起標價低。');
    if (d.post && !/^https?:\/\//.test(d.post)) return (msg.textContent = '競標貼文網址要以 https:// 開頭。');
    if (d.shop && !/^https?:\/\//.test(d.shop)) return (msg.textContent = '購買連結要以 https:// 開頭。');
    if (d.ownerUrl && !/^https?:\/\//.test(d.ownerUrl)) return (msg.textContent = '認領者主頁網址要以 https:// 開頭。');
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
      if (image) d.image = image; else delete d.crop;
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
    else if (h === 'rules') { setRules(true); $('#rules').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else top();
  }
  window.addEventListener('hashchange', () => route());

  // 啟動：這台電腦記得金鑰就直接進管理模式
  const saved = localStorage.getItem(TOKEN_KEY);
  if (saved && (useMock || GH.owner)) { admin.token = saved; admin.on = true; document.body.classList.add('is-admin'); $('#adminBar').hidden = false; }
  loadList().then(rows => { list = rows.map(withDate); route(); })
    .catch(() => { page.innerHTML = `<p class="empty">${tx('資料讀取失敗，請重新整理。', 'Could not load the data. Please refresh.')}</p>`; });
})();
