// ============================================================
// 單隻分享頁：每一隻小馬一個小網頁 p/編號.html ＋ 一張預覽圖 img/share/編號.jpg
// 貼到 FB、LINE、Discord 時會顯示那一隻的圖和名字；人點進去會自動跳到網站裡的那一隻
// 只有管理模式會載入這個檔（儲存小馬時自動做，或按「重做分享圖」全部重做）
// 圖上不放價格和狀態，賣出後不用重做
// ============================================================
window.PonyShare = (function () {
  const W = 1200, H = 630;
  const INK = '#2f2820', INK2 = '#5e5246', SEPIA = '#8a6a45', CARD = '#faf6ee', PAPER = '#f4eee2';
  const CN = '"Noto Serif TC", serif', EN = '"Cormorant Garamond", "Noto Serif TC", serif', TYPE = '"Special Elite", monospace';

  const load = src => new Promise((ok, no) => {
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('圖片讀不到：' + src.slice(0, 80))); im.src = src;
  });
  const shadow = (g, on) => { g.shadowColor = on ? 'rgba(58,38,24,.36)' : 'transparent'; g.shadowBlur = on ? 5 : 0; g.shadowOffsetX = on ? 3 : 0; g.shadowOffsetY = on ? 4 : 0; };

  // 把名字照「×」斷行，字級從大到小試，直到放得下
  function fitName(g, name, font, max, sizes, maxLines) {
    const words = name.split(/\s*×\s*/);
    for (const fs of sizes) {
      g.font = font(fs);
      const lines = []; let cur = '';
      words.forEach((w, i) => {
        const piece = w + (i < words.length - 1 ? ' ×' : ''), t = cur ? cur + ' ' + piece : piece;
        if (cur && g.measureText(t).width > max) { lines.push(cur); cur = piece; } else cur = t;
      });
      lines.push(cur);
      if (lines.length <= maxLines && lines.every(l => g.measureText(l).width <= max) || fs === sizes[sizes.length - 1]) return { fs, lines };
    }
  }

  // o：{ id, name, nameEn, raceZh, raceEn, color, crop:{x,y,z}, src（圖片網址，沒有就用 svg）, svg, site, siteEn }
  async function image(o) {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d');
    const no = `No. ${o.id}`;
    const fonts = [[`900 60px ${CN}`, o.name], [`600 40px ${EN}`, o.nameEn + o.siteEn], [`600 30px ${CN}`, o.raceZh + o.site], [`26px ${TYPE}`, no]];
    await Promise.all(fonts.map(([f, t]) => document.fonts.load(f, t || 'A').catch(() => {})));

    // 底：米色桌面，四個角各放一張有直角的紙，直角對齊畫面的角（跟網站背景同一套擺法）
    g.fillStyle = '#e5d9c3'; g.fillRect(0, 0, W, H);
    const corners = [['coffee-letter', 0, 380], ['lorem-aged', 90, 400], ['news-band', 0, 460], ['letter-johnson', 0, 400]];
    const papers = await Promise.all(corners.map(([n]) => load(`img/paper/${n}.webp`)));
    corners.forEach(([, rot, w], i) => {
      const im = papers[i], h = w * im.height / im.width, vw = rot ? h : w, vh = rot ? w : h, out = 14;
      const cx = i === 0 || i === 3 ? vw / 2 - out : W - vw / 2 + out, cy = i < 2 ? vh / 2 - out : H - vh / 2 + out;
      g.save(); g.translate(cx, cy); g.rotate(rot * Math.PI / 180); shadow(g, true); g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
    });

    // 中間的大紙卡＋細雙線
    const X = 70, Y = 48, CW = W - 140, CH = H - 96;
    g.save(); shadow(g, true); g.fillStyle = PAPER; g.fillRect(X, Y, CW, CH); g.restore();
    const mottle = await load('img/mottle.webp').catch(() => null);
    if (mottle) { g.save(); g.beginPath(); g.rect(X, Y, CW, CH); g.clip(); g.globalAlpha = .5; g.drawImage(mottle, X, Y, CW, CW); g.restore(); }
    g.strokeStyle = 'rgba(47,40,32,.42)'; g.lineWidth = 1;
    g.strokeRect(X + 12.5, Y + 12.5, CW - 25, CH - 25); g.strokeRect(X + 16.5, Y + 16.5, CW - 33, CH - 33);

    // 左邊：拍立得（圖片範圍跟網站上的卡片一樣）
    const P = 404, px = X + 52, py = Y + 38, b = 14;
    g.save(); shadow(g, true); g.fillStyle = CARD; g.fillRect(px, py, P + b * 2, P + b + 40); g.restore();
    const ix = px + b, iy = py + b;
    g.save(); g.beginPath(); g.rect(ix, iy, P, P); g.clip();
    const bg = g.createRadialGradient(ix + P / 2, iy + P * .38, 0, ix + P / 2, iy + P * .38, P * .8);
    bg.addColorStop(0, '#efe6d3'); bg.addColorStop(1, '#d9cdb3'); g.fillStyle = bg; g.fillRect(ix, iy, P, P);
    if (o.src) {
      const im = await load(o.src), k = Math.max(P / im.width, P / im.height) * o.crop.z;
      const dw = im.width * k, dh = im.height * k;
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, ix - (dw - P) * o.crop.x / 100, iy - (dh - P) * o.crop.y / 100, dw, dh);
    } else {
      const im = await load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(o.svg.replace('<svg ', '<svg width="800" height="800" ')));
      g.drawImage(im, ix + P * .06, iy + P * .06, P * .88, P * .88);
    }
    g.restore();
    g.strokeStyle = 'rgba(47,40,32,.12)'; g.strokeRect(ix + .5, iy + .5, P - 1, P - 1);
    const clip = await load('img/deco/pclip-gold.webp').catch(() => null);
    if (clip) { g.save(); shadow(g, true); g.drawImage(clip, px + 34, py - 34, 28, 76); g.restore(); }

    // 右邊：編號、名字、種族、網站名稱，整組上下置中
    const tx = px + P + b * 2 + 52, max = X + CW - 48 - tx;
    const main = o.name || o.nameEn || '原創小馬', sub = o.name ? o.nameEn : '';
    const n1 = fitName(g, main, fs => `900 ${fs}px ${CN}`, max, [68, 60, 54, 48, 44, 40, 36], 2);
    const n2 = sub ? fitName(g, sub, fs => `600 ${fs}px ${EN}`, max, [42, 38, 34, 30], 2) : null;
    const rows = [];
    rows.push([no, `26px ${TYPE}`, SEPIA, 44, 1]);
    n1.lines.forEach(l => rows.push([l, `900 ${n1.fs}px ${CN}`, INK, n1.fs * 1.34, 0]));
    if (n2) n2.lines.forEach(l => rows.push([l, `600 ${n2.fs}px ${EN}`, INK2, n2.fs * 1.2, 0]));
    rows.push(['', '', '', 26]);
    rows.push([o.raceZh, `600 25px ${CN}`, o.color, 38, 2]);
    rows.push([o.raceEn, `600 26px ${EN}`, o.color, 32, 0]);
    const total = rows.reduce((s, r) => s + r[3], 0), foot = 84;
    let y = Y + (CH - foot - total) / 2 + 10;
    g.textBaseline = 'middle'; g.textAlign = 'left';
    for (const [t, f, col, h, ls] of rows) {
      if (t) { g.font = f; g.fillStyle = col; if ('letterSpacing' in g) g.letterSpacing = (ls || 0) + 'px'; g.fillText(t, tx, y + h / 2, max); }
      y += h;
    }
    const fy = Y + CH - 74;
    g.strokeStyle = 'rgba(47,40,32,.3)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(tx, fy - 22); g.lineTo(tx + max, fy - 22); g.stroke(); g.setLineDash([]);
    if ('letterSpacing' in g) g.letterSpacing = '3px';
    g.font = `600 22px ${CN}`; g.fillStyle = INK; g.fillText(o.site, tx, fy + 6);
    const sw = g.measureText(o.site).width;
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = `600 24px ${EN}`; g.fillStyle = INK2; g.fillText(o.siteEn, tx + sw + 14, fy + 5, max - sw - 14);

    return new Promise(r => c.toBlob(r, 'image/jpeg', .86));
  }

  // 小網頁：預覽用的 og 標籤寫死在裡面（社群網站不會執行程式），人打開就跳到 #p/編號
  function html(o, base, ver) {
    const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const both = [o.name, o.nameEn].filter(Boolean).join(' ') || `No. ${o.id}`;
    const title = `${both}｜${o.site} ${o.siteEn}`;
    const desc = `${o.raceZh} ${o.raceEn}・No. ${o.id}。勉勉的原創小馬認領圖鑑 Original ponies by Mian Mian`;
    const img = `${base}img/share/${o.id}.jpg?v=${ver}`, to = `../#p/${o.id}`;
    return `<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${e(title)}</title>
  <meta name="description" content="${e(desc)}">
  <meta name="robots" content="noai, noimageai">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${e(o.site)} ${e(o.siteEn)}">
  <meta property="og:title" content="${e(both)}">
  <meta property="og:description" content="${e(desc)}">
  <meta property="og:url" content="${e(base)}p/${o.id}.html">
  <meta property="og:image" content="${e(img)}">
  <meta property="og:image:width" content="${W}">
  <meta property="og:image:height" content="${H}">
  <meta property="og:image:alt" content="${e(both)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="../favicon.svg" type="image/svg+xml">
  <script>location.replace('${to}');</script>
  <style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#e5d9c3;color:#2f2820;font-family:serif;text-align:center}a{color:inherit}img{width:min(720px,92vw);height:auto}</style>
</head>
<body>
  <p><a href="${to}"><img src="../img/share/${o.id}.jpg" width="${W}" height="${H}" alt=""><br>${e(both)} →</a></p>
</body>
</html>
`;
  }
  return { image, html };
})();
