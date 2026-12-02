// ---- Kampanya verisi (editörde doldurulan) ----

export interface Product {
  id: string
  /** data URL (yüklenen görsel) — boşsa yer tutucu laptop çizilir */
  image: string | null
  /** Fiyatın üstündeki rozette görünen model adı (ör. "ZENITH G6 V3.5") */
  name: string
  price: string
  /** üstü çizili gösterilen eski fiyat; boş → gösterilmez */
  oldPrice: string
  /** indirim oranı (%); boş → eski ve yeni fiyattan hesaplanır */
  discount: string
  /** 0–3 özellik; banner'da gösterilip gösterilmeyeceği boyut başına ayarlanır */
  features: string[]
}

export interface Colors {
  /** zemin (arka plan görseli yokken) */
  bg: string
  /** zemindeki ışık / parlama */
  bg2: string
  /** başlık ve alt metin */
  text: string
  priceBg: string
  priceText: string
  badgeBg: string
  badgeText: string
  /** indirim etiketi ("%17 İNDİRİM") */
  discountBg: string
  discountText: string
  ctaBg: string
  /** buton yazısı ve çerçevesi */
  ctaText: string
}

/** Boyut başına kullanıcı ayarları (banner ayarları panelinden değiştirilir) */
export interface SizeSettings {
  /** laptoplar arası boşluğa eklenen değer (px); negatif → daha çok üst üste biner. Boyutları değiştirmez. */
  gap: number
  /** fiyat etiketinin dikey kayması (px); pozitif → laptopun üzerine iner */
  tagOffset: number
  showTags: boolean
  showFeatures: boolean
  /** ortadaki laptopun boyutu (%). 2 ürünlüde 2. laptop, tek üründe laptopun kendisi */
  mainSize: number
  /** 1. ve 3. laptopun boyutu (%). 2 ürünlüde 1. laptop */
  sideSize: number
  /** 1. ve 3. laptopun dikey kayması (px); pozitif → aşağı (sadece 3 ürünlü yan yana dizilim) */
  sideY: number
  /** arka plan görselinin boyutu (%); 100 → banner'ı tam kaplar */
  bgScale: number
  /** arka plan görselinin yatay / dikey kayması (px) */
  bgX: number
  bgY: number
  /** başlık satır sayısı (1–3); 0 = otomatik */
  headLines: number
  /** başlık yazı boyutu (px); 0 = otomatik */
  headFont: number
  /** alt metin satır sayısı (1–3); 0 = otomatik */
  subLines: number
  /** alt metin yazı boyutu (px); 0 = otomatik */
  subFont: number
}

export interface Campaign {
  campaignName: string
  clickUrl: string
  /** Satır sonu için Enter (\n) */
  headline: string
  subline: string
  ctaText: string
  /** Arka plan görseli (data URL). Boşsa renklerden degrade kullanılır. */
  background: string | null
  /** arka plan görselinin en/boy oranı (genişlik / yükseklik); konumlandırma için */
  backgroundAspect: number | null
  /** banner/logos.ts içindeki logo id'si; boş → logo yok */
  logoId: string
  /** banner/promos.ts içindeki kampanya rozeti; boş → rozet yok. Sadece tek ürünlü banner'larda görünür. */
  promoId: string
  colors: Colors
  products: Product[]
  /** boyut id → ayar; olmayan alanlar boyutun varsayılanından gelir */
  sizeSettings: Record<string, Partial<SizeSettings>>
}

export const MAX_PRODUCTS = 3
export const MAX_FEATURES = 3

// ---- Yerleşim (layout) tanımları ----

/** Banner içinde piksel cinsinden kutu */
export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface TextBox extends Rect {
  /** başlıkta otomatik moddaki en büyük yazı boyutu, alt metinde önerilen boyut */
  font: number
  align: 'left' | 'center'
}

export interface ProductsLayout {
  /** laptopların (etiketler ve özellikler dahil) yerleşeceği alan */
  area: Rect
  /** 'row' yan yana (ortadaki önde ve büyük), 'col' alt alta */
  arrange: 'row' | 'col'
  /** öndeki laptop görselinin genişliği */
  laptopW: number
  /** row: yandaki laptopların ölçeği */
  sideScale: number
  /** varsayılan boşluk; negatif → üst üste biner */
  gap: number
  /** etiketin laptop üst kenarından ne kadar aşağı (laptopun üzerine) ineceği */
  tagDrop: number
  fonts: { badge: number; price: number; feature: number }
}

/** Tek ürünlü banner yerleşimi: ürün alanını laptop, büyük fiyat etiketi ve rozet paylaşır */
export interface SingleLayout {
  /**
   * 'side' → laptop solda, fiyat ve rozet sağdaki sütunda (kare ve yatay boyutlar);
   * 'stack' → fiyat laptopun üstünde, rozet altında (dikey boyutlar)
   */
  mode: 'side' | 'stack'
  /** side: laptopun ürün alanı genişliğindeki payı (0–1) */
  imgFrac?: number
  /** stack: laptop genişliği (varsayılan products.laptopW) */
  laptopW?: number
  /** fiyat etiketinin büyütme oranı */
  tagScale: number
  /** rozetin en fazla yüksekliği (px); 0 → bu boyutta rozet yok */
  promoH: number
  /** side: true → rozet laptopun hemen yanında, fiyat onun sağında; false → rozet fiyatın altında */
  promoBeside?: boolean
  /** tek üründe boyutun varsayılan ayarlarının üstüne yazılanlar */
  defaults?: Partial<SizeSettings>
}

/** Boyut setleri: GDN (HTML5 + PNG), SM (sosyal medya, PNG), PMAX (Performance Max, PNG) */
export type SizeSet = 'GDN' | 'SM' | 'PMAX'

export interface BannerSize {
  /** benzersiz kimlik; GDN'de "300x250", diğerlerinde "sm-1080x1080" gibi */
  id: string
  set: SizeSet
  width: number
  height: number
  label: string
  /** null → bu boyutta logo yok */
  logo: Rect | null
  /** 'full' yatay tam logo, 'icon' sadece ikon, 'stacked' ikon üstte yazı altta */
  logoMode: 'full' | 'icon' | 'stacked'
  /**
   * Başlık alanı. x/w metnin taşamayacağı yatay alan (kenar boşlukları dahil).
   * Akışlı boyutlarda y başlangıç, h otomatik moddaki en fazla yükseklik;
   * diğerlerinde metnin dikey ortalandığı sabit kutu.
   */
  headline: TextBox
  /** null → bu boyutta alt metin yok. Akışlı boyutlarda y kullanılmaz, başlıktan `gap` kadar aşağı gelir. */
  sub: (TextBox & { gap: number }) | null
  /** true → logo, başlık, alt metin alt alta akar ve ürün alanı metin bloğunun altından başlar */
  textFlow: boolean
  /** akışlı boyutlarda metin bloğu ile ürün alanı arasındaki boşluk (varsayılan 4) */
  textGap?: number
  /** true → 2–3 üründe de logo, metin, ürünler ve buton yüksekliğe eşit boşluklarla yayılır (layout.stackPlan) */
  spread?: boolean
  /** true → başlık + alt metin bloğu gerçek yüksekliğiyle banner'ın dikey ortasına yerleşir (logo/buton olmayan yatay boyutlar) */
  textCenter?: boolean
  products: ProductsLayout
  /** null → bu boyutta buton yok */
  cta: (Rect & { font: number }) | null
  /** tek ürün seçildiğinde kullanılan yerleşim; yoksa normal dizilim */
  single?: SingleLayout
  defaults: SizeSettings
}
