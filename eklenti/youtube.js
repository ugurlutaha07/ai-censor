// YouTube: her videonun "Bu içerik nasıl oluşturuldu?" bilgisini sorar.
(() => {
  const KART = ['ytd-rich-item-renderer', 'ytd-video-renderer', 'yt-lockup-view-model', 'ytd-compact-video-renderer',
    'ytd-grid-video-renderer', 'ytd-reel-item-renderer', 'ytm-shorts-lockup-view-model-v2', 'ytm-shorts-lockup-view-model',
    'ytm-video-with-context-renderer', 'ytm-rich-item-renderer', 'ytd-ad-slot-renderer'].join(',');
  const BAG = 'a[href*="/watch?v="],a[href*="/shorts/"]';
  // Etiketin dili değişir, yardım sayfasının numarası değişmez. (15569972 = sadece otomatik dublaj, ona dokunma.)
  const YZ_YARDIM = /answer\/(15447836|14328491)\b/;
  const MASKE = 'engagementPanels.engagementPanelSectionListRenderer.content.structuredDescriptionContentRenderer.items.howThisWasMadeSectionViewModel,'
    + 'contents.twoColumnWatchNextResults.results.results.contents(videoPrimaryInfoRenderer.title,videoSecondaryInfoRenderer('
    + 'attributedDescription.content,owner.videoOwnerRenderer(title,navigationEndpoint.browseEndpoint.canonicalBaseUrl)))';
  const GUN = 864e5;

  const bellek = new Map();   // id -> { ai, kanal } sözü
  const kuyruk = [];
  let calisan = 0, dinlen = 0, surum;

  const kimlik = href => {
    try {
      const u = new URL(href, location.origin);
      const id = u.pathname === '/watch' ? u.searchParams.get('v') : u.pathname.match(/^\/(?:shorts|embed)\/([^/]+)/)?.[1];
      return /^[\w-]{11}$/.test(id || '') ? id : null;
    } catch { return null; }
  };
  const kanalAdi = y => { try { return y ? decodeURIComponent(y).toLowerCase().match(/^\/(@[^/]+|channel\/[^/]+)/)?.[1] || null : null; } catch { return null; } };
  const istemci = () => {
    if (!surum) for (const s of document.scripts) {
      const m = s.textContent.match(/"INNERTUBE_CLIENT_VERSION":"(2\.[\d.]+)"/);
      if (m) { surum = m[1]; break; }
    }
    return surum || '2.20261215.01.00';
  };

  async function sor(id) {
    const r = await fetch('/youtubei/v1/next?prettyPrint=false&fields=' + encodeURIComponent(MASKE), {
      method: 'POST', credentials: 'omit', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: istemci(), hl: 'en' } }, videoId: id })
    });
    if (!r.ok) { if (r.status === 429 || r.status === 403) dinlen = Date.now() + 60000; throw new Error(r.status); }
    const j = await r.json();
    const ic = j.contents?.twoColumnWatchNextResults?.results?.results?.contents || [];
    const bas = ic.find(x => x.videoPrimaryInfoRenderer)?.videoPrimaryInfoRenderer.title;
    const alt = ic.find(x => x.videoSecondaryInfoRenderer)?.videoSecondaryInfoRenderer;
    const panel = JSON.stringify(j.engagementPanels || '');
    const baslik = bas?.runs?.map(x => x.text).join('') || bas?.simpleText || '';
    const c = {
      baslik: baslik.slice(0, 120),
      ai: YZ_YARDIM.test(panel),
      beyan: YZ.beyan(baslik + '\n' + (alt?.attributedDescription?.content || '').slice(0, 1500), baslik),
      kanal: kanalAdi(alt?.owner?.videoOwnerRenderer?.navigationEndpoint?.browseEndpoint?.canonicalBaseUrl)
    };
    // Google'ın kendi araçlarıyla üretilen videoda etikette kaynak adı da yazar.
    if (c.ai && /"attributionText":\{"content":"/.test(panel)) c.beyan = true;
    // Adında "AI" geçen kanalın etiketli videosu; ders ve incelemeler hariç.
    c.ders = YZ.ders(baslik);
    const ad = alt?.owner?.videoOwnerRenderer?.title?.runs?.map(x => x.text).join('') || '';
    if (c.ai && !c.ders && /(^|[^\p{L}])AI([^\p{L}]|$)/u.test(ad)) c.beyan = true;
    return c;
  }

  // Kanalın geçmişi: bakılan videolarının kaçı baştan sona yapay zeka?
  const kanallar = new Map();
  const kanalHazir = chrome.storage.local.get('kanallar2').then(k => Object.entries(k.kanallar2 || {}).forEach(([a, b]) => kanallar.set(a, b)));
  function kanalaYaz(c) {
    if (!c.kanal) return;
    const [tam, hepsi] = kanallar.get(c.kanal) || [0, 0];
    kanallar.delete(c.kanal);
    kanallar.set(c.kanal, [tam + (c.ai && c.beyan ? 1 : 0), hepsi + 1]);
    clearTimeout(kanalaYaz.t);
    kanalaYaz.t = setTimeout(() => chrome.storage.local.set({ kanallar2: Object.fromEntries([...kanallar].slice(-800)) }), 1000);
  }
  const ureticiKanal = k => { const [tam, hepsi] = kanallar.get(k) || [0, 0]; return tam >= 2 && tam / hepsi >= 0.7; };

  // kesin: etiketli ve baştan sona yapay zeka · kismen: yalnız etiketli · supheli: etiketsiz ama iz var
  function sinif(c) {
    const iz = c.beyan || (!c.ders && ureticiKanal(c.kanal));
    return c.ai ? (iz ? 'kesin' : 'kismen') : iz ? 'supheli' : null;
  }

  function ilerle() {
    while (calisan < 12 && kuyruk.length) {
      const is = kuyruk.shift();
      calisan++;
      is().finally(() => { calisan--; ilerle(); });
    }
  }

  function bak(id) {
    if (bellek.has(id)) return bellek.get(id);
    const soz = (async () => {
      const a = 'w2:' + id;
      await kanalHazir;
      const k = (await chrome.storage.local.get(a))[a];
      // "Yapay zeka" cevabı 60 gün, "değil" cevabı 2 gün geçerli: etiket sonradan eklenebiliyor.
      if (k && Date.now() - k.z < (k.ai ? 60 : 2) * GUN) return k;
      if (Date.now() < dinlen) throw new Error('dinleniyor');
      const c = await new Promise((tamam, hata) => { kuyruk.push(() => sor(id).then(tamam, hata)); ilerle(); });
      kanalaYaz(c);
      chrome.storage.local.set({ [a]: { ...c, z: Date.now() } });
      return c;
    })();
    bellek.set(id, soz);
    soz.catch(() => setTimeout(() => bellek.delete(id), 60000));
    return soz;
  }

  const sayfaKanali = () => kanalAdi(location.pathname);
  const izinli = k => !!k && (YZ.yapimci.youtube.includes(k) || YZ.ayar.izinliKanal.includes(k));

  function uygula(kart, durum, yazi) {
    kart.querySelector(':scope > .yz-rozet')?.remove();
    kart.dataset.yz = durum;
    if (durum !== 'isaret') return;
    const r = document.createElement('div');
    r.className = 'yz-rozet'; r.textContent = yazi;
    kart.append(r);
  }

  async function kartaBak(kart) {
    if (kart.parentElement?.closest(KART)) return;
    // Yapay zeka etiketli reklam: YouTube etiketi doğrudan kartın üstüne koyuyor.
    const reklam = kart.querySelector('ad-disclosure-banner-view-model');
    const id = kimlik(kart.querySelector(BAG)?.href || '');
    const anahtar = id || (reklam ? 'reklam' : null);
    if (!anahtar || kart.dataset.yzId === anahtar) return;
    if (kart.querySelector(BAG)?.href.includes('list=') && !reklam) return;   // çalma listesi kartı, tek video değil
    kart.dataset.yzId = anahtar;

    let c = null;
    const basla = performance.now();
    const baslikOku = () => kart.querySelector('#video-title, h3')?.textContent.trim().slice(0, 120) || '';
    const bitir = kesinlik => {
      if (kart.dataset.yzId !== anahtar) return;      // YouTube kartı başka videoya vermiş
      const is = kesinlik && YZ.karar(kesinlik);
      uygula(kart, is || 'temiz', YZ.yazi[kesinlik]);
      if (is) YZ.say(is, kesinlik, kart, id ? { baslik: c?.baslik || baslikOku(), adres: 'https://www.youtube.com/watch?v=' + id, resim: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` } : { baslik: 'Yapay zeka etiketli reklam' });
    };
    if (reklam) return bitir('kesin');

    if (YZ.ayar.kesin === 'sil') uygula(kart, 'bekle');
    const sure = setTimeout(() => kart.dataset.yz === 'bekle' && uygula(kart, 'temiz'), 4000);
    try { c = await bak(id); } catch {}
    YZ.olc(basla);
    clearTimeout(sure);
    if (YZ.acilan.has('https://www.youtube.com/watch?v=' + id) || izinli(c?.kanal) || izinli(sayfaKanali())) return bitir(null);
    bitir(c && sinif(c));
  }

  // --- Açılan videonun kendisi ---
  let acik = null, kilitli = false, ustuste = 0, acikKanal = null;
  const gecilen = new Set();
  const durdur = () => document.querySelectorAll('video').forEach(v => v.pause());
  document.addEventListener('play', () => kilitli && durdur(), true);
  const perdeKaldir = () => { kilitli = false; document.querySelector('.yz-perde')?.remove(); };

  function perde(id, kanal, ne) {
    const kaynak = ne === 'supheli' ? 'YouTube etiketi yok, başlıkta, açıklamada ya da kanalda yapay zeka izi var.' : 'YouTube bu videoyu yapay zeka içeriği olarak etiketlemiş.';
    perdeKaldir(); kilitli = true; durdur();
    const p = document.createElement('div');
    p.className = 'yz-perde';
    const kutu = document.createElement('div');
    const ad = document.createElement('strong'); ad.textContent = 'AI Censor';
    const h = document.createElement('h2'); h.textContent = ne === 'kesin' ? 'Bu video yapay zeka ile yapılmış' : 'Bu videoda yapay zeka olabilir';
    const a = document.createElement('p'); a.textContent = kaynak;
    const dugme = (yazi, is, ana) => {
      const d = document.createElement('button'); d.textContent = yazi; d.onclick = is;
      if (ana) d.className = 'ana';
      return d;
    };
    const ac = () => { gecilen.add(id); perdeKaldir(); document.querySelector('video')?.play(); };
    kutu.append(ad, h, a);
    if (window === top) kutu.append(dugme('Geri dön', () => { perdeKaldir(); history.length > 1 ? history.back() : location.assign('/'); }, true));
    kutu.append(dugme('Yine de izle', ac));
    if (kanal) kutu.append(dugme('Bu kanala hep izin ver', async () => {
      const { ayar = {} } = await chrome.storage.local.get('ayar');
      YZ.ayar.izinliKanal = [...new Set([...(ayar.izinliKanal || []), kanal])];
      await chrome.storage.local.set({ ayar: { ...YZ.ayar, ...ayar, izinliKanal: YZ.ayar.izinliKanal } });
      ac();
    }));
    p.append(kutu);
    document.documentElement.append(p);
    kutu.querySelector('button').focus();
  }

  async function sayfayaBak() {
    const id = kimlik(location.href);
    if (id === acik) return;
    acik = id; acikKanal = null; perdeKaldir();
    if (!id) return;
    let c = null;
    try { c = await bak(id); } catch {}
    if (acik !== id) return;
    acikKanal = c?.kanal || null;
    const ne = c && sinif(c);
    const is = ne && !izinli(c.kanal) && !gecilen.has(id) && YZ.karar(ne);
    if (!is) { ustuste = 0; return; }
    YZ.say(is, ne, null, { baslik: c.baslik, adres: location.href, resim: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` });
    if (is === 'isaret') return YZ_serit({ kesin: 'Bu video yapay zeka ile yapılmış', kismen: 'YouTube bu videoya yapay zeka etiketi koymuş', supheli: 'Bu video yapay zeka olabilir' }[ne]);
    if (location.pathname.startsWith('/shorts/') && ustuste++ < 20) {
      // Sayfa yeni açıldıysa "sonraki" düğmesi geç gelir; 5 saniye boyunca dene.
      kilitli = true;
      for (let i = 0; i < 20 && acik === id; i++) {
        durdur();
        document.querySelector('#navigation-button-down button')?.click();
        await new Promise(r => setTimeout(r, 250));
        if (kimlik(location.href) !== id) { kilitli = false; return sayfayaBak(); }
      }
      if (acik !== id) return;
    }
    perde(id, c.kanal, ne);
  }

  function YZ_serit(yazi) {
    document.querySelector('.yz-serit')?.remove();
    const s = document.createElement('div');
    s.className = 'yz-serit'; s.textContent = yazi;
    document.documentElement.append(s);
    setTimeout(() => s.remove(), 6000);
  }

  YZ.kanal = () => sayfaKanali() || acikKanal;

  YZ.basla().then(acikMi => {
    if (!acikMi) return;
    let bekliyor = false;
    const tara = () => {
      bekliyor = false;
      sayfayaBak();
      if (window === top) document.querySelectorAll(KART).forEach(kartaBak);
    };
    const iste = () => { if (!bekliyor) { bekliyor = true; setTimeout(tara, 80); } };
    new MutationObserver(iste).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
    addEventListener('yt-navigate-finish', iste);
    iste();
  });
})();
