const $ = id => document.getElementById(id);
const YAZI = { kesin: 'Tamamen yapay zeka', kismen: 'Yapay zeka etiketli', supheli: 'Etiketsiz, şüpheli' };
const sayi = n => Math.round(n).toLocaleString('tr-TR');
const sn = ms => ms < 1000 ? `${sayi(ms)} ms` : `${(ms / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn`;

(async () => {
  const ayar = { acik: true, kesin: 'sil', kismen: 'uyar', supheli: 'uyar', izinliSite: [], izinliKanal: [], ...(await chrome.storage.local.get('ayar')).ayar };
  const [sekme] = await chrome.tabs.query({ active: true, currentWindow: true });
  const sor = m => chrome.tabs.sendMessage(sekme.id, m, { frameId: 0 }).catch(() => null);
  const kaydet = async () => { await chrome.storage.local.set({ ayar }); chrome.tabs.reload(sekme.id); window.close(); };
  const degistir = (liste, x) => liste.includes(x) ? liste.filter(y => y !== x) : [...liste, x];

  $('acik').checked = ayar.acik;
  $('acik').onchange = () => { ayar.acik = $('acik').checked; kaydet(); };
  for (const a of ['kesin', 'kismen', 'supheli']) {
    $(a).append(new Option('Sil', 'sil'), new Option('Uyar', 'uyar'), new Option('Dokunma', 'dokunma'));
    $(a).value = ayar[a];
    $(a).onchange = () => { ayar[a] = $(a).value; kaydet(); };
  }

  function oge(k) {
    const li = document.createElement('li'); li.className = 'oge';
    const r = document.createElement(k.resim ? 'img' : 'span');
    if (k.resim) { r.src = k.resim; r.alt = ''; r.loading = 'lazy'; }
    const d = document.createElement('div'), a = document.createElement('a'), p = document.createElement('p'), t = document.createElement('span');
    a.textContent = k.baslik || 'Adsız içerik';
    if (/^https?:/.test(k.adres)) { a.href = k.adres; a.target = '_blank'; a.rel = 'noreferrer'; }
    t.textContent = YAZI[k.kesinlik];
    p.append(t);
    if (k.no) {
      const b = document.createElement('button');
      b.textContent = k.is !== 'sil' ? 'Sayfada bul' : k.acildi ? 'Geri getirildi' : 'Geri getir'; b.disabled = !!k.acildi;
      b.onclick = async () => { d0 = await sor({ t: 'getir', no: k.no }); ciz(); };
      p.append(b);
    } else {
      const b = document.createElement('span');
      b.textContent = k.is === 'sil' ? 'Gizlendi' : 'Uyarıldı';
      p.append(b);
    }
    d.append(a, p); li.append(r, d);
    return li;
  }

  let d0 = null, son = '', secili = null;
  const BOS = { sil: 'Bu sayfada gizlenen yok.', isaret: 'Bu sayfada uyarı yok.', gecmis: 'Henüz kayıt yok.' };
  for (const b of document.querySelectorAll('.sekme button')) b.onclick = () => { secili = b.dataset.s; ciz(); };
  async function ciz() {
    const d = d0;
    const al = await chrome.storage.local.get(['gecmis', 'toplam']);
    const L = { sil: d?.liste.filter(k => k.is === 'sil').reverse() || [], isaret: d?.liste.filter(k => k.is !== 'sil').reverse() || [], gecmis: al.gecmis || [] };
    const s = secili || (L.sil.length ? 'sil' : L.isaret.length ? 'isaret' : 'gecmis');
    $('ozet').textContent = !ayar.acik ? 'Eklenti kapalı' : !d ? 'Bu sayfada çalışmıyor' :
      d.silinen + d.uyarilan === 0 ? 'Bu sayfada yapay zeka bulunmadı' : `${d.silinen} içerik gizlendi, ${d.uyarilan} uyarı var`;
    const o = d?.olcum;
    $('hiz').textContent = o?.bakilan ? `${sayi(o.bakilan)} içeriğe bakıldı, ortalama ${sn(o.sure / o.bakilan)}` : '';
    const AD = { sil: 'Gizlenen', isaret: 'Uyarılan', gecmis: 'Geçmiş' };
    for (const b of document.querySelectorAll('.sekme button')) {
      b.textContent = `${AD[b.dataset.s]} ${L[b.dataset.s].length}`;
      b.setAttribute('aria-selected', b.dataset.s === s);
    }
    $('bos').hidden = !!L[s].length; $('bos').textContent = BOS[s];
    $('goster').hidden = s !== 'sil' || !L.sil.length;
    $('goster').textContent = d?.goster ? 'Sayfada yeniden gizle' : 'Hepsini sayfada göster';
    const iz = s + JSON.stringify(L[s]);
    if (iz !== son) { const ayni = son.startsWith(s); son = iz; const y = $('liste').scrollTop; $('liste').replaceChildren(...L[s].map(oge)); $('liste').scrollTop = ayni ? y : 0; }
    const t = al.toplam || { b: 0, s: 0, u: 0 };
    $('olcum').replaceChildren(...[
      ['Bu sayfada bakılan', sayi(o?.bakilan || 0)], ['Ortalama süre', o?.bakilan ? sn(o.sure / o.bakilan) : '-'], ['En uzun süre', o?.bakilan ? sn(o.enUzun) : '-'],
      ['Toplam bakılan', sayi(t.b)], ['Toplam gizlenen', sayi(t.s)], ['Toplam uyarı', sayi(t.u)]
    ].flatMap(([a, b]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; return [x, y]; }));
  }
  $('goster').onclick = async () => { d0 = await sor({ t: 'goster', acik: !d0.goster }); ciz(); };
  d0 = await sor({ t: 'durum' });
  await ciz();
  setInterval(async () => { d0 = await sor({ t: 'durum' }); ciz(); }, 1000);

  if (d0?.kanal) {
    $('kanal').hidden = false;
    $('kanal').textContent = ayar.izinliKanal.includes(d0.kanal) ? `${d0.kanal} iznini kaldır` : `${d0.kanal} kanalına izin ver`;
    const kanal = d0.kanal;
    $('kanal').onclick = () => { ayar.izinliKanal = degistir(ayar.izinliKanal, kanal); kaydet(); };
  }
  if (d0 && sekme.url?.startsWith('http')) {
    const host = new URL(sekme.url).hostname.replace(/^www\./, '');
    $('site').hidden = false;
    $('site').textContent = ayar.izinliSite.includes(host) ? `${host} üzerinde aç` : `${host} üzerinde kapat`;
    $('site').onclick = () => { ayar.izinliSite = degistir(ayar.izinliSite, host); kaydet(); };
  }
})();
