// Cartium's own sample store, as the app shows it in the catalog screenshots
// (src/assets/shots/store): the same nine products, names, prices and categories. The hero's live
// storefront and the studio demo both draw from here, so they always match.
import type { ImageMetadata } from 'astro';
import tee from '../assets/products/store/tee.png';
import pants from '../assets/products/store/pants.png';
import shorts from '../assets/products/store/shorts.png';
import ring from '../assets/products/store/ring.png';
import watch from '../assets/products/store/watch.png';
import brick from '../assets/products/store/brick.png';
import longsleeve from '../assets/products/store/longsleeve.png';
import hoodie from '../assets/products/store/hoodie.png';
import cap from '../assets/products/store/cap.png';

export type StoreProduct = {
  id: string;
  name: string;
  cat: string;
  price: number;
  old?: number;
  photo: ImageMetadata;
  sizes: string[];
  soldOut: string[];
};

export const STORE_PRODUCTS: StoreProduct[] = [
  { id: 'tee', name: 'Футболка', cat: 'tees', price: 1600, photo: tee, sizes: ['S', 'M', 'L', 'XL'], soldOut: ['XL'] },
  { id: 'pants', name: 'Штани', cat: 'clothes', price: 3400, photo: pants, sizes: ['28', '30', '32', '34'], soldOut: ['28'] },
  { id: 'shorts', name: 'Шорти', cat: 'clothes', price: 2200, photo: shorts, sizes: ['S', 'M', 'L'], soldOut: [] },
  { id: 'ring', name: 'Кільце', cat: 'acc', price: 6500, photo: ring, sizes: ['16', '17', '18', '19'], soldOut: ['16'] },
  { id: 'watch', name: 'Годинник', cat: 'acc', price: 5500, photo: watch, sizes: ['One size'], soldOut: [] },
  { id: 'brick', name: 'Цегла', cat: 'acc', price: 1200, photo: brick, sizes: ['One size'], soldOut: [] },
  { id: 'longsleeve', name: 'Лонгслів', cat: 'longsleeves', price: 2600, photo: longsleeve, sizes: ['S', 'M', 'L', 'XL'], soldOut: [] },
  { id: 'hoodie', name: 'Худі', cat: 'hoodies', price: 3800, photo: hoodie, sizes: ['S', 'M', 'L', 'XL'], soldOut: ['S'] },
  { id: 'cap', name: 'Кепка', cat: 'acc', price: 1200, photo: cap, sizes: ['One size'], soldOut: [] },
];

export const STORE_CATS = [
  { id: 'all', label: 'Усі' },
  { id: 'tees', label: 'Футболки' },
  { id: 'longsleeves', label: 'Лонгсліви' },
  { id: 'hoodies', label: 'Худі' },
  { id: 'acc', label: 'Аксесуари' },
];

export const STORE_PROMO = 'Створіть свій магазин прямо у Телеграм';

// The app's four-point mark beside the shop name.
export const STORE_MARK =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0c.5 6.4 5.6 11.5 12 12-6.4.5-11.5 5.6-12 12-.5-6.4-5.6-11.5-12-12C6.4 11.5 11.5 6.4 12 0Z" /></svg>';

export const uah = (n: number) => `${n.toLocaleString('uk-UA').replace(/[  ]/g, ' ')} грн`;
