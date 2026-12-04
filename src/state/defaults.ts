import type { Campaign, Product } from '../types'

let counter = 0
export const uid = () => `p${Date.now().toString(36)}${(counter++).toString(36)}`

export const emptyProduct = (): Product => ({
  id: uid(),
  image: null,
  name: '',
  price: '',
  oldPrice: '',
  discount: '',
  features: [],
})

/** Açılışta gösterilen örnek kampanya (gerçek veri değil) */
export const exampleCampaign = (): Campaign => ({
  campaignName: 'Örnek Laptop Kampanyası',
  clickUrl: 'https://www.example.com/laptop',
  headline: 'Heyecan veren\nperformans',
  subline: 'Oyun laptoplarını keşfet.',
  ctaText: 'Hemen keşfet',
  background: null,
  backgroundAspect: null,
  sticker: null,
  stickerAspect: null,
  logoId: 'tulpar',
  promoIds: ['garanti-4-yil', 'omur-boyu-bakim', 'tam-sistem-garantisi'],
  partnerIds: ['intel-core-7', 'windows-11'],
  windowsColor: 'auto',
  tagMode: 'full',
  colors: {
    bg: '#000000',
    bg2: '#0f4d12',
    text: '#ffffff',
    priceBg: '#39ff14',
    priceText: '#000000',
    badgeBg: '#8a2be2',
    badgeText: '#ffffff',
    discountBg: '#ff2d8a',
    discountText: '#ffffff',
    ctaBg: '#000000',
    ctaText: '#ffffff',
  },
  products: [
    {
      id: uid(),
      image: null,
      name: 'Zenith G6 V3.5',
      price: '54.999 TL',
      oldPrice: '64.999 TL',
      discount: '',
      features: ['RTX 5060', '165 Hz ekran', '16 GB RAM'],
    },
    {
      id: uid(),
      image: null,
      name: 'Zenith G6 V3.9',
      price: '69.999 TL',
      oldPrice: '84.999 TL',
      discount: '',
      features: ['RTX 5070', '240 Hz ekran', '32 GB RAM'],
    },
    {
      id: uid(),
      image: null,
      name: 'Zenith S8 V1.2',
      price: '149.999 TL',
      oldPrice: '',
      discount: '',
      features: ['RTX 5090', 'Mini LED ekran', '64 GB RAM'],
    },
  ],
  sizeSettings: {},
})
