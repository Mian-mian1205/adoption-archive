// ============================================================
// 還沒放圖片的小馬用的示意圖：墨色小馬側面剪影（依種族加上角、翅膀、魚尾等）
// 換成正式角色圖後，資料裡加上 image: '圖片路徑' 就會改用圖片
// ============================================================

(function () {
  const RACE = {
    earth: {}, pegasus: { wing: 'fold' }, unicorn: { horn: 'uni' }, alicorn: { horn: 'uni', wing: 'up' },
    bat: { wing: 'bat', ear: 'tuft' }, kirin: { horn: 'kirin', tail: 'lion', scales: 1, fluff: 1 },
    seapony: { fish: 1 }, zebra: { stripes: 1, mane: 'mohawk', tail: 'short' }, hippogriff: { beak: 1, wing: 'up', mane: 'crest' },
    changeling: { wing: 'bug', horn: 'jag', holes: 1, mane: 'fin', tail: 'short' }
  };
  const BODY = 'M72 104C78 88 140 86 152 100C160 110 158 126 148 132C130 140 90 140 78 132C70 126 68 114 72 104Z';
  const NECK = 'M68 110C62 94 60 78 66 64L88 62C88 78 90 92 98 100Z';
  const HEAD = 'M50 50C58 38 80 37 89 48C95 56 93 68 87 74C81 80 71 80 63 78L51 83C42 86 33 81 33 72C33 64 40 57 50 50Z';
  const BIRD = 'M52 48C60 36 82 37 90 48C95 56 93 68 87 74C81 80 71 80 63 78L56 80C52 78 50 74 50 70Z';
  const BEAK = 'M53 54C40 52 30 59 30 70C34 66 40 66 46 68C44 72 46 77 53 79C55 70 55 62 53 54Z';
  const EAR = { normal: 'M73 45L79 28L86 46Z', tuft: 'M72 46L75 20L79 29L82 22L87 46Z' };
  const leg = x => `M${x} 124L${x + 9} 124L${x + 8} 163L${x + 10.5} 170L${x - 1.5} 170L${x + 1} 163Z`;
  const talon = x => `M${x + 1} 124L${x + 8} 124L${x + 7} 161L${x + 13} 170L${x + 4} 167L${x - 4} 171L${x + 1} 161Z`;
  const FISH = 'M138 108C160 116 172 136 166 158C180 154 194 162 196 174C182 170 172 174 162 172C154 166 146 150 126 136Z';
  const FIN = 'M108 92C116 78 132 78 140 92Z';
  const MANE = {
    short: 'M64 44C76 32 96 40 100 58C103 74 99 88 102 102C92 94 86 82 84 68C80 56 72 50 64 44Z',
    long: 'M64 44C76 32 98 40 102 58C106 78 104 98 112 118C98 110 90 96 86 80C82 62 74 52 64 44Z',
    mohawk: 'M60 46L64 35L70 42L74 31L80 40L86 33L90 46L96 44L98 58L104 60L100 72L106 76L100 88L104 98L94 98C88 80 80 60 62 50Z',
    crest: 'M60 46L56 30L67 39L69 23L78 36L84 25L88 42L99 46L100 60L94 62L98 72L92 74C88 64 80 54 64 50Z',
    fin: 'M64 44C72 36 84 34 92 40L96 60L104 64L100 80L108 86L102 100L96 100C90 84 84 64 64 52Z'
  };
  const FORELOCK = 'M62 44C53 46 48 54 50 63C54 56 59 52 66 50Z';
  const TAIL = {
    long: 'M150 100C176 94 190 118 184 148C181 160 172 166 166 160C174 142 170 120 150 112Z',
    short: 'M150 100C170 96 180 108 178 124C172 118 164 116 152 114Z',
    curly: 'M150 100C172 92 188 104 186 124C184 138 170 142 164 134C160 126 170 120 174 126C176 118 168 108 152 114Z',
    lion: 'M150 104C166 110 172 128 170 146L166 146C166 130 160 116 148 110ZM160 142C166 134 178 138 178 150C176 160 166 164 158 158C162 154 158 148 160 142Z'
  };
  const HORN = {
    uni: 'M53 49L42 23L60 46Z',
    kirin: 'M55 48C46 36 47 24 57 16C53 28 55 38 62 46Z',
    jag: 'M53 49L44 36L49 36L42 23L55 34L50 35L60 46Z'
  };
  const WING = {
    fold: 'M96 98C104 76 128 64 158 66C150 72 156 78 146 82C152 86 144 92 134 92C138 98 124 102 112 102C104 104 98 102 96 98Z',
    up: 'M94 98C96 66 116 40 150 28C146 38 154 40 146 48C154 50 148 58 140 60C148 64 140 70 132 72C136 80 124 86 114 90C106 96 98 100 94 98Z',
    bat: 'M96 98C100 70 120 48 150 38C149 50 157 52 155 60C163 64 157 72 159 80C150 76 147 86 138 84C138 92 126 92 118 96C110 102 100 102 96 98Z',
    bug: 'M98 96C106 68 134 50 164 52C154 74 130 92 98 96ZM100 98C114 84 138 80 160 84C146 98 122 104 100 98Z'
  };
  const LIGHT = '#efe6d4';
  let uid = 0;
  const GOLD = '#6b5a47';
  const star = (x, y, r, o, c = GOLD) =>
    `<path d="M${x} ${y - r} L${x + r * .22} ${y - r * .22} L${x + r} ${y} L${x + r * .22} ${y + r * .22} L${x} ${y + r} L${x - r * .22} ${y + r * .22} L${x - r} ${y} L${x - r * .22} ${y - r * .22} Z" fill="${c}" opacity="${o}"/>`;

  window.drawCreature = function (s, opts = {}) {
    const p = s.palette || {}, t = s.traits, R = Object.assign({}, ...(s.races || [s.race]).map(r => RACE[r] || {}));  // 混種：特徵合在一起
    const id = 'pn' + (++uid), ink = `url(#${id}g)`;
    const legs = R.fish ? [80, 93] : [80, 93, 130, 143];
    const legPath = x => (R.beak && x < 100 ? talon(x) : leg(x));
    const sil = [BODY, NECK, R.beak ? BIRD : HEAD, ...legs.map(legPath)];
    if (R.fish) sil.push(FISH);
    const mane = MANE[R.mane || (t.mane === 'curly' || t.mane === 'braid' ? 'short' : t.mane)] || MANE.short;
    const tail = R.fish ? '' : TAIL[R.tail || t.tail] || TAIL.long;

    // 鬃毛細節：捲鬃加圓點、編辮加小環、麒麟加蓬毛
    let maneExtra = '';
    if (!R.mane && t.mane === 'curly') for (let i = 0; i < 6; i++) maneExtra += `<circle cx="${84 + i * 3.4}" cy="${48 + i * 9}" r="${6 - i * .4}"/>`;
    if (!R.mane && t.mane === 'braid') for (let i = 0; i < 6; i++) maneExtra += `<ellipse cx="${98 + i * 1.6}" cy="${70 + i * 8}" rx="3.6" ry="4.6"/>`;
    if (R.fluff) maneExtra += `<path d="M84 64C98 62 106 72 108 86C102 84 98 88 98 94C92 88 86 78 84 64Z"/>`;

    // 花紋（亮色，裁在身體範圍內）
    let pat = '';
    if (t.pattern === 'socks') pat += legs.map(x => `<rect x="${x - 3}" y="152" width="16" height="20"/>`).join('');
    if (t.pattern === 'spots') pat += [[128, 104, 4], [140, 112, 3], [120, 118, 3.4], [146, 124, 2.6], [132, 124, 2.2], [112, 106, 2.4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
    if (t.pattern === 'star') pat += star(58, 54, 5, 1, LIGHT);
    if (R.stripes) pat += `<g fill="none" stroke="${LIGHT}" stroke-width="3.2">${[86, 98, 110, 122, 134, 146].map(x => `<path d="M${x} 88C${x - 6} 104 ${x + 4} 118 ${x - 2} 138"/>`).join('')}<path d="M70 70C78 72 84 70 90 66M68 84C76 86 84 84 92 78M68 98C76 100 84 98 94 92M80 140H90M80 150H92M130 140H142M130 152H143"/></g>`;
    if (R.scales) pat += `<g fill="none" stroke="${LIGHT}" stroke-width=".9">${Array.from({ length: 14 }, (_, i) => `<path d="M${80 + (i % 7) * 10} ${148 + Math.floor(i / 7) * 8}a4 4 0 0 0 8 0"/>`).join('')}</g>`;

    if (opts.tease) pat = '';   // 籌備中的預告：只給輪廓，不透露花紋和配色
    const sw = opts.tease ? '' : (window.PALETTE || []).map(([k], i) =>
      `<rect x="${62 + i * 16}" y="184" width="12" height="8" fill="${p[k]}" stroke="${GOLD}" stroke-width=".6"/>`).join('');
    const wm = opts.watermark
      ? `<text x="100" y="108" text-anchor="middle" transform="rotate(-20 100 100)" font-family="'Cormorant Garamond', serif"
          font-style="italic" font-size="30" letter-spacing="6" fill="#3a3029" opacity=".09">${opts.watermark}</text>`
      : '';
    const wing = R.wing ? `<path d="${WING[R.wing]}" fill="${R.wing === 'bug' ? 'rgba(58,48,41,.35)' : ink}" stroke="${LIGHT}" stroke-width=".9" stroke-opacity=".8"/>
      ${R.wing === 'fold' || R.wing === 'up' ? `<path d="${R.wing === 'up' ? 'M108 90L140 46M116 88L146 58M122 84L140 66' : 'M110 96L150 72M118 96L146 84M124 98L134 92'}" stroke="${LIGHT}" stroke-width=".7" opacity=".7" fill="none"/>` : ''}
      ${R.wing === 'bat' ? `<path d="M100 96L150 40M108 94L155 60M118 92L158 80M126 90L138 84" stroke="${LIGHT}" stroke-width=".7" opacity=".7" fill="none"/>` : ''}
      ${R.wing === 'bug' ? `<path d="M100 96L156 56M102 98L156 86" stroke="#3a3029" stroke-width=".6" opacity=".6"/>` : ''}` : '';

    return `<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${s.id} 示意剪影">
      <defs>
        <linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="0" y1="24" x2="0" y2="172">
          <stop offset="0" stop-color="#7a6650"/><stop offset=".55" stop-color="#55463a"/><stop offset="1" stop-color="#3a3029"/>
        </linearGradient>
        <clipPath id="${id}c">${sil.map(d => `<path d="${d}"/>`).join('')}</clipPath>
      </defs>
      <circle cx="100" cy="108" r="76" fill="none" stroke="${GOLD}" stroke-opacity=".3" stroke-width=".6" stroke-dasharray="1 3"/>
      <path d="M156 30 A13 13 0 1 0 166 52 A10.5 10.5 0 1 1 156 30 Z" fill="${GOLD}" opacity=".45"/>
      ${star(28, 44, 5, .7)}${star(176, 148, 4, .55)}${star(36, 150, 3, .5)}${star(132, 24, 2.6, .5)}
      ${R.wing === 'up' || R.wing === 'bat' || R.wing === 'bug' ? `<g transform="translate(10 -6) scale(.92)" opacity=".55">${wing}</g>` : ''}
      ${tail ? `<path d="${tail}" fill="#2c241e"/>` : ''}
      <g fill="${ink}">${sil.map(d => `<path d="${d}"/>`).join('')}${R.fish ? `<path d="${FIN}"/>` : ''}</g>
      <g clip-path="url(#${id}c)" fill="${LIGHT}" opacity=".6">${pat}</g>
      <g fill="${ink}"><path d="${EAR[R.ear || 'normal']}"/>${R.horn ? `<path d="${HORN[R.horn]}"/>` : ''}</g>
      ${R.horn === 'uni' ? `<path d="M46 32L52 30M48 37L55 35M51 42L57 40" stroke="${LIGHT}" stroke-width=".8" opacity=".7"/>` : ''}
      ${R.beak ? `<path d="${BEAK}" fill="#2c241e"/>` : ''}
      <g fill="#2c241e"><path d="${mane}"/>${R.mane ? '' : `<path d="${FORELOCK}"/>`}${maneExtra}</g>
      ${wing}
      ${R.holes ? legs.map(x => `<circle cx="${x + 4.5}" cy="146" r="2.2" fill="${LIGHT}"/><circle cx="${x + 4.5}" cy="156" r="1.5" fill="${LIGHT}"/>`).join('') : ''}
      <circle cx="${R.beak ? 66 : 63}" cy="60" r="2.4" fill="${LIGHT}"/>
      <path d="M22 172 H178" stroke="${GOLD}" stroke-width=".8"/>
      <path d="M30 175 H170" stroke="${GOLD}" stroke-width=".4" stroke-dasharray="1 3"/>
      ${sw}
      ${wm}
    </svg>`;
  };
})();
