import type { BannerSize, SizeSettings } from '../types'

/**
 * GDN set boyutları ve her boyutun yerleşimi.
 *
 * Tüm değerler piksel cinsindendir. Yeni boyut eklemek ya da bir boyutun
 * yerleşimini değiştirmek için sadece bu dosyayı düzenlemek yeterli.
 *
 * Kompozisyon: üstte (ya da solda) logo, başlık ve alt metin; ürün alanında
 * laptoplar ve üzerlerine binen fiyat etiketleri; altta çerçeveli buton.
 *
 * Boşluk kuralı:
 *  - Üst ve alt kenar payı eşit; logo ve buton kenara yapışmaz.
 *  - Logo → başlık → alt metin tek blok gibi sıkı aralıklarla dizilir.
 *  - Kalan alan metin bloğu, ürünler ve buton arasında eşit paylaşılır.
 *    Ürün grubu kendi alanında dikey ortalandığı için alan, metin bloğunun
 *    altından butonun üstüne kadar uzanır.
 */
const ROW_TAGS: SizeSettings = { gap: 0, tagOffset: 0, showTags: true, showFeatures: false }

export const SIZES: BannerSize[] = [
  {
    id: '300x250',
    width: 300,
    height: 250,
    label: 'Medium Rectangle',
    // kenar payı 10
    logo: { x: 125, y: 10, w: 50, h: 24 },
    logoMode: 'icon',
    headline: { x: 8, y: 40, w: 284, h: 21, font: 20, align: 'center', oneLine: true },
    sub: { x: 8, y: 63, w: 284, h: 14, font: 11, align: 'center' },
    products: {
      area: { x: 6, y: 81, w: 288, h: 125 },
      arrange: 'row',
      laptopW: 118,
      sideScale: 0.82,
      gap: -14,
      tagDrop: 4,
      fonts: { badge: 6, price: 13, feature: 8 },
    },
    cta: { x: 98, y: 210, w: 104, h: 30, font: 11 },
    defaults: ROW_TAGS,
  },
  {
    id: '336x280',
    width: 336,
    height: 280,
    label: 'Large Rectangle',
    // kenar payı 11
    logo: { x: 139, y: 11, w: 58, h: 27 },
    logoMode: 'icon',
    headline: { x: 8, y: 44, w: 320, h: 23, font: 22, align: 'center', oneLine: true },
    sub: { x: 8, y: 70, w: 320, h: 15, font: 12, align: 'center' },
    products: {
      area: { x: 6, y: 89, w: 324, h: 144 },
      arrange: 'row',
      laptopW: 132,
      sideScale: 0.82,
      gap: -16,
      tagDrop: 4,
      fonts: { badge: 6.5, price: 14.5, feature: 8.5 },
    },
    cta: { x: 112, y: 237, w: 112, h: 32, font: 11.5 },
    defaults: ROW_TAGS,
  },
  {
    id: '160x600',
    width: 160,
    height: 600,
    label: 'Wide Skyscraper',
    // kenar payı 16
    logo: { x: 25, y: 16, w: 110, h: 56 },
    logoMode: 'stacked',
    headline: { x: 6, y: 84, w: 148, h: 46, font: 21, align: 'center' },
    sub: { x: 8, y: 136, w: 144, h: 32, font: 12, align: 'center' },
    products: {
      area: { x: 0, y: 176, w: 160, h: 360 },
      arrange: 'col',
      laptopW: 128,
      sideScale: 1,
      gap: 16,
      tagDrop: 6,
      fonts: { badge: 5.5, price: 12.5, feature: 8.5 },
    },
    cta: { x: 16, y: 544, w: 128, h: 40, font: 11 },
    defaults: ROW_TAGS,
  },
  {
    id: '300x600',
    width: 300,
    height: 600,
    label: 'Half Page',
    // kenar payı 20
    logo: { x: 87, y: 20, w: 126, h: 78 },
    logoMode: 'stacked',
    headline: { x: 8, y: 114, w: 284, h: 72, font: 34, align: 'center' },
    sub: { x: 8, y: 194, w: 284, h: 19, font: 14, align: 'center' },
    products: {
      area: { x: 4, y: 217, w: 292, h: 309 },
      arrange: 'row',
      laptopW: 150,
      sideScale: 0.75,
      gap: -41,
      tagDrop: 4,
      fonts: { badge: 7, price: 15.5, feature: 10 },
    },
    cta: { x: 74, y: 532, w: 152, h: 48, font: 14 },
    defaults: { ...ROW_TAGS, showFeatures: true },
  },
  {
    id: '300x1050',
    width: 300,
    height: 1050,
    label: 'Portrait',
    // kenar payı 26
    logo: { x: 85, y: 26, w: 130, h: 90 },
    logoMode: 'stacked',
    headline: { x: 8, y: 134, w: 284, h: 78, font: 37, align: 'center' },
    sub: { x: 8, y: 222, w: 284, h: 20, font: 14, align: 'center' },
    products: {
      area: { x: 10, y: 262, w: 280, h: 678 },
      arrange: 'col',
      laptopW: 225,
      sideScale: 1,
      gap: 10,
      tagDrop: 12,
      fonts: { badge: 8, price: 20, feature: 12 },
    },
    cta: { x: 52, y: 958, w: 196, h: 66, font: 18 },
    defaults: { ...ROW_TAGS, showFeatures: true },
  },
  {
    id: '320x50',
    width: 320,
    height: 50,
    label: 'Mobile Banner',
    logo: { x: 5, y: 7, w: 30, h: 36 },
    logoMode: 'icon',
    headline: { x: 41, y: 5, w: 90, h: 40, font: 13, align: 'left' },
    sub: null,
    products: {
      area: { x: 134, y: 2, w: 142, h: 46 },
      arrange: 'row',
      laptopW: 62,
      sideScale: 0.8,
      gap: -8,
      tagDrop: 2,
      fonts: { badge: 4, price: 7, feature: 6 },
    },
    cta: { x: 279, y: 10, w: 37, h: 30, font: 6.5 },
    defaults: { ...ROW_TAGS, showTags: false },
  },
  {
    id: '728x90',
    width: 728,
    height: 90,
    label: 'Leaderboard',
    // dikeyde her öğe ortalı; yatayda öğeler arası 16
    logo: { x: 14, y: 22, w: 156, h: 46 },
    logoMode: 'full',
    headline: { x: 186, y: 12, w: 158, h: 66, font: 24, align: 'left' },
    sub: null,
    products: {
      area: { x: 352, y: 3, w: 244, h: 84 },
      arrange: 'row',
      laptopW: 96,
      sideScale: 0.82,
      gap: -12,
      tagDrop: 4,
      fonts: { badge: 5, price: 10.5, feature: 7 },
    },
    cta: { x: 606, y: 27, w: 108, h: 36, font: 11.5 },
    defaults: ROW_TAGS,
  },
  {
    id: '970x250',
    width: 970,
    height: 250,
    label: 'Billboard',
    // sol sütun (logo, başlık, buton) dikeyde ortalı, kenar payı 18
    logo: { x: 26, y: 18, w: 230, h: 56 },
    logoMode: 'full',
    headline: { x: 26, y: 88, w: 380, h: 88, font: 42, align: 'left' },
    sub: null,
    products: {
      area: { x: 420, y: 12, w: 536, h: 226 },
      arrange: 'row',
      laptopW: 230,
      sideScale: 0.74,
      gap: -10,
      tagDrop: 4,
      fonts: { badge: 10, price: 22, feature: 11 },
    },
    cta: { x: 26, y: 190, w: 140, h: 42, font: 13 },
    defaults: ROW_TAGS,
  },
]

export const getSize = (id: string) => SIZES.find((s) => s.id === id)!
