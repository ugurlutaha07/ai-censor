<div align="center">

<img src="resim/logo.png" alt="AI Censor" width="112">

# AI Censor

**Yapay zeka içeriklerini gözünün önünden kaldıran tarayıcı eklentisi.**

Yapay zeka ile yapılmış videoları ve görselleri gizler. Emin olmadığında silmez, üstüne uyarı koyar.

<br>

<a href="https://github.com/ugurlutaha07/ai-censor/releases/latest/download/AI-Censor.zip"><img src="https://img.shields.io/badge/%C3%9CCRETS%C4%B0Z_%C4%B0ND%C4%B0R-111111?style=for-the-badge" alt="Ücretsiz indir" height="42"></a>

![Chrome, Edge, Brave, Opera](https://img.shields.io/badge/Chrome_%C2%B7_Edge_%C2%B7_Brave_%C2%B7_Opera-555555?style=flat-square) ![Hesap gerekmez](https://img.shields.io/badge/hesap-gerekmez-555555?style=flat-square)

[Kurulum](#kurulum) &nbsp;·&nbsp; [Ne yapar](#ne-yapar) &nbsp;·&nbsp; [Nasıl çalışır](#nasıl-çalışır) &nbsp;·&nbsp; [Gizlilik](#gizlilik)

<br>

<img src="resim/tanitim.png" alt="YouTube araması ve eklentinin gizlenenler listesi" width="860">

</div>

<br>

## Kurulum

Chrome, Edge, Brave ve Opera'da aynı yol geçerli. Bilgisayar gerekir, telefonda çalışmaz.

1. [AI-Censor.zip](https://github.com/ugurlutaha07/ai-censor/releases/latest/download/AI-Censor.zip) dosyasını indir ve aç. İçinden `AI-Censor` klasörü çıkar. Klasörü silmeyeceğin bir yere koy, çünkü eklenti oradan çalışır.
2. Adres çubuğuna `chrome://extensions` yaz. Sağ üstten **Geliştirici modu**nu (Developer mode) aç.
3. **Paketlenmemiş öğe yükle**'ye (Load unpacked) bas ve `AI-Censor` klasörünü seç.

Bitti. Açık YouTube sayfalarını bir kez yenile.

![Eklentiler sayfası](resim/eklentiler.png)

**Güncelleme:** Eklenti kendiliğinden güncellenmez. Yeni zip'i indir, eski klasörün içindekilerle değiştir, eklentiler sayfasında yenile simgesine bas.

## Ne yapar

<table>
<tr>
<td width="33%" valign="top">

**YouTube**<br>
Yapay zeka ile yapılmış videoyu kaldırır. Etiketi olan ama tamamı yapay zeka mı belli olmayan videoyu işaretler.

</td>
<td width="33%" valign="top">

**Shorts**<br>
Yapay zeka videosunu atlar. Böyle bir videoyu kendin açarsan durdurur ve sana sorar.

</td>
<td width="33%" valign="top">

**Instagram, Facebook, TikTok**<br>
Yapay zeka etiketli gönderileri gizler. Etiketi yok ama açıklamasında yazıyorsa işaretler.

</td>
</tr>
<tr>
<td width="33%" valign="top">

**Diğer siteler**<br>
Dosyasında yapay zeka üretim damgası olan görselleri gizler. DeviantArt'ta belirtilen çalışmaları da tanır.

</td>
<td width="33%" valign="top">

**Gizlenenler listesi**<br>
Simgeye basınca neyin gizlendiğini ve neyin uyarı aldığını görürsün. Tek tıkla geri gelir.

</td>
<td width="33%" valign="top">

**Karar sende**<br>
Hepsini gizle, yalnız uyar ya da dokunma. İstediğin kanala veya siteye izin ver.

</td>
</tr>
</table>

## Neyi kaçırır

Üreticisi etiketlemediyse ve başka iz de yoksa içerik gözden kaçar. Bir videonun tamamı mı yapay zeka, eklenti bunu tahmin eder ve bazen yanılır. X desteği deneme aşamasında.

## Gizlilik

Hesap istemez, geliştiriciye veri göndermez. Bir videonun etiketini öğrenmek için YouTube'a, bir görselin damgasını okumak için görselin sitesine istek gider. Ayarlar ve geçmiş yalnız tarayıcında durur.

YouTube, Instagram, Facebook ve TikTok ile bağlantısı yoktur.

## Nasıl çalışır

Eklenti içeriğin yapay zeka olup olmadığını resme bakarak tahmin etmez. İçeriğin bıraktığı izleri okur: platformun etiketi, üreticinin açıklaması ve dosyanın içindeki üretim damgası.

1. **Bulur.** Sayfadaki video, gönderi ve görselleri sen kaydırdıkça takip eder.
2. **Okur.** Her içerik için aşağıdaki izlere bakar.
3. **Karar verir.** İzlerin ne kadar güçlü olduğuna göre gizler, uyarı koyar ya da dokunmaz.
4. **Kaydeder.** Sonucu listeye yazar, gizleneni oradan geri getirebilirsin.

| Nerede | Neye bakar |
|---|---|
| YouTube, Shorts | YouTube'un "Bu içerik nasıl oluşturuldu?" etiketi, başlık, açıklama, kanalın önceki videoları |
| TikTok | Videonun sayfa verisindeki yapay zeka etiketi, açıklama |
| Instagram, Facebook | Gönderideki "AI içeriği" etiketi, açıklama |
| DeviantArt | Çalışmanın sayfa verisindeki yapay zeka bilgisi |
| Diğer siteler | Görsel dosyasındaki C2PA / IPTC damgası, Stable Diffusion, ComfyUI, NovelAI ve Midjourney izleri, görselin alt yazısı, bilinen üretim sunucuları |

| Karar | Ne zaman | Varsayılan |
|---|---|---|
| Yapay zeka | Etiket var ve içeriğin tamamının üretildiğini gösteren ikinci bir iz var. Görselde tek başına tam üretim damgası yeter. | Gizler |
| Yapay zeka etiketli | Etiket var, ne kadarının üretildiği belli değil | Uyarır |
| Yapay zeka olabilir | Etiket yok, başka bir iz var | Uyarır |

Instagram, Facebook ve TikTok'ta platformun etiketi tek başına gizlemeye yeter. Üç kararın karşılığını da Ayarlar'dan değiştirebilirsin.

### Teknik veriler

| | |
|---|---|
| Altyapı | Manifest V3, saf JavaScript, dış kütüphane yok |
| Boyut | Zip 27 KB |
| İzinler | `storage` ve ziyaret ettiğin sitelere erişim |
| Aynı anda sorgu | YouTube için en çok 12 |
| Görselden okunan | Önce ilk 256 KB, gerekirse son 96 KB. 120 pikselden küçük görsellere bakmaz. |
| Hatırlama süresi | Etiketli video 60 gün, etiketsiz video 2 gün |
| Geçmiş | Son 200 içerik, gizli sekmede kaydedilmez |

**Deneme sonucu** (1.2 sürümü, YouTube): Sıradan aramalarda 545 sonuçtan 7'si gizlendi, 48'i uyarı aldı. Hepsinde YouTube'un kendi etiketi vardı. Yapay zeka aramalarında 189 sonuçtan 67'si gizlendi, 79'u uyarı aldı.

<br>

<div align="center">

<a href="https://github.com/ugurlutaha07/ai-censor"><img src="resim/yildiz.png" alt="İşine yaradıysa yıldız bırakırsan sevinirim." width="860"></a>

</div>
