// Ayarlar ve sayaç: bütün sayfalarda ilk bu yüklenir.
// Başlıkta geçerse yeter: "AI Short Film", "AI Cover", "[AI]", "Sora AI"
const BASLIKTA = /(?<![\w-])a\.?i\.?[- ]?(generated|made|created|animat\w+|anime|((mini|short|horror|original|live-action|robot|sci-fi|anime|music|love|cinematic|cinema) ){0,3}(film|movie|series|drama|trailer|clip|short|meme)s?|music|song|cover|cats?|videos?|narrated)\b(?! (generat|maker|editor|tool|creator|app|festival|detect|ban))|\[ai\]|\b(sora|veo|kling)( ?\d(\.\d)?)? ai\b|yapay ?zek[aâ] (kedi|film|video|şarkı|cover|animasyon)(?!\S* (arac|araç|oluştur|üret|düzenle|uygulama|yasa))/i;
// Açıklamada yapım cümlesi aranır; yapay zekadan söz etmek yetmez.
const BEYAN = /\bai[- ]generated (video|film|movie|content|image|visual|animation|cover|song|music|cat|character|art)s?\b|\bai[- ]?(powered |assisted )?((mini|short|dramatic|horror|anime|sci-fi|cinematic) ){1,3}(film|movie)s?\b|\bai covers?\b|#ai_?(video|film|movie|art|artwork|artist|music|song|cover|cat|animal|animation|anime|visual|design|content|creator|generated|short|model|photo)s?\b|#(aigc\w*|midjourney\w*|klingai|soraai|sora2|veo3|higgsfield\w*|stablediffusion|yapayzeka(video|sanat|görsel|film)\w*)\b|\b(made|created|generated|produced|animated)( \w+)? (with|by|using) (the (help|assistance) of )?(ai|artificial intelligence|veo|sora|kling|runway|midjourney|suno|udio|dreamina|hailuo|seedance|higgsfield|google veo|nano banana|@?reve_image|@?openart\w*|@?pollo ?ai\w*|@?higgsfield\w*|@?leonardo\.? ?ai\w*)\b|assistance of artificial intelligence|yapay ?zek[aâ]('?yla| ile| destekli| tarafından| kullanılarak)[^.\n]{0,30}(üretil|hazırlan|oluşturul|yapıl|çizil|canlandır|dramatik|kısa film|görsel üretim)/i;
// Yalnız sesi, müziği ya da kapağı yapay zeka olan video baştan sona yapay zeka değildir.
const PARCA = /\b(ses|sesi|sesler|seslendirme|müzik|müziği|kapak|altyazı|dublaj|voice|voiceover|narration|audio|music|thumbnail|subtitles|dubbing)\b[^.\n]{0,30}(yapay ?zek|\bai\b|artificial intelligence)/i;
const DEGIL = /\bno ai\b|without (any |using )?ai\b|not (made|generated|created) (by|with|using) ai|yapay zek[aâ] (kullanılma|değil)/i;
const DERS = /\bi (made|created|tried|asked|used)\b|yaptı[mk]\b|denedi[mk]\b|best ai\b|\bhow (to|i)\b|tutorial|\bguide\b|\breview\b|\bvs\.?\b|\bnews\b|haber|from scratch|nedir|nasıl (yap|kullan|çalış)|dersi?\b|rehber|like a pro/i;

// Eklentinin yapımcısının hesapları: hiçbir yerde işaretlenmez. Pencerede ve README'de açıkça yazar.
const YAPIMCI = {
  youtube: ['@tilvikotr', '@tilviko'],
  sosyal: ['tilviko', 'tilvikotr'],        // Instagram, TikTok, Facebook, X, Threads
  site: ['ugurlutaha07.github.io']
};

const YZ = {
  yapimci: YAPIMCI,
  ayar: { acik: true, kesin: 'sil', kismen: 'uyar', supheli: 'uyar', izinliSite: [], izinliKanal: [] },
  yazi: { kesin: 'Yapay zeka', kismen: 'Yapay zeka etiketli', supheli: 'Yapay zeka olabilir' },
  sayac: { silinen: 0, uyarilan: 0 },

  // Yapan kişi yapay zekayı kendi söylüyor mu? "Yapay zeka kullanılmadı" diyenler ve ders videoları sayılmaz.
  beyan(metin, baslik = metin) {
    if (DEGIL.test(metin) || DERS.test(baslik)) return false;
    return BASLIKTA.test(baslik) || (BEYAN.test(metin) && !PARCA.test(metin));
  },

  // Kullanıcının kendi üretimleri ve özel dosyaları: buralara hiç dokunma.
  haric: ['chatgpt.com', 'openai.com', 'claude.ai', 'gemini.google.com', 'aistudio.google.com', 'labs.google',
    'copilot.microsoft.com', 'grok.com', 'midjourney.com', 'perplexity.ai', 'mail.google.com', 'drive.google.com',
    'docs.google.com', 'photos.google.com', 'localhost', '127.0.0.1'],

  altinda: (host, alan) => host === alan || host.endsWith('.' + alan),

  async basla() {
    const k = await chrome.storage.local.get('ayar');
    Object.assign(this.ayar, k.ayar);
    const host = location.hostname;
    return this.ayar.acik && ![...this.haric, ...this.yapimci.site, ...this.ayar.izinliSite].some(a => this.altinda(host, a));
  },

  ders: baslik => DERS.test(baslik),

  // kesinlik: 'kesin' | 'kismen' | 'supheli'  ->  yapılacak iş: 'sil' | 'isaret' | null
  karar(kesinlik) {
    const s = this.ayar[kesinlik];
    return s === 'sil' ? 'sil' : s === 'uyar' ? 'isaret' : null;
  },

  // Gizlenen ve işaretlenen her içerik listeye girer; pencere bu listeyi gösterir.
  liste: [],
  _no: 0,
  acilan: new Set(),      // kullanıcının geri getirdikleri: yeniden gizleme
  say(is, kesinlik, el, bilgi = {}) {
    const k = { is, kesinlik, el, kimlik: el?.dataset.yzId, baslik: bilgi.baslik || '', adres: bilgi.adres || '', resim: bilgi.resim || '' };
    const eski = k.adres && this.liste.find(x => x.adres === k.adres);
    if (eski) return void Object.assign(eski, k);    // aynı içerik sayfada ikinci kez çıktı
    if (is === 'sil') this.sayac.silinen++; else this.sayac.uyarilan++;
    this.liste.push({ no: ++this._no, ...k });
    if (this.liste.length > 500) this.liste.shift();
    this._bekleyen[is === 'sil' ? 's' : 'u']++;
    if (/^https?:/.test(k.adres)) this._yeni.push({ is, kesinlik, baslik: k.baslik, adres: k.adres, resim: k.resim });
    this.bildir();
  },

  // Performans: kaç içeriğe bakıldı, her biri kaç milisaniye sürdü.
  olcum: { bakilan: 0, sure: 0, enUzun: 0 },
  _bekleyen: { b: 0, s: 0, u: 0 },
  _yeni: [],
  olc(baslangic) {
    const ms = performance.now() - baslangic;
    this.olcum.bakilan++; this.olcum.sure += ms; this.olcum.enUzun = Math.max(this.olcum.enUzun, ms);
    this._bekleyen.b++;
    this.bildir();
  },
  bildir() {
    if (this._t) return;
    this._t = setTimeout(() => {
      this._t = null;
      this.yolla({ t: 'say', n: this.sayac.silinen + this.sayac.uyarilan, ust: window === top, ek: this._bekleyen, yeni: this._yeni });
      this._yeni = [];
      this._bekleyen = { b: 0, s: 0, u: 0 };
    }, 400);
  },

  geriGetir(no) {
    const k = this.liste.find(x => x.no === no);
    if (!k) return;
    if (k.is === 'sil') { k.acildi = true; if (k.adres) this.acilan.add(k.adres); }
    // YouTube kartı bu arada başka videoya vermiş olabilir; o zaman dokunma.
    if (!k.el?.isConnected || k.el.dataset.yzId !== k.kimlik) return;
    if (k.is === 'sil') k.el.dataset.yz = 'temiz';
    k.el.scrollIntoView({ block: 'center' });
    k.el.animate([{ outline: '4px solid #111214' }, { outline: '4px solid transparent' }], 1600);
  },

  // Eklenti güncellenince eski sayfadaki bağlantı kopar; sessizce geç.
  async yolla(m) { try { return await chrome.runtime.sendMessage(m); } catch { return null; } }
};

chrome.runtime.onMessage.addListener((m, _g, cevap) => {
  if (window !== top) return;
  const kok = document.documentElement;
  if (m.t === 'goster') kok.toggleAttribute('data-yz-goster', m.acik);
  if (m.t === 'getir') YZ.geriGetir(m.no);
  cevap({
    ...YZ.sayac, olcum: YZ.olcum, goster: kok.hasAttribute('data-yz-goster'), kanal: YZ.kanal?.() || null,
    liste: YZ.liste.map(k => ({ no: k.no, is: k.is, kesinlik: k.kesinlik, baslik: k.baslik, adres: k.adres, resim: k.resim, acildi: !!k.acildi }))
  });
});
