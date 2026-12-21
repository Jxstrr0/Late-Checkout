// Styles: how the hotel and Maggie look. Purely cosmetic: nothing here
// changes a shift. Pure data and functions over the save, so they run in
// tests (the drawing lives in js/style-draw.js).
//
// A style group is one choice (Maggie's top, a hotel's wallpaper). Its first
// option is the free default. Maggie's look is one look everywhere; each
// hotel keeps its own walls, doors, lobby and outside. A style bought once
// can be used in every hotel.
//
// In the save:
//   style: {
//     owned: ['top:holiday', 'paper:stripes', ...],   // bought, any hotel
//     maggie: { top: 'holiday', hat: 'santa', ... },  // only groups changed
//     milo: { hairdo: 'swoop', ... },                 // Milo's own look (js/hero.js)
//     hotels: { starlite: { paper: 'stripes', ... } } // only groups changed
//   }
// Each innkeeper keeps a look of their own (the "maggie" scope groups), so
// switching between them never mixes outfits; bought styles are shared.

// The shop sheet's style tabs, in order.
export const STYLE_TABS = [
  { id: 'maggie', name: 'Maggie' },
  { id: 'rooms', name: 'Rooms' },
  { id: 'walls', name: 'Walls' },
  { id: 'lobby', name: 'Lobby' },
  { id: 'outside', name: 'Outside' },
];

// unlock: { hotel } = that hotel is open; { experts: n } = n gold keys earned
// in all (spent or not); { cleared } = that hotel's shift 10 cleared.
// pay: 'keys' = the price is in gold keys, not cash (the Gold Key looks, the
// keys' second use beside the owner's suite).
// Colours are the Crisp Gouache palette's muted storybook tones.
export const STYLES = {
  // ---------------------------------------------------------------- Maggie
  top: {
    name: 'Top', tab: 'maggie', scope: 'maggie',
    options: [
      { id: 'mustard', name: 'Mustard cardigan', price: 0, body: '#d6a441', seam: '#c1913a', tee: '#faf1e0', kind: 'cardigan' },
      { id: 'sage', name: 'Sage cardigan', price: 250, body: '#7fa287', seam: '#6a8c72', tee: '#faf1e0', kind: 'cardigan' },
      { id: 'plum', name: 'Plum cardigan', price: 250, body: '#8d6a9f', seam: '#775a88', tee: '#faf1e0', kind: 'cardigan' },
      { id: 'rose', name: 'Rose cardigan', price: 250, body: '#d9918a', seam: '#c27a74', tee: '#faf1e0', kind: 'cardigan' },
      { id: 'breton', name: 'Striped jumper', price: 400, body: '#f3ebdc', seam: '#4f6382', tee: '#f3ebdc', kind: 'stripes' },
      { id: 'apron', name: 'Gingham apron', price: 400, body: '#efe4d2', seam: '#cf8466', tee: '#efe4d2', kind: 'apron' },
      { id: 'holiday', name: 'Holiday jumper', price: 300, body: '#b8463f', seam: '#f6efe0', tee: '#b8463f', kind: 'holiday' },
      { id: 'flannel', name: 'Lodge flannel', price: 500, body: '#a8473d', seam: '#6e2f29', tee: '#faf1e0', kind: 'flannel', unlock: { hotel: 'stillwater' } },
      { id: 'blazer', name: 'Night manager blazer', price: 900, body: '#7a3443', seam: '#d6a441', tee: '#faf1e0', kind: 'blazer', unlock: { hotel: 'grand' } },
      { id: 'cape', name: 'Velvet cape', price: 900, body: '#5c4f6e', seam: '#d6a441', tee: '#efe6d4', kind: 'cape', unlock: { hotel: 'castle' } },
      { id: 'emerald', name: 'Emerald cardigan', price: 800, body: '#2f7d5b', seam: '#25664a', tee: '#faf1e0', kind: 'cardigan', unlock: { hotel: 'railway' } },
      { id: 'midnight', name: 'Midnight blazer', price: 8, pay: 'keys', body: '#2f3a5c', seam: '#e3b94f', tee: '#faf1e0', kind: 'blazer' },
      // A thank-you for Longlight Supporters: free, and only in the shop for them (setSupporter).
      { id: 'longlight', name: 'Longlight cardigan', price: 0, body: '#7b3fc4', seam: '#d97757', tee: '#faf1e0', kind: 'cardigan', unlock: { supporter: true } },
    ],
  },
  hairdo: {
    name: 'Hairstyle', tab: 'maggie', scope: 'maggie',
    options: [
      { id: 'bun', name: 'Top bun', price: 0 },
      { id: 'pony', name: 'Ponytail', price: 200 },
      { id: 'bob', name: 'Bob', price: 200 },
      { id: 'buns', name: 'Space buns', price: 300 },
      { id: 'braid', name: 'Side braid', price: 300, unlock: { hotel: 'marlow' } },
      { id: 'crop', name: 'Short crop', price: 200 },
      { id: 'curls', name: 'Curls', price: 200 },
      { id: 'swoop', name: 'Quiff', price: 250 },
    ],
  },
  hair: {
    name: 'Hair colour', tab: 'maggie', scope: 'maggie',
    options: [
      { id: 'auburn', name: 'Auburn', price: 0, colour: '#a8552f' },
      { id: 'chestnut', name: 'Chestnut', price: 150, colour: '#6e4330' },
      { id: 'black', name: 'Ink', price: 150, colour: '#3b302b' },
      { id: 'honey', name: 'Honey', price: 150, colour: '#d2a35a' },
      { id: 'silver', name: 'Silver', price: 200, colour: '#bdb6ad' },
      { id: 'rose', name: 'Rose', price: 250, colour: '#d48a98' },
      { id: 'lilac', name: 'Lilac', price: 250, colour: '#a28fc0' },
    ],
  },
  hat: {
    name: 'Hat', tab: 'maggie', scope: 'maggie',
    options: [
      { id: 'none', name: 'No hat', price: 0 },
      { id: 'flower', name: 'Flower clip', price: 150, colour: '#e9a0a8' },
      { id: 'bow', name: 'Velvet bow', price: 200, colour: '#d2566c' },
      { id: 'beret', name: 'Beret', price: 300, colour: '#8d6a9f' },
      { id: 'beanie', name: 'Bobble hat', price: 300, colour: '#7890ad' },
      { id: 'santa', name: 'Santa hat', price: 250, colour: '#c2453d' },
      { id: 'sunhat', name: 'Straw sun hat', price: 400, colour: '#e3c486', unlock: { hotel: 'marlow' } },
      { id: 'visor', name: 'Sun visor', price: 350, colour: '#df7a64', unlock: { hotel: 'boardwalk' } },
      { id: 'cowboy', name: 'Cowboy hat', price: 500, colour: '#a87a52', unlock: { hotel: 'canyon' } },
      { id: 'conductor', name: 'Conductor\u2019s cap', price: 500, colour: '#2f3d55', unlock: { hotel: 'roundhouse' } },
      { id: 'crown', name: 'Paper crown', price: 600, colour: '#e3b94f', unlock: { experts: 15 } },
      { id: 'topper', name: 'Top hat', price: 8, pay: 'keys', colour: '#2f3a5c' },
    ],
  },
  glasses: {
    name: 'Glasses', tab: 'maggie', scope: 'maggie',
    options: [
      { id: 'round', name: 'Round', price: 0 },
      { id: 'cat', name: 'Cat-eye', price: 200 },
      { id: 'square', name: 'Square', price: 200 },
      { id: 'sunnies', name: 'Sunnies', price: 250 },
      { id: 'none', name: 'Contacts', price: 100 },
    ],
  },
  // Face hair, on Milo's tab only (hero: the innkeepers it shows for).
  beard: {
    name: 'Face', tab: 'maggie', scope: 'maggie', hero: ['milo'],
    options: [
      { id: 'none', name: 'Clean-shaven', price: 0 },
      { id: 'stubble', name: 'Stubble', price: 100 },
      { id: 'beard', name: 'Short beard', price: 200 },
      { id: 'moustache', name: 'Moustache', price: 200 },
    ],
  },
  legs: {
    name: 'Trousers', tab: 'maggie', scope: 'maggie',
    options: [
      { id: 'jeans', name: 'Rolled jeans', price: 0, colour: '#5f7d9b', cuff: '#8fa9c2', kind: 'trousers' },
      { id: 'cords', name: 'Cords', price: 200, colour: '#8c6b52', cuff: '#a5846a', kind: 'trousers' },
      { id: 'sage', name: 'Sage trousers', price: 200, colour: '#6f8f78', cuff: '#89a891', kind: 'trousers' },
      { id: 'skirt', name: 'Plum skirt', price: 300, colour: '#7d5f8f', cuff: '#5c4a44', kind: 'skirt' },
      { id: 'tartan', name: 'Tartan skirt', price: 350, colour: '#a8473d', cuff: '#4e3d31', kind: 'tartan' },
    ],
  },
  shoes: {
    name: 'Shoes', tab: 'maggie', scope: 'maggie',
    options: [
      { id: 'white', name: 'White sneakers', price: 0, colour: '#faf6ee', sole: '#8c6b52' },
      { id: 'red', name: 'Red sneakers', price: 150, colour: '#c9564c', sole: '#f6efe0' },
      { id: 'mint', name: 'Mint sneakers', price: 150, colour: '#a9d0bf', sole: '#f6efe0' },
      { id: 'boots', name: 'Brown boots', price: 250, colour: '#6e4a36', sole: '#3f2f26', kind: 'boots' },
      { id: 'gold', name: 'Gold slippers', price: 5, pay: 'keys', colour: '#e3b94f', sole: '#a9782c' },
    ],
  },
  cart: {
    name: 'Cart', tab: 'maggie', scope: 'maggie',
    options: [
      { id: 'mustard', name: 'Mustard cart', price: 0, colour: '#d6a441' },
      { id: 'sage', name: 'Sage cart', price: 150, colour: '#7fa287' },
      { id: 'plum', name: 'Plum cart', price: 150, colour: '#8d6a9f' },
      { id: 'terracotta', name: 'Terracotta cart', price: 150, colour: '#cf8466' },
      { id: 'chrome', name: 'Chrome cart', price: 300, colour: '#c3c9c2', kind: 'shiny' },
      { id: 'wicker', name: 'Wicker cart', price: 350, colour: '#c99a72', kind: 'wicker' },
      { id: 'gold', name: 'Gold cart', price: 8, pay: 'keys', colour: '#e3b94f', kind: 'shiny' },
    ],
  },

  // ---------------------------------------------------------------- rooms
  door: {
    name: 'Door style', tab: 'rooms', scope: 'hotel',
    options: [
      { id: 'panel', name: 'Panelled', price: 0 },
      { id: 'arch', name: 'Arched', price: 400 },
      { id: 'porthole', name: 'Porthole', price: 400 },
      { id: 'slats', name: 'Slatted', price: 400 },
      { id: 'transom', name: 'Fanlight', price: 600, unlock: { hotel: 'marlow' } },
    ],
  },
  doorDecor: {
    name: 'Door decor', tab: 'rooms', scope: 'hotel',
    options: [
      { id: 'none', name: 'Bare', price: 0 },
      { id: 'mat', name: 'Welcome mats', price: 150 },
      { id: 'plant', name: 'Potted plants', price: 300 },
      { id: 'bunting', name: 'Bunting', price: 300 },
      { id: 'wreath', name: 'Wreaths', price: 300 },
      { id: 'garland', name: 'Pine garland', price: 450 },
    ],
  },

  // ---------------------------------------------------------------- walls
  wall: {
    name: 'Wall colour', tab: 'walls', scope: 'hotel',
    options: [
      { id: 'hotel', name: 'House colour', price: 0 }, // the hotel's own (render.js LOOKS)
      { id: 'cream', name: 'Cream', price: 200, colour: '#f3e8d2' },
      { id: 'blush', name: 'Blush', price: 250, colour: '#f0d8cf' },
      { id: 'mint', name: 'Mint', price: 250, colour: '#dbe8d8' },
      { id: 'sky', name: 'Powder blue', price: 250, colour: '#d9e3e8' },
      { id: 'lilac', name: 'Lilac', price: 250, colour: '#e4dbea' },
      { id: 'butter', name: 'Butter', price: 250, colour: '#f3e3ad' },
      { id: 'clay', name: 'Clay', price: 300, colour: '#e6c1aa' },
      { id: 'night', name: 'Evergreen', price: 500, colour: '#c3d1c0', unlock: { hotel: 'larch' } },
      { id: 'frost', name: 'Frost', price: 500, colour: '#dceaf2', unlock: { hotel: 'ice' } },
    ],
  },
  paper: {
    name: 'Wallpaper', tab: 'walls', scope: 'hotel',
    options: [
      { id: 'none', name: 'Plain paint', price: 0 },
      { id: 'stripes', name: 'Pinstripe', price: 300 },
      { id: 'dots', name: 'Polka dots', price: 300 },
      { id: 'diamonds', name: 'Diamonds', price: 350 },
      { id: 'scallops', name: 'Scallops', price: 350 },
      { id: 'flowers', name: 'Little flowers', price: 400 },
      { id: 'leaves', name: 'Ferns', price: 450, unlock: { hotel: 'stillwater' } },
      { id: 'wheat', name: 'Wheat sheaf wallpaper', price: 450, unlock: { hotel: 'grain' } },
      { id: 'keys', name: 'Gold key wallpaper', price: 8, pay: 'keys' },
    ],
  },
  carpet: {
    name: 'Floors', tab: 'walls', scope: 'hotel',
    options: [
      { id: 'hotel', name: 'House carpet', price: 0 },
      { id: 'ruby', name: 'Ruby carpet', price: 200, colour: '#b5584b' },
      { id: 'teal', name: 'Teal carpet', price: 200, colour: '#4f7d80' },
      { id: 'plum', name: 'Plum carpet', price: 200, colour: '#7a5f8a' },
      { id: 'mustard', name: 'Mustard carpet', price: 200, colour: '#bf8a3a' },
      { id: 'check', name: 'Checker tiles', price: 400, colour: '#4e3d31', kind: 'check' },
      { id: 'wood', name: 'Oak boards', price: 400, colour: '#9a6b4b', kind: 'wood' },
      { id: 'moss', name: 'Moss carpet', price: 450, colour: '#6f8f5c', unlock: { hotel: 'treetop' } },
      { id: 'stones', name: 'River-stone floor', price: 450, colour: '#8a8378', kind: 'stones', unlock: { hotel: 'springs' } },
      { id: 'gilt', name: 'Gilt tiles', price: 8, pay: 'keys', colour: '#c9a54e', kind: 'check' },
    ],
  },

  // ---------------------------------------------------------------- lobby
  lobbyPiece: {
    name: 'Corner piece', tab: 'lobby', scope: 'hotel',
    options: [
      { id: 'none', name: 'Empty corner', price: 0 },
      { id: 'fern', name: 'Big fern', price: 250 },
      { id: 'armchair', name: 'Velvet armchair', price: 400 },
      { id: 'cat', name: 'Sleepy cat', price: 500 },
      { id: 'tree', name: 'Christmas tree', price: 400 },
      { id: 'clock', name: 'Tall clock', price: 600 },
      { id: 'fishtank', name: 'Fish tank', price: 700, unlock: { hotel: 'marlow' } },
      { id: 'piano', name: 'Upright piano', price: 900, unlock: { hotel: 'stillwater' } },
      { id: 'umbrella', name: 'Beach umbrella', price: 600, unlock: { hotel: 'boardwalk' } },
      { id: 'cactus', name: 'Potted cactus', price: 500, unlock: { hotel: 'canyon' } },
      { id: 'armour', name: 'Suit of armour', price: 1000, unlock: { hotel: 'castle' } },
      { id: 'wheel', name: 'Ship\u2019s wheel', price: 800, unlock: { hotel: 'riverboat' } },
      { id: 'fountain', name: 'Marble fountain', price: 12, pay: 'keys' },
    ],
  },
  art: {
    name: 'Wall art', tab: 'lobby', scope: 'hotel',
    options: [
      { id: 'none', name: 'Bare wall', price: 0 },
      { id: 'lake', name: 'Lake painting', price: 200 },
      { id: 'sunset', name: 'Sunset print', price: 200 },
      { id: 'flowers', name: 'Pressed flowers', price: 250 },
      { id: 'clock', name: 'Wall clock', price: 300 },
      { id: 'mirror', name: 'Gilt mirror', price: 350 },
      { id: 'catportrait', name: 'Cat portrait', price: 400, unlock: { experts: 5 } },
      { id: 'goldkey', name: 'Framed gold key', price: 5, pay: 'keys' },
    ],
  },
  lift: {
    name: 'Lift doors', tab: 'lobby', scope: 'hotel',
    options: [
      { id: 'steel', name: 'Brushed steel', price: 0, colour: '#c3c9c2' },
      { id: 'brass', name: 'Brass', price: 300, colour: '#d9b86e' },
      { id: 'mint', name: 'Mint', price: 250, colour: '#b9d4c4' },
      { id: 'rose', name: 'Rose', price: 250, colour: '#e3bcb6' },
      { id: 'walnut', name: 'Walnut', price: 350, colour: '#9a6b4b' },
    ],
  },

  // ---------------------------------------------------------------- outside
  roof: {
    name: 'Roof', tab: 'outside', scope: 'hotel',
    options: [
      { id: 'hotel', name: 'House roof', price: 0 },
      { id: 'brick', name: 'Brick red', price: 250, colour: '#b5584b' },
      { id: 'slate', name: 'Slate blue', price: 250, colour: '#5d7590' },
      { id: 'forest', name: 'Forest', price: 250, colour: '#5f7d6b' },
      { id: 'plum', name: 'Plum', price: 250, colour: '#7d5f8f' },
      { id: 'mustard', name: 'Mustard', price: 250, colour: '#c9963a' },
      { id: 'charcoal', name: 'Charcoal', price: 300, colour: '#5b5450' },
    ],
  },
  sign: {
    name: 'Sign', tab: 'outside', scope: 'hotel',
    options: [
      { id: 'plaque', name: 'Cream plaque', price: 0 },
      { id: 'wood', name: 'Carved board', price: 300 },
      { id: 'gold', name: 'Gold leaf', price: 500 },
      { id: 'marquee', name: 'Marquee bulbs', price: 600 },
      { id: 'neon', name: 'Neon', price: 700 },
    ],
  },
  lights: {
    name: 'String lights', tab: 'outside', scope: 'hotel',
    options: [
      { id: 'none', name: 'No lights', price: 0 },
      { id: 'warm', name: 'Warm white', price: 200, colours: ['#fbe9b7'] },
      { id: 'merry', name: 'Merry', price: 250, colours: ['#d9645a', '#7fa287', '#e3b94f', '#7890ad'] },
      { id: 'candy', name: 'Candy cane', price: 250, colours: ['#d9645a', '#fbf7ef'] },
      { id: 'frost', name: 'Frost blue', price: 250, colours: ['#bcd8e8', '#fbf7ef'] },
    ],
  },
  season: {
    name: 'Season', tab: 'outside', scope: 'hotel',
    options: [
      { id: 'none', name: 'Any season', price: 0 },
      { id: 'winter', name: 'First snow', price: 300 },
      { id: 'spring', name: 'Blossom', price: 300 },
      { id: 'autumn', name: 'Falling leaves', price: 300 },
    ],
  },
};
// A style that a hidden hotel unlocks stays out of the shop until that
// hotel opens (Chapter 2's five while the River Road is hidden), so the shop
// never names a hotel players can't reach yet. HIDDEN_STYLES keeps them for
// the tests.
export const HIDDEN_STYLES = [];
for (const [g, def] of Object.entries(STYLES)) {
  def.options = def.options.filter((o) => {
    const hide = !!o.unlock?.hotel && !HOTEL_KEYS.includes(o.unlock.hotel);
    if (hide) HIDDEN_STYLES.push({ group: g, ...o });
    return !hide;
  });
}
export const STYLE_KEYS = Object.keys(STYLES);
// A tab's groups; with a save, only the ones the picked innkeeper can wear.
export const groupsOf = (tab, save = null) =>
  STYLE_KEYS.filter((g) => STYLES[g].tab === tab && (!save || !STYLES[g].hero || STYLES[g].hero.includes(heroIdOf(save))));

export const optionOf = (group, id) => STYLES[group]?.options.find((o) => o.id === id) || null;
export const defaultOf = (group) => STYLES[group].options[0];
// The free starting pick of a group for one innkeeper (Milo starts with a
// short crop, not Maggie's bun). Hotel groups have the same one for both.
export function heroDefault(heroId, group) {
  const id = STYLES[group].scope === 'maggie' ? HEROES[heroId]?.look[group] : null;
  return id && optionOf(group, id) ? id : defaultOf(group).id;
}
// Where an innkeeper's picks live in the save's style (style.maggie for Maggie).
const bagKey = (heroId) => (HEROES[heroId] ? heroId : 'maggie');
import { HEROES, HERO_IDS, heroIdOf } from './hero.js';
import { FIXUPS, FIXUP_STEPS, chapterOf, HOTEL_KEYS } from './config.js';

const keyOf = (group, id) => `${group}:${id}`;

// Gold keys earned in all, spent or not.
export const expertsEarned = (save) =>
  Object.values(save.hotels || {}).reduce((n, h) => n + Object.keys(h?.expert || {}).length, 0);

// Longlight Supporter looks (unlock: { supporter: true }) are free to wear while
// this phone knows the player is a Supporter (js/supporter.js; main.js sets it).
// It is never stored in the save: a Supporter look picked and later lost just
// falls back to the default.
let supporterOn = false;
export function setSupporter(on) { supporterOn = !!on; }
export const supporterOnly = (opt) => !!opt?.unlock?.supporter;

export function unlocked(save, opt) {
  const u = opt.unlock;
  if (!u) return true;
  if (u.supporter) return supporterOn;
  if (u.hotel) return !!save.hotels?.[u.hotel];
  if (u.cleared) return !!save.hotels?.[u.cleared]?.cleared;
  if (u.experts) return expertsEarned(save) >= u.experts;
  return false;
}

// Words for a lock, for the shop ("Reach Hotel Marlow").
export function lockText(opt, hotelNames = {}) {
  const u = opt.unlock || {};
  if (u.hotel) return `Reach ${hotelNames[u.hotel] || u.hotel}`;
  if (u.cleared) return `Clear ${hotelNames[u.cleared] || u.cleared}`;
  if (u.experts) return `Earn ${u.experts} gold keys`;
  if (u.supporter) return 'Longlight Supporters';
  return '';
}

export const emptyStyle = () => ({ owned: [], maggie: {}, hotels: {} });
const styleOf = (save) => save.style || emptyStyle();

// Owned: bought, or free and unlocked (the defaults always are, and so is
// the innkeeper's own starting look).
export function owns(save, group, id) {
  const opt = optionOf(group, id);
  if (!opt) return false;
  if (opt.price === 0) return unlocked(save, opt);
  if (heroDefault(heroIdOf(save), group) === id) return true;
  return styleOf(save).owned.includes(keyOf(group, id));
}

// The id picked for a group (for hotel groups, in that hotel).
export function picked(save, group, hotelKey) {
  const st = styleOf(save);
  const g = STYLES[group];
  const hero = heroIdOf(save);
  if (g.hero && !g.hero.includes(hero)) return defaultOf(group).id;
  const id = g.scope === 'maggie' ? st[bagKey(hero)]?.[group] : st.hotels[hotelKey]?.[group];
  return id && optionOf(group, id) && owns(save, group, id) ? id : heroDefault(hero, group);
}

// What a group's next pick would cost and whether it can be had.
export function shopState(save, group, id) {
  const opt = optionOf(group, id);
  if (!opt) return { state: 'missing' };
  if (owns(save, group, id)) return { state: 'owned', price: 0 };
  if (!unlocked(save, opt)) return { state: 'locked', price: opt.price };
  const pay = opt.pay || 'cash'; // the purse it comes out of: save.cash or save.keys
  return { state: save[pay] >= opt.price ? 'buy' : pay, price: opt.price, pay };
}

// Buy a style (and put it on). Returns { ok, save } without mutating.
export function buyStyle(save, group, id, hotelKey) {
  const s = shopState(save, group, id);
  if (s.state === 'owned') return useStyle(save, group, id, hotelKey);
  if (s.state !== 'buy') return { ok: false, reason: s.state, save };
  const next = structuredClone(save);
  next.style ||= emptyStyle();
  next[s.pay] -= s.price;
  next.style.owned.push(keyOf(group, id));
  return useStyle(next, group, id, hotelKey, true);
}

// Put on a style already owned. The default is stored as no entry.
export function useStyle(save, group, id, hotelKey, fresh = false) {
  if (!owns(save, group, id)) return { ok: false, reason: 'not owned', save };
  const next = fresh ? save : structuredClone(save);
  next.style ||= emptyStyle();
  const g = STYLES[group];
  const hero = heroIdOf(save);
  const isDefault = id === heroDefault(hero, group);
  let bag;
  if (g.scope === 'maggie') bag = next.style[bagKey(hero)] ||= {};
  else bag = next.style.hotels[hotelKey] ||= {};
  if (isDefault) delete bag[group];
  else bag[group] = id;
  if (g.scope === 'hotel' && !Object.keys(bag).length) delete next.style.hotels[hotelKey];
  return { ok: true, save: next };
}

// The whole look the renderer draws for one hotel: every group's option.
// trial = { group, id } shows one option before it is bought.
export function lookFor(save, hotelKey, trial = null) {
  const look = {};
  for (const g of STYLE_KEYS) look[g] = optionOf(g, picked(save, g, hotelKey));
  if (trial && optionOf(trial.group, trial.id)) look[trial.group] = optionOf(trial.group, trial.id);
  const skin = HEROES[heroIdOf(save)].skin;
  if (skin) look.skin = skin;
  const fx = fixupOf(save, hotelKey);
  if (fx) look.fixup = fx;
  return look;
}

// A Chapter 2 inn's fix-up (config.js FIXUPS): the theme picked on its first
// night (the first one until then), and how far the restoring has got: one
// step for each of shifts 3, 6 and 10 cleared (sign and roof; walls and
// windows; doors, lobby and outside). null for every other hotel.
export function fixupOf(save, hotelKey) {
  if (chapterOf(hotelKey) !== 2 || !FIXUPS[hotelKey]) return null;
  const h = save?.hotels?.[hotelKey];
  const done = (n) => !!h && (h.cleared === true || (h.unlocked || 1) > n);
  return { theme: save?.fixup?.[hotelKey] || FIXUPS[hotelKey][0].id, picked: !!save?.fixup?.[hotelKey], step: FIXUP_STEPS.filter(done).length };
}

// Rebuild the style part of a save field by field (js/save.js tidySave):
// only known ids, only owned picks, hotels the save has.
export function tidyStyle(data, save) {
  const out = emptyStyle();
  const isObj = (o) => o != null && typeof o === 'object' && !Array.isArray(o);
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  if (!isObj(data)) return out;
  if (Array.isArray(data.owned)) {
    const seen = new Set();
    for (const k of data.owned) {
      if (typeof k !== 'string' || seen.has(k)) continue;
      const [g, id] = k.split(':');
      const opt = own(STYLES, g) ? optionOf(g, id) : null;
      if (opt && opt.price > 0) { seen.add(k); out.owned.push(k); }
    }
  }
  // heroId: whose look this bag is (hotel bags use Maggie's defaults, the
  // same as everyone's).
  const pick = (bag, scope, heroId = 'maggie') => {
    const res = {};
    if (!isObj(bag)) return res;
    const probe = { ...save, hero: heroId, style: out };
    for (const g of STYLE_KEYS) {
      if (STYLES[g].scope !== scope || !own(bag, g) || typeof bag[g] !== 'string') continue;
      if (STYLES[g].hero && !STYLES[g].hero.includes(heroId)) continue;
      const id = bag[g];
      if (id !== heroDefault(heroId, g) && optionOf(g, id) && owns(probe, g, id)) res[g] = id;
    }
    return res;
  };
  out.maggie = pick(data.maggie, 'maggie');
  for (const h of HERO_IDS) {
    if (h === 'maggie' || !own(data, h)) continue;
    const b = pick(data[h], 'maggie', h);
    if (Object.keys(b).length) out[h] = b;
  }
  if (isObj(data.hotels)) {
    for (const k of Object.keys(save.hotels || {})) {
      if (!own(data.hotels, k)) continue;
      const h = pick(data.hotels[k], 'hotel');
      if (Object.keys(h).length) out.hotels[k] = h;
    }
  }
  return out;
}
