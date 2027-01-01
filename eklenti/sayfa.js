// TikTok: video etiketi sayfada yazmaz, kartın kendi verisinde durur. Oradan okuyup karta işaret koyar.
(() => {
  const KART = ['recommend-list-item-container', 'challenge-item', 'search_top-item', 'search_video-item', 'user-post-item', 'explore-item', 'browse-video', 'music-item']
    .map(x => `[data-e2e="${x}"]`).join(',');
  const video = o => o && typeof o === 'object' && o.video && o.author && o.id ? o : null;
  function propta(p, derin = 0) {
    if (!p || typeof p !== 'object') return null;
    const v = video(p.item) || video(p.itemStruct) || video(p.videoData) || video(p.itemInfo);
    if (v || derin > 3) return v;
    for (const c of [p.children].flat()) { const b = c?.props && propta(c.props, derin + 1); if (b) return b; }
    return null;
  }
  function lifte(e, derinlik) {
    const k = Object.keys(e).find(x => x.startsWith('__reactFiber'));
    for (let f = k && e[k], i = 0; f && i < derinlik; f = f.return, i++) {
      const v = propta(f.memoizedProps);
      if (v) return v;
    }
    return null;
  }
  function veri(kart) {
    for (let e = kart, n = 0; e && n < 4; e = e.parentElement, n++) {
      if (n && e.querySelectorAll(KART).length > 1) break;
      const v = lifte(e, 12);
      if (v) return v;
    }
    // Ana akışta bilgi kartın kendisinde değil, içindeki oynatıcı parçasındadır.
    for (const e of [...kart.querySelectorAll('*')].slice(0, 80)) {
      const v = lifte(e, 7);
      if (v) return v;
    }
    return null;
  }
  setInterval(() => document.querySelectorAll(KART).forEach(kart => {
    if (kart.dataset.yzEtiket) return;
    try {
      const v = veri(kart);
      if (v) kart.dataset.yzEtiket = v.aigcLabelType || v.moderationAigcLabelType || v.IsAigc ? '1' : '0';
    } catch {}
  }), 400);
})();

// DeviantArt her çalışmada "yapay zeka araçlarıyla yapıldı" bilgisini tutar ama listede göstermez.
if (location.hostname.endsWith('deviantart.com')) setInterval(() => {
  for (const a of document.querySelectorAll('a[href*="/art/"]:not([data-yz-etiket])')) {
    const id = a.href.match(/-(\d+)(?:[?#]|$)/)?.[1];
    const k = id && a.querySelector('img') && Object.keys(a).find(x => x.startsWith('__reactFiber'));
    for (let f = k && a[k], i = 0; f && i < 25; f = f.return, i++) {
      const v = Object.values(f.memoizedProps || {}).find(x => x && typeof x === 'object' && 'isAiGenerated' in x);
      if (!v) continue;
      if (String(v.deviationId) === id) a.dataset.yzEtiket = v.isAiGenerated ? '1' : '0';
      break;
    }
  }
}, 500);

// Instagram ızgarasında açıklama görünmez ama sayfaya gelen veride vardır. Yalnız okunur, hiçbir yere gönderilmez.
if (location.hostname.endsWith('instagram.com')) {
  const bilgi = new Map();    // gönderi kodu -> { yazi, hesap }
  const topla = (o, d = 0) => {
    if (!o || typeof o !== 'object' || d > 30) return;
    if (typeof o.code === 'string' && 'caption' in o) {
      if (bilgi.size > 3000) bilgi.clear();
      bilgi.set(o.code, { yazi: (o.caption?.text || '').slice(0, 1500), hesap: (o.user?.username || o.owner?.username || '').toLowerCase() });
    }
    for (const k in o) topla(o[k], d + 1);
  };
  const oku = metin => {
    if (typeof metin !== 'string' || !metin.includes('"caption"')) return;
    for (const satir of metin.split('\n')) try { topla(JSON.parse(satir.replace(/^for \(;;\);/, ''))); } catch {}
  };
  const ac = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function () {
    this.addEventListener('load', () => { try { if (!this.responseType || this.responseType === 'text') oku(this.responseText); } catch {} });
    return ac.apply(this, arguments);
  };
  const bakilan = new WeakSet();
  setInterval(() => {
    for (const s of document.querySelectorAll('script[type="application/json"]')) if (!bakilan.has(s)) { bakilan.add(s); oku(s.textContent); }
    for (const a of document.querySelectorAll('a[href*="/p/"]:not([data-yz-yazi]), a[href*="/reel/"]:not([data-yz-yazi])')) {
      const b = bilgi.get(a.pathname.match(/\/(?:p|reel)\/([\w-]+)/)?.[1]);
      if (b) { a.dataset.yzHesap = b.hesap; a.dataset.yzYazi = b.yazi; }
    }
  }, 500);
}
