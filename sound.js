// ============================================================
// 音效：全部用程式合成，沒有音檔、沒有版權問題（2026-12-23 使用者確認：預設開啟）
// 用法：PonySound.play('flip')；訪客可以用頁首的小喇叭關掉，會記在自己的瀏覽器
// 想換成真實錄音：把 KIT 裡的那一種改成播放音檔即可
// ============================================================
window.PonySound = (function () {
  const KEY = 'ponyfolio-sound', VOLUME = .5;   // 整體音量 0～1
  let on = true, ctx = null, out = null;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* 讀不到就用預設 */ }

  // 沙沙聲的原料：一段雜訊
  const noises = new WeakMap();
  const noise = c => {
    if (!noises.has(c)) {
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noises.set(c, b);
    }
    return noises.get(c);
  };
  // 一小段濾過的雜訊：f0→f1 音色由低到高（或相反），a 是起音時間
  function brush(c, to, t, { dur, f0, f1 = f0, q = .8, peak, a = .01, type = 'bandpass' }) {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noise(c); s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f).connect(g).connect(to); s.start(t, Math.random() * .9); s.stop(t + dur + .02);
  }
  function tone(c, to, t, { f0, f1 = f0, dur, peak, a = .004, type = 'sine' }) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(to); o.start(t); o.stop(t + dur + .02);
  }
  // 紙纖維的細碎劈啪聲
  const crackle = (c, to, t, n, span, peak) => {
    for (let i = 0; i < n; i++) brush(c, to, t + Math.random() * span, { dur: .012 + Math.random() * .02, f0: 2500 + Math.random() * 4000, q: 1.5, peak: peak * (.4 + Math.random() * .6), a: .002 });
  };

  const KIT = {
    // 滑過卡片：指尖輕輕掀起紙角（滑過的聲音要比點下去的小很多）
    lift(c, to, t) {
      brush(c, to, t, { dur: .09, f0: 1500, f1: 3000, peak: .32, a: .035 });
      crackle(c, to, t + .02, 2, .06, .16);
    },
    // 滑過選單、按鈕、索引標籤：筆尖點一下紙
    tip(c, to, t) { brush(c, to, t, { dur: .03, f0: 2300, f1: 1700, q: 1.6, peak: .38, a: .004 }); },
    // 翻一頁：紙劃過空氣，最後輕輕落下
    flip(c, to, t) {
      brush(c, to, t, { dur: .2, f0: 900, f1: 3800, peak: .85, a: .09 });
      brush(c, to, t + .15, { dur: .13, f0: 2600, f1: 700, peak: .75, a: .012 });
      crackle(c, to, t + .02, 5, .2, .4);
    },
    // 攤開一大張紙：比較長、比較多細碎聲
    unfold(c, to, t) {
      brush(c, to, t, { dur: .3, f0: 1200, f1: 3200, peak: .6, a: .1 });
      brush(c, to, t + .2, { dur: .34, f0: 3400, f1: 1100, peak: .7, a: .07 });
      crackle(c, to, t + .03, 14, .46, .45);
    },
    // 收藏：小鈴鐺兩個音往上
    ding(c, to, t) {
      tone(c, to, t, { f0: 1318.5, dur: .3, peak: .16 });
      tone(c, to, t + .07, { f0: 1975.5, dur: .55, peak: .2 });
      tone(c, to, t + .07, { f0: 3951, dur: .25, peak: .04 });
    },
    // 取消收藏：短短一聲往下
    undo(c, to, t) { tone(c, to, t, { f0: 988, f1: 784, dur: .18, peak: .14 }); },
    // 輪盤過一格：小齒輪
    tick(c, to, t) {
      brush(c, to, t, { dur: .022, f0: 3200, q: 2.5, peak: .8, a: .001 });
      tone(c, to, t, { f0: 1500, f1: 900, dur: .028, peak: .12, a: .001, type: 'triangle' });
    },
    // 蓋章：木頭印章敲在紙上
    stamp(c, to, t) {
      tone(c, to, t, { f0: 190, f1: 70, dur: .16, peak: .4, a: .003 });
      brush(c, to, t, { dur: .06, f0: 900, f1: 300, q: .7, peak: .5, a: .002 });
      brush(c, to, t + .11, { dur: .07, f0: 2400, f1: 1600, peak: .1, a: .015 });
    }
  };

  function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC(); out = ctx.createGain(); out.gain.value = VOLUME; out.connect(ctx.destination);
    }
    return true;
  }
  function play(name) {
    // 還沒點過網頁時瀏覽器不准出聲，直接略過，不要累積到後面一次播出來
    if (!on || !KIT[name] || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    try {
      if (!start()) return;
      if (ctx.state === 'running') return KIT[name](ctx, out, ctx.currentTime + .005);
      const asked = performance.now();
      ctx.resume().then(() => { if (on && performance.now() - asked < 250) KIT[name](ctx, out, ctx.currentTime + .005); }).catch(() => {});
    } catch { /* 沒有音效裝置也不影響網站 */ }
  }
  function set(v) {
    on = v;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* 存不了就只在這次有效 */ }
    if (on) play('ding');
  }
  return { play, set, get on() { return on; }, KIT, VOLUME };
})();
