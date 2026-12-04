# Laptop GDN Stüdyosu — Claude Code rehberi

Laptop kampanyaları için Google Display Network (GDN) HTML5 banner setlerini
üreten bir web uygulaması. Kullanıcı 1–3 laptop girer (görsel, model adı,
fiyat, 0–3 özellik) ve başlık/alt metin/buton yazar; uygulama üç set için canlı önizleme ve çıktı üretir:
- **GDN** (7 boyut): HTML5 ZIP (Google Ads'e yüklenebilir) + PNG
- **SM** (sosyal medya, 4 boyut): PNG; logo ve buton yok, story'de üst 250 / alt 384 px (%20) boş
- **PMAX** (Performance Max, 4 boyut): PNG; logo ve buton var
Önizleme üstündeki sekmelerle set seçilir; "Hepsini indir" tüm setleri tek ZIP'te verir:
`Kampanya Adı/GDN|SM|PMAX/[kampanya]_[tür]_[ebat].png|.zip`; GDN'de ZIP'ler `GDN/HTML5/`, PNG'ler `GDN/PNG/` altında. Arayüz dili Türkçedir.

## Komutlar

- `npm install` — bağımlılıklar
- `npm run dev` — geliştirme sunucusu (http://localhost:5173)
- `npm run build` — tip kontrolü + üretim çıktısı (`dist/`)
- `npm run build:single` — tüm uygulama tek HTML dosyasında (`dist-single/index.html`), paylaşmak için
- `npm run preview` — derlenmiş çıktıyı Pages'teki yoluyla sunar: http://localhost:4173/gdn-banner-studio/

## Yayın
`main`'e her push'ta `.github/workflows/deploy.yml` uygulamayı derleyip GitHub Pages'e
yayınlar: https://cangrbz.github.io/gdn-banner-studio/ — Pages alt klasörde çalıştığı için
`vite.config.ts`'te derleme/preview `base`'i `/gdn-banner-studio/` (depo adı değişirse güncelle).

## Mimari

```
src/
  types.ts                 Kampanya verisi, boyut ayarları (SizeSettings), yerleşim tipleri
  banner/
    sizes.ts               Tüm boyutların yerleşimi (piksel). GDN elle; SM/PMAX oranlarına göre şablonla
                           (verticalSize / horizontalSize). Yerleşim değişiklikleri BURADA.
    logos.ts               Seçilebilir logolar (tam / ikon / yazı parçaları), SVG'ler src/assets/logos/
    sticker.ts             Yüklenen ek rozetin (sticker) otomatik yerleşimi
    promos.ts              Kampanya rozetleri (en fazla 3, sabit sırada; tek ürünlü banner), görseller src/assets/badges/
    partners.ts            Partner logoları (Intel rozetleri, Windows 11), sabit sıra, Windows rengi
    pricing.ts             Fiyatı sayıya çevirme, indirim oranı ve etiket metni
    text.ts                Başlık/alt metin: satırlara bölme, yazı boyutu, ölçüm, banner fontu
    layout.ts              Ürün alanı hesabı: laptop, fiyat etiketi ve özellik konumları
    timeline.ts            Giriş animasyonlarının gecikmeleri ve @keyframes'leri
    renderBanner.ts        Kampanya + boyut → bağımsız GDN HTML (ad.size meta, clickTag)
    placeholder.ts         Görsel yokken çizilen yer tutucu laptop SVG
  export/
    images.ts              Canvas ile küçültme, UPNG ile palet PNG, arka plan JPEG
    buildZip.ts            GDN boyutu başına HTML5 ZIP; 150 KB'ı aşarsa daha agresif kademeyle tekrar dener
    png.ts                 Banner'ın son karesini PNG'ye çevirir (gizli iframe + html-to-image; font gömülü)
    bundle.ts              Toplu çıktı: klasör yapısı ve dosya adları
  components/              ImageField, ProductCard, PreviewCard (ızgaradaki kart),
                           BannerFrame (iframe önizleme, yerinde güncelleme + ▶),
                           SizeInspector (sağdaki banner ayarları paneli)
  state/defaults.ts        Örnek kampanya
  state/projects.ts        Proje deposu (IndexedDB, görseller dahil), açılış, .json dosyaya kaydet/aç
  lib/download.ts          İndirme (claude.ai artifact içinde `downloads` yeteneği, aksi halde <a download>)
  App.tsx                  Editör (sol form, sağ önizleme ızgarası)
```

### Banner kompozisyonu
Referans: elle yapılmış Tulpar GDN seti. Logo → başlık (büyük harf) → alt metin →
laptoplar → çerçeveli buton.
- **Metinler** (`text.ts`): otomatikte başlık 1–3 satır dengeli bölünür, kutuda en büyük
  yazıyı veren seçilir (fazla satır ancak %10+ büyütüyorsa); alt metin önerilen boyutta
  sığan en az satıra (en fazla 3) bölünür. Panelden boyut başına satır sayısı ve yazı
  boyutu elle verilebilir; sığmazsa küçülür, `headline.x/w` dışına taşmaz. Elle yazı boyutunda satır Otomatik ise 3 satır sınırı yoktur: metin o boyutta (ve Enter satırlarına uyarak) gerektiği kadar satıra akar (`wrapWords`), en uzun kelime genişliği sınırlar.
- **Akışlı boyutlar** (`textFlow`, dikey ve kare): başlık yüksekliği metne göre değişir,
  alt metin `sub.gap` kadar altına gelir, ürün alanı metin bloğundan `textGap` kadar
  aşağıda başlar (alt kenarı sabit). Yatay boyutlarda metin kendi kutusunda dikey ortalanır; SM/PMAX 1200×628'de (`textCenter`) başlık + alt metin bloğu logo ile buton arasında birlikte ortalanır (alt metin yoksa başlık tek başına).
- **Dikey yayılma** (`spread`, SM/PMAX'in kare ve dikey boyutları): 2–3 üründe de `stackPlan`
  logo, metin, ürün bloğu ve butonu yüksekliğe eşit boşluklarla dağıtır; logo/buton yoksa
  o uçta yarım boşluk kalır (blok ortalanır).
- **SM 1200×628**: PMAX 1200×628 ile aynı şablon (`horizontalSize`), logo ve buton yok: başlık + alt metin solda
  dikeyde ortalı (`textCenter`), ürünler sağda, partner logoları sağ altta (`corner`).
- **row** dizilim (kare ve yatay boyutlar): laptoplar yan yana, ortadaki önde ve büyük,
  yanlar arkada ve üst üste biner. 1. ve 3. laptopun fiyat etiketi ortadakinden küçüktür.
- **col** dizilim (kule: 160×600, 300×1050): laptoplar alt alta ve yatayda ortalı.
- **Tek ürün** (`single`, sizes.ts): `side` → laptop solda, sağ sütunda büyük fiyat etiketi
  (sütuna sığacak ölçekte) ve altında kampanya rozeti (kare ve yatay boyutlar); `stack` →
  fiyat laptopun üstünde, rozet ürünün altında (dikey boyutlar). `promoBeside` → rozet
  laptopun hemen yanında, fiyat en sağda (şu an hiçbir boyut kullanmıyor; 728×90 kaldırıldı). `stack`'te `stackPlan`
  logo, metin, ürün, rozet ve butonu tüm yüksekliğe eşit boşluklarla yayar (sığmazsa laptop küçülür). `promoH: 0` → rozet yok.
  `single.defaults` tek üründe varsayılan ayarların üstüne yazılır.
  `single.noPromoStack` (SM 1080×1080, SM/PMAX 1200×628): kampanya rozeti açık değilse `side` yerine fiyat
  laptopun üstünde ortalı — karede `stack` (banner'a yayılır), yatayda `over` (ürün alanında, partner
  logolarına binmez); `effectiveSize` uygular. `side`'da büyütülen laptop soldaki başlık sütununu geçmez.
- Her iki dizilimde fiyat etiketi laptopun üstünde ortalı, `tagDrop` kadar laptopa biner.
- **Etiket türü** (`tagMode`, kampanya): `full` model + fiyat, `model` sadece model adı, `none` etiket yok
  (`tagsVisible`, `campaignTagHeight`, layout.ts). Sadece modelde etiket her zaman laptopun üstündedir —
  tek üründe `side` yerleşimde bile; sağ sütunda yalnız rozetler kalır ve dikeyde ortalanır. Etiketsizde de
  rozetler sağ sütunda ortalanır. Editörde fiyat alanları sadece `full`da görünür.
- Fiyat etiketi: üstte mor model rozeti (`MODEL_SCALE` ile büyütülmüş); altında yeşil kutuda
  üstü çizili eski fiyat ve yeni fiyat (alt alta), hemen yanında aynı yükseklikte pembe indirim
  kutusu (büyük "%17", altında küçük "İNDİRİM"). İndirim elle girilmezse eski/yeni fiyattan
  hesaplanır (`pricing.ts`). Herhangi bir üründe eski fiyat varsa tüm etiketler aynı yükseklikte
  hesaplanır. Renkler editörden.
- Boyut başına ayarlar (`SizeSettings`): banner'a tıklayınca sağda açılan panelden
  (kaydırıcı + klavyeyle sayı):
  - aralık (sadece boşluk, boyutları değiştirmez),
  - laptop boyutları %: 3 üründe 1+3 ortak (`sideSize`) ve ortadaki (`mainSize`);
    2 üründe 1. `sideSize`, 2. `mainSize`; tek üründe `mainSize`. Önce varsayılan boyutlar
    alana sığdırılır (yayılan planlar da %100'e göre), yüzdeler bunun üstüne her laptopu yerinde,
    merkezinden büyütür (`scaleSlot`, layout.ts; biri büyüyünce diğerleri küçülmez ya da kaymaz); büyüyen
    laptop ya da üstündeki etiket başlık/alt metne binecekse o kadar aşağı kayar,
  - ürünlerin yatay / dikey konumu (`productX`, `productY`; etiket ve özelliklerle birlikte, en son uygulanır),
  - 1. ve 3. laptopun dikey konumu (`sideY`),
  - başlık ve alt metin: satır (Otomatik/1/2/3) ve yazı boyutu (12–96 px, 2 px adımlı çentikli kaydırıcı ya da klavye; "Otomatiğe dön"),
  - etiket dikey konumu, fiyat etiketi ve özellikler aç/kapa,
  - arka plan boyutu ve konumu (`bgScale`, `bgX`, `bgY`). Önizlemede `<img>` olarak
    konumlanır; export'ta bu konumla banner ölçüsünde tek JPEG'e işlenir (`bakedBackground`). ←/→ boyutlar arası geçiş, Esc kapatır. Varsayılanlar `sizes.ts`'te `defaults`.
- Düzenleme sırasında önizlemeler yeniden yüklenmez; içerik postMessage ile yerinde
  güncellenir ve son kare gösterilir. Animasyon ▶ ya da "Animasyonu tekrar oynat" ile oynar.
- Animasyon: öğeler sırayla girer, son karede kalır, buton 3 kez nabız atar (~6,6 sn).
  Tamamen CSS; banner içinde JS sadece `clickTag` tanımı.

### Projeler ve kayıt
- Her kampanya bir proje; tarayıcının IndexedDB'sine (görseller dahil) otomatik kaydedilir.
  Açık projenin kimliği localStorage'da (`gdn-banner-studio:current`). Projeler penceresinden
  aç / kopyala / sil / yeni; "dosyaya kaydet" tek .json üretir (`{ app, version, campaign }`).
- Kayıt tarayıcıya ve adrese özeldir (localhost ile GitHub Pages ayrı); kalıcı yedek için .json.
- Eski kayıtlar (`gdn-banner-studio:v2`, localStorage) ilk açılışta projeye taşınır;
  eksik alanlar `normalizeCampaign` ile tamamlanır — yeni alan eklerken oraya da ekle.

### Önizleme = çıktı
Önizleme ve export aynı `renderBanner()` fonksiyonunu kullanır. Tek fark görsel
kaynaklarıdır (`resolve` fonksiyonu): önizlemede data URL, export'ta ZIP içindeki
dosya adı. Banner'da yapılan her değişiklik bu yüzden ikisine birden yansır.

## GDN kuralları (export bunlara göre kontrol eder)
- ZIP ≤ 150 KB, ≤ 40 dosya (`GDN_LIMITS`, buildZip.ts)
- `<meta name="ad.size" content="width=W,height=H">`
- `var clickTag = "..."` ve `window.open(window.clickTag)` ile tıklama
- Animasyon ≤ 30 sn
- Dış kaynak yok, tek istisna Google Fonts: banner fontu Saira Semi Condensed — başlık, buton ve
  fiyat etiketi Bold (700), alt metin Medium (500) — `<link>` ile Google Fonts'tan gelir (ZIP'e font
  dosyası konamaz). Metin ölçümü de ilgili ağırlıkla yapılır. Tüm görseller ZIP içinde

Kurallar değişebilir; Google Ads yardım sayfasından güncelliğini doğrula.

## Konvansiyonlar
- Yeni boyut eklemek: `sizes.ts`'e bir `BannerSize` ekle (GDN'de elle, SM/PMAX'te `png({...})`).
  `set` alanı hangi sekmede görüneceğini ve çıktı türünü belirler. Başka dosyaya dokunmak gerekmez.
- PNG çıktısı için `html-to-image` yalnızca editörde kullanılır; banner HTML'ine girmez.
- Logo serbest yükleme değil, listeden seçilir. Yeni logo: `src/assets/logos/` altına
  `<ad>.svg`, `<ad>-icon.svg`, `<ad>-word.svg` (ikon/yazı parçalarının viewBox'ı sadece o
  parçayı kapsar, tekrar eden şekiller temizlenmiş) koy ve `logos.ts`'e ekle.
  Boyutun `logoMode`'u: `full` (yatay, varsayılan), `icon` (sadece 320×50), `stacked` (dikey, ikon üstte yazı altta:
  160×600, 300×600, 300×1050, PMAX 1080×1920; oranlar sabit — ikon yazı genişliğinin %45'i, aradaki boşluk
  yazı yüksekliğinin %34'ü (`STACKED_ICON_W`, `STACKED_GAP`, renderBanner.ts) — grup kutuya sığdırılıp ortalanır). `stacked` boyutlarda panelden logo düzeni seçilir
  (`logoLayout`: Otomatik / Dikey / Yatay); otomatikte laptoplar yüksekliğe sığmayıp küçülecekse yatay
  logoya geçilir (`effectiveSize`, layout.ts — banner'ı çizen/ölçen her yer boyutu buradan alır).
- Ek rozet (`sticker`, kampanya): dışarıdan yüklenen tek görsel (ör. "Öğrenci koduyla %15"), tanımlı liste değil.
  `stickerBox` (renderBanner.ts) engelleri toplar (fiyat etiketleri `tagRect`, kampanya rozetleri, metnin gerçek
  kutusu, logo, buton, partner logoları); `stickerRect` (sticker.ts) önce öndeki laptopun sağ üst köşesini, sonra
  diğer adayları (sağ kenar, ekran, sol üst, alt köşeler; diğer laptoplar) dener, sığmazsa küçültür. Laptoplara
  biner. Boyut başına `showSticker`, `stickerSize` (%30–400, merkezden; banner kısa kenarının %90’ını geçmez), `stickerX/Y` (otomatik konuma göre kayma);
  320×50'de varsayılan kapalı. ZIP'te `sticker.png`. Ek rozet ya da büyütülen / kaydırılan ürün
  kampanya rozetlerinin üstüne gelirse rozet grubu yer açar (`promoAvoiding`, sticker.ts; ürünle 4 px'e kadar değme
  sayılmaz, varsayılan yerleşimler değişmez): önce aynı sütunda aşağı/yukarı, sonra yana, en az kaydırmayla ve uzağa
  sıçramadan; yakınında yer yoksa küçülür (%36'ya kadar); yer değiştiren grup bulunduğu satırdaki boş aralıkta yatayda ortalanır.
  Ürünler görselin görünen alanıyla engel sayılır (`visibleRect`, layout.ts; görsel kutuya contain + alta yaslı, oran
  `Product.imageAspect`, App yükleyince hesaplar): kasa gibi dar görsellerde kutunun boş yanları rozeti itmez. Tek üründe
  `side` yerleşimin sağ sütunu ürünün görünen sağ kenarından başlar, fiyat ve rozetler o aralıkta ortalanır. Ek rozetin otomatik yeri ürün konumu (`productX/Y`) sıfırken
  hesaplanır, ürünü kaydırmak rozeti taşımaz (`badgeLayout`, renderBanner.ts — banner ve ZIP aynı kutuları kullanır).
  Tek ürünlü dikey yerleşimde (`stack`) ek rozet `stackPlan`'a girer: ürün bloğunun sağ alt köşesine biner
  (`STICKER_OVER`), kalanı kadar rozetleri/partner/butonu aşağı iter, boşluklar eşit kalır; yer darsa önce
  rozetin otomatik boyutu (en fazla yarısına) küçülür, kullanıcı boyutu bunun üstüne uygulanır.
- Kampanya rozetleri boyut başına `showPromos` ile gizlenir: `sizeCampaign` (layout.ts) o boyut için rozetsiz
  kampanya verir; banner'ı çizen/ölçen her yer kampanyayı buradan alır (`effectiveSize`'dan önce).
- Partner logoları (`partnerIds`) de açılıp kapatılır; sıra `PARTNERS`'taki gibidir (önce Intel,
  sonra Windows). Intel rozeti her yerde buton yüksekliğinde (SM'de PMAX'in buton yüksekliği).
  Yerleri boyutun `partners` alanında: `header` (marka logosu sola kayar, logolar
  sağda; şu an kullanılmıyor), `above-cta` (160×600, 300×600, 300×1050, PMAX 1080×1920; tek üründe rozetlerin altında, butonun üstünde), `beside-cta` (970×250), `cta-row` (300×250, 336×280, PMAX 960×1200, 1080×1080, 1200×628: buton sol alta,
  logolar sağ alta), `corner` (SM, sağ alt;
  dikey yayılmada altta yer ayrılır). Yer tanımlı değilse (320×50) gösterilmez.
  Windows tek başına açıkken `soloScale` ile biraz büyür; boyutun `partners.soloK` çarpanı bunu ayarlar
  (GDN'de 970×250 hariç 0,85 → biraz küçük).
  Windows logosu `recolor`: koyu zeminde CSS filtresiyle beyaz (`windowsColor` auto/white/blue).
  Yeni logo: `src/assets/partners/` altına koy, `partners.ts`'e sıraya ve `scale` ile ekle.
- Kampanya rozetleri (`promoIds`) açılıp kapatılır; açık olanlar her zaman `PROMOS` sırasıyla
  (4 Yıl Garanti → Ömür Boyu Bakım → Tam Sistem Garantisi) yan yana tek grup olarak yerleşir;
  grup sığmazsa küçülür. Her rozetin `scale` değeri optik dengeyi ayarlar (aynı yükseklikte iri
  görünen rozet küçültülür, dikeyde ortalanır). Yeni rozet: görseli `src/assets/badges/` altına koy (şeffaf, kırpılmış)
  ve `promos.ts`'e istenen sıraya `aspect` ile ekle. Görseller gömülmez, ayrı dosya olarak sunulur.
- Yerleşim değerleri piksel; koordinatlar banner'ın sol üst köşesinden.
- Kullanıcıya görünen tüm metinler Türkçe.
- Banner HTML'ine harici kütüphane ekleme (dosya boyutu ve GDN uyumluluğu).

## Yol haritası (sıradaki iterasyonlar için fikirler)
- Gerçek tasarım şablonu: kurumsal background, logo ve font ile yerleşimleri birebir uydurma
- Boyut başına farklı arka plan görseli
- Animasyon ön ayarları (kayma, zoom, fade) ve süre ayarı
- İsteğe bağlı: Electron/Tauri ile masaüstü paketleme
