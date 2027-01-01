// Görsel dosyalarının içindeki üretim damgasını okur. Dosya hiçbir yere gönderilmez.
const bellek = new Map();
const BAS = 256 * 1024, SON = 96 * 1024, TAVAN = 1536 * 1024;

function damga(baytlar) {
  // Bazı damgalar UTF-16 yazılır; sıfır baytları atınca ikisi de aynı okunur.
  const m = new TextDecoder('latin1').decode(baytlar.filter(b => b !== 0));
  if (m.includes('trainedAlgorithmicMedia')) return 'kesin';                            // C2PA / IPTC: tamamen üretilmiş
  if (/Steps: \d+, Sampler: /.test(m)) return 'kesin';                                  // Stable Diffusion
  if (m.includes('"class_type"') && /KSampler|SamplerCustom/.test(m)) return 'kesin';   // ComfyUI
  if (/Software.{0,6}NovelAI/.test(m) || /Job ID: [0-9a-f]{8}-[0-9a-f]{4}-/.test(m)) return 'kesin'; // NovelAI, Midjourney
  if (/compositeWithTrainedAlgorithmicMedia|compositeSynthetic/.test(m)) return 'kismen';            // kısmen yapay zeka
  return null;
}

async function oku(yanit, tavan) {
  const okur = yanit.body.getReader(), parca = [];
  let n = 0;
  while (n < tavan) {
    const { done, value } = await okur.read();
    if (done) break;
    parca.push(value); n += value.length;
  }
  okur.cancel().catch(() => {});
  const t = new Uint8Array(n);
  let i = 0;
  for (const p of parca) { t.set(p, i); i += p.length; }
  return t;
}

async function gorsel(url) {
  const iste = aralik => fetch(url, { credentials: 'omit', headers: { Range: aralik }, signal: AbortSignal.timeout(10000) });
  const r = await iste(`bytes=0-${BAS - 1}`);
  if (!r.ok || !/^(image\/|video\/|application\/octet-stream)/.test(r.headers.get('content-type') || '')) { r.body?.cancel(); return null; }
  const bas = await oku(r, r.status === 206 ? BAS : TAVAN);
  const s = damga(bas);
  if (s) return s;
  // WebP ve bazı PNG'lerde damga dosyanın sonundadır.
  const boy = +(r.headers.get('content-range')?.split('/')[1]) || 0;
  if (r.status === 206 && boy > BAS) {
    const k = await iste(`bytes=${Math.max(BAS, boy - SON)}-${boy - 1}`);
    if (k.status === 206) return damga(await oku(k, SON));
    k.body?.cancel();
  }
  return null;
}

// Bütün zamanların toplamı. Sıraya konur, iki sekme birbirinin sayısını ezmez.
let sira = Promise.resolve();
function topla(ek, yeni = []) {
  sira = sira.then(async () => {
    const t = (await chrome.storage.local.get('toplam')).toplam || { b: 0, s: 0, u: 0 };
    for (const k of ['b', 's', 'u']) t[k] += ek?.[k] || 0;
    const kayit = { toplam: t };
    if (yeni.length) {
      const z = Date.now(), yeniler = yeni.map(x => ({ ...x, z })).reverse(), adresler = new Set(yeni.map(x => x.adres));
      const eski = (await chrome.storage.local.get('gecmis')).gecmis || [];
      kayit.gecmis = [...yeniler, ...eski.filter(x => !adresler.has(x.adres))].slice(0, 200);
    }
    await chrome.storage.local.set(kayit);
  }).catch(() => {});
}

chrome.runtime.onMessage.addListener((m, g, cevap) => {
  if (m.t === 'say' && g.tab) {
    topla(m.ek, g.tab.incognito ? [] : m.yeni);
    if (!m.ust) return;
    chrome.action.setBadgeBackgroundColor({ color: '#111214' });
    chrome.action.setBadgeText({ tabId: g.tab.id, text: m.n ? String(m.n) : '' });
  }
  if (m.t === 'gorsel') {
    if (!bellek.has(m.url)) {
      if (bellek.size > 3000) bellek.clear();
      bellek.set(m.url, gorsel(m.url).catch(() => null));
    }
    bellek.get(m.url).then(cevap);
    return true;
  }
});

// Eski video kayıtlarını ara sıra temizle.
async function temizle() {
  const hepsi = Object.entries(await chrome.storage.local.get(null)).filter(([k]) => /^w2?:/.test(k));
  const eski = hepsi.filter(([k, v]) => Date.now() - v.z > (k.startsWith('w:') ? 0 : v.ai ? 60 : 2) * 864e5).map(([k]) => k);
  if (eski.length) chrome.storage.local.remove(eski);
}
chrome.runtime.onStartup.addListener(temizle);
chrome.runtime.onInstalled.addListener(() => { temizle(); chrome.storage.local.remove('kanallar'); });
