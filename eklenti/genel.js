// YouTube dışındaki bütün siteler.
(() => {
  // Yapay zeka araçlarının görsel/video sunucuları
  const KAYNAK = ['oaidalleapiprodscus.blob.core.windows.net', 'cdn.midjourney.com',
    'replicate.delivery', 'fal.media', 'image.civitai.com', 'image.lexica.art', 'cdn.leonardo.ai', 'images.nightcafe.studio',
    'image.pollinations.ai', 'cdn.openart.ai', 'images.playground.com', 'assets.ideogram.ai', 'ideogram.ai/assets', 'videos.openai.com'];
  // Görselin kendi alt yazısı "bu görsel yapay zeka" demeli; yapay zeka haberinin alt yazısı sayılmaz.
  const ARAC = '(ai|artificial intelligence|midjourney|dall[-·]?e|stable diffusion|firefly|sora|gemini|chatgpt|nano banana|grok)';
  const TEK = '(image|photo|picture|illustration|artwork|portrait|render(ing)?|video|graphic)';
  const ALTYAZI = new RegExp([
    `^\\W*(an? |this )?ai[- ]generated ${TEK}\\b`, `^\\W*ai[- ]generated\\W*$`, `\\(\\W*ai[- ]generated\\W*\\)`,
    `\\b${TEK}\\b( (is|was|has been))?( (entirely|fully))?[ :,(]+(ai[- ]generated\\b|(generated|created|made|produced) (with|by|using|via) ${ARAC}\\b)`,
    `^\\W*(generated|created|made) (with|by|using|via) ${ARAC}\\b`,
    `yapay ?zek[aâ]('?yla| ile| tarafından) (üretil|oluşturul|hazırlan|yapıl|çizil)(en|miş|mış|an) (bir |temsili )?(görsel|fotoğraf|resim|video|illüstrasyon)(?!ler|lar)`,
    `(görsel|fotoğraf|resim|video|illüstrasyon)(i|ı)?[ :,(]+(bu )?yapay ?zek[aâ]('?yla| ile| tarafından) (üretil|oluşturul|hazırlan|yapıl|çizil)`
  ].join('|'), 'i');
  // Sosyal medyanın kendi etiketi ve sarmalayan gönderi
  const TIKTOK = ['recommend-list-item-container', 'challenge-item', 'search_top-item', 'search_video-item', 'user-post-item', 'explore-item', 'browse-video', 'music-item'].map(x => `[data-e2e="${x}"]`).join(', ') + ', article';
  const SOSYAL = {
    // Reels ekranı sayfa değişmeden açılır, o yüzden her seferinde adrese bakılır.
    get 'instagram.com'() { return /^\/reels\//.test(location.pathname) ? 'main > div > div' : 'article, a[href*="/p/"], a[href*="/reel/"]'; },
    'facebook.com': '[role="feed"] > div, [data-virtualized], [role="article"], [aria-posinset]',
    'threads.com': '[data-pressable-container]',
    'tiktok.com': TIKTOK,
    'pinterest.com': '[data-test-id="pin"], [data-grid-item]',
    'x.com': 'article',
    'deviantart.com': 'a[href*="/art/"]',
    'linkedin.com': '.feed-shared-update-v2, [role="listitem"]'
  };
  const ETIKET = /^\W*(ai (info|content|içeriği|bilgi(si|leri))|yapay zek[aâ] içeriği|ai[- ]generated( content| media)?|creator labell?ed as ai[- ]generated|made with ai|ai modified|yapay zek[aâ] bilgi(si|leri)|yapay zek[aâ](yla| ile| tarafından) (oluşturul|üretil|değiştiril|yapıl)\S*|(içerik üreticisi|oluşturan) .{0,30}yapay zek[aâ].{0,40})\W*$/i;
  // Yapıştırılırken unutulan sohbet botu kalıntıları ve açık beyanlar
  const METIN = [
    [/\bas an ai language model\b|\bas a large language model, i\b|bir yapay zek[aâ] (dil )?modeli olarak/i, 'sohbet botu cümlesi'],
    [/oaicite|contentReference\[|\bturn\d+(search|view|news)\d+\b|\[cite_start\]/, 'sohbet botundan kopyalama kalıntısı'],
    [/\bthis (article|post|story|content|page) (was|is|has been) (\w+ )?(written|generated|created|produced) (by|with|using) (ai|artificial intelligence|chatgpt)\b|bu (yazı|içerik|makale|haber|metin) yapay zek[aâ](yla| ile| tarafından)/i, 'sayfanın kendi beyanı']
  ];

  const isimler = new WeakMap();
  const rozetler = new Map();

  function rozetle(el, yazi) {
    const r = document.createElement('div');
    r.className = 'yz-rozet yz-yuzen'; r.textContent = yazi;
    document.documentElement.append(r);
    rozetler.set(el, r);
    yerlestir();
  }
  function yerlestir() {
    for (const [el, r] of rozetler) {
      if (!el.isConnected) { r.remove(); rozetler.delete(el); continue; }
      const k = el.getBoundingClientRect();
      r.style.display = k.width ? '' : 'none';
      r.style.left = k.left + scrollX + 8 + 'px';
      r.style.top = k.top + scrollY + 8 + 'px';
    }
  }

  // İç içe eşleşmede en dıştaki gönderi
  function gonderi(el, secici) {
    let g = el.closest(secici);
    for (let u; (u = g?.parentElement?.closest(secici));) g = u;
    return g;
  }

  // Gönderiyi paylaşan hesap yapımcınınki mi? Açıklamada adının geçmesi yetmez, ilk hesap bağlantısına bakılır.
  const hesap = yol => yol.match(/^\/@?([\w.]+)(\/|$)/)?.[1].toLowerCase();
  const ORTAK_YOL = ['p', 'reel', 'reels', 'explore', 'stories', 'popular', 'watch', 'photo', 'hashtag', 'tag', 'search', 'i', 'groups', 'share'];
  function yapimcinin(g) {
    const benim = h => YZ.yapimci.sosyal.includes(h);
    if (benim(hesap(location.pathname)) || benim(g.dataset.yzHesap)) return true;
    for (const a of [g, ...g.querySelectorAll('a[href]')]) {
      if (!a.href || new URL(a.href, location.href).host !== location.host) continue;
      const h = hesap(new URL(a.href, location.href).pathname);
      if (h && !ORTAK_YOL.includes(h)) return benim(h);
    }
    return [...g.querySelectorAll('img')].some(i => benim(i.alt.match(/^([\w.]+)['’]s profile picture/i)?.[1].toLowerCase()));
  }

  function uygula(el, kesinlik) {
    let is = YZ.karar(kesinlik);
    if (!is || el.dataset.yz) return;
    if (is === 'sil' && document.contentType.startsWith('image/')) is = 'isaret';  // sayfa zaten tek görsel
    // Sosyal medyada sadece görseli değil gönderinin tamamını kaldır.
    const alan = Object.keys(SOSYAL).find(a => YZ.altinda(location.hostname, a));
    let hedef = (alan && gonderi(el, SOSYAL[alan])) || (is === 'sil' && el.closest('figure')) || el;
    // TikTok ızgarasında açıklama kartın dışında durur; ikisini birlikte kaldır.
    if (alan === 'tiktok.com') hedef = hedef.closest('[id^="grid-item-container"]') || hedef;
    if (hedef.dataset.yz || (alan && yapimcinin(hedef))) return;
    el.dataset.yz = hedef.dataset.yz = is;
    if (is === 'isaret') rozetle(hedef, YZ.yazi[kesinlik]);
    else hedef.querySelectorAll('video').forEach(v => v.pause());
    const resim = el.matches('img') ? el : hedef.querySelector('img');
    const yazi = alan ? hedef.innerText || hedef.textContent : '';
    YZ.say(is, kesinlik, hedef, {
      baslik: (yazi.trim() || resim?.alt || resim?.currentSrc.split(/[?#]/)[0].split('/').pop() || 'Adsız içerik').replace(/\s+/g, ' ').slice(0, 120),
      adres: (hedef.matches('a') ? hedef : hedef.querySelector('a[href*="/p/"], a[href*="/reel/"], a[href*="/video/"], a[href*="/status/"], a[href*="/pin/"]'))?.href || el.currentSrc || '',
      resim: resim?.currentSrc || ''
    });
  }

  // Küçültülmüş görselde damga silinir; aynı görselin büyük halinin adresini bul.
  function adresler(el, adres) {
    const l = [adres];
    const wiki = adres.match(/^(https:\/\/upload\.wikimedia\.org\/.+?)\/thumb\/(.+)\/[^/]+$/);
    if (wiki) l.push(wiki[1] + '/' + wiki[2]);
    const bag = el.closest('a')?.href;
    if (/^https?:[^?#]+\.(png|jpe?g|webp|avif)([?#]|$)/i.test(bag || '') && !/\/wiki\//.test(bag)) l.push(bag);
    const buyuk = (el.srcset || '').split(/,\s+/).map(x => x.trim().split(/\s+/)).sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]))[0]?.[0];
    if (buyuk) try { l.push(new URL(buyuk, location.href).href); } catch {}
    return [...new Set(l)].slice(0, 3);
  }

  async function gorseleBak(el) {
    const adres = el.currentSrc || el.src;
    if (!/^https?:/.test(adres) || isimler.get(el) === adres) return;
    isimler.set(el, adres);
    const k = el.getBoundingClientRect();
    if (k.width < 120 || k.height < 120) { isimler.delete(el); return; }
    const basla = performance.now();
    try { await tani(el, adres); } finally { YZ.olc(basla); }
  }

  async function tani(el, adres) {
    const u = new URL(adres);
    if (KAYNAK.some(s => s.includes('/') ? adres.includes(s) : YZ.altinda(u.hostname, s))) return uygula(el, 'kesin');
    for (const url of adresler(el, adres)) {
      const c = await YZ.yolla({ t: 'gorsel', url });
      if (c) return uygula(el, c);
    }
    const yazi = [el.alt, el.title, el.closest('figure')?.querySelector('figcaption')?.textContent].filter(Boolean).join(' ');
    if (ALTYAZI.test(yazi)) uygula(el, 'supheli');
  }

  const bakilan = new WeakMap();
  function etiketlereBak(alan) {
    for (const g of document.querySelectorAll(SOSYAL[alan])) {
      if (g.dataset.yz || g.parentElement?.closest(SOSYAL[alan])) continue;
      if (g.dataset.yzEtiket === '1') { uygula(g, 'kesin'); continue; }   // TikTok: sayfa.js koyar
      const boy = g.textContent.length + (g.dataset.yzYazi || '').length;
      if (bakilan.get(g) === boy) continue;
      if (!bakilan.has(g)) YZ.olc(performance.now());
      bakilan.set(g, boy);
      const parcalar = g.dataset.yzYazi ? [g.dataset.yzYazi] : [];
      const gez = document.createTreeWalker(g, NodeFilter.SHOW_TEXT);
      while (gez.nextNode()) {
        const m = gez.currentNode.data.trim();
        if (m) parcalar.push(m);
        if (m.length > 5 && m.length < 90 && ETIKET.test(m)) { uygula(g, 'kesin'); break; }
      }
      if (!g.dataset.yz && YZ.beyan([parcalar.join('\n').slice(0, 1500), ...[...g.querySelectorAll('img')].slice(0, 4).map(x => x.alt)].join('\n'))) uygula(g, 'supheli');
    }
  }

  function metneBak() {
    if (window !== top || YZ.ayar.supheli === 'dokunma') return;
    const kok = document.querySelector('article, main, [role="main"]') || document.body;
    const metin = (kok?.innerText || '').slice(0, 300000);
    // Konusu yapay zeka olan yazı bu cümleleri örnek diye verir; tırnak içindeki alıntı da sayılmaz.
    if (/\bAI\b|yapay ?zek|artificial intelligence|chatgpt|chatbot|\bllm\b|sohbet botu/i.test(document.title)) return;
    const tirnaksiz = metin.replace(/["“«][^"”»\n]{0,400}["”»]/g, ' ');
    const bulunan = METIN.filter(([d]) => d.test(tirnaksiz)).map(([, ad]) => ad);
    if (document.querySelectorAll('a[href*="utm_source=chatgpt.com"]').length >= 2) bulunan.push('ChatGPT\'den kopyalanmış bağlantılar');
    if (!bulunan.length) return;
    const s = document.createElement('div');
    s.className = 'yz-serit';
    s.append('Bu yazıda yapay zeka izi var: ' + bulunan.join(', '));
    const d = document.createElement('button'); d.textContent = 'Kapat'; d.onclick = () => s.remove();
    s.append(d);
    document.documentElement.append(s);
    YZ.say('isaret', 'supheli', null, { baslik: document.title, adres: location.href });
  }

  YZ.basla().then(acikMi => {
    if (!acikMi) return;
    const alan = Object.keys(SOSYAL).find(a => YZ.altinda(location.hostname, a));
    const goz = new IntersectionObserver(l => l.forEach(g => g.isIntersecting && gorseleBak(g.target)), { rootMargin: '800px', scrollMargin: '800px' });
    const izlenen = new WeakSet();
    let bekliyor = false;
    const tara = () => {
      bekliyor = false;
      document.querySelectorAll('img, video').forEach(el => {
        if (izlenen.has(el)) return;
        izlenen.add(el);
        goz.observe(el);
        // Geç yüklenen ya da adresi değişen görsele yeniden bak.
        el.addEventListener(el.tagName === 'IMG' ? 'load' : 'loadedmetadata', () => { goz.unobserve(el); goz.observe(el); });
      });
      if (alan) etiketlereBak(alan);
    };
    const iste = () => { if (!bekliyor) { bekliyor = true; setTimeout(tara, 250); } };
    new MutationObserver(iste).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-yz-etiket', 'data-yz-yazi'] });
    tara();
    setTimeout(metneBak, 1200);
    setInterval(() => rozetler.size && yerlestir(), 400);
    addEventListener('resize', yerlestir);
  });
})();
