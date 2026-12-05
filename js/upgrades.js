// Upgrade rules: what each tier costs and what owning it does to a shift.
// Pure functions over a plain upgrades object, so they run in tests.
import { UPGRADES, RULES, HOTELS, POINTS } from './config.js';
import { unlockedStations } from './generator.js';

export function emptyUpgrades() {
  return { stars: {}, lobby: 0, shoes: 0, cart: 0, elevator: 0, kitchen: 0, press: 0, porter: 0, opened: [] };
}

// Current tier of an upgrade (room stars need the room id).
export function tierOf(u, kind, roomId) {
  if (kind === 'star') return u.stars[roomId] || 0;
  if (kind === 'room') return u.opened.includes(roomId) ? 1 : 0;
  return u[kind] || 0;
}

// Price of the next tier, or null when it is maxed out or not for sale.
export function nextPrice(u, kind, roomId, hotelKey = 'starlite') {
  const def = UPGRADES[kind];
  if (!forSale(kind, hotelKey)) return null;
  if (kind === 'room') {
    if (!HOTELS[hotelKey]?.boarded.includes(roomId) || u.opened.includes(roomId)) return null;
    return def.price[u.opened.length] ?? def.price[def.price.length - 1];
  }
  if (kind === 'star' && !roomOpen(u, roomId, hotelKey)) return null;
  const t = tierOf(u, kind, roomId);
  return t < def.tiers ? def.price[t] : null;
}

// The kitchen upgrade needs a kitchen, the press the laundry; the porter is sold in Hotels 4 and 5.
export function forSale(kind, hotelKey = 'starlite') {
  const h = HOTELS[hotelKey];
  if (kind === 'kitchen') return !!h && unlockedStations(hotelKey, h.shifts).includes('kitchen');
  if (kind === 'press') return !!h && unlockedStations(hotelKey, h.shifts).includes('laundry');
  if (kind === 'porter') return !!h?.porter;
  return true;
}

export const roomOpen = (u, roomId, hotelKey = 'starlite') =>
  !HOTELS[hotelKey]?.boarded.includes(roomId) || u.opened.includes(roomId);

// Buy the next tier. Returns { ok, cash, upgrades } without mutating inputs.
export function buy(cash, u, kind, roomId, hotelKey = 'starlite') {
  const price = nextPrice(u, kind, roomId, hotelKey);
  if (price == null) return { ok: false, reason: 'maxed', cash, upgrades: u };
  if (cash < price) return { ok: false, reason: 'cash', cash, upgrades: u };
  const next = structuredClone(u);
  if (kind === 'star') next.stars[roomId] = tierOf(u, kind, roomId) + 1;
  else if (kind === 'room') next.opened.push(roomId);
  else next[kind] = tierOf(u, kind) + 1;
  return { ok: true, cash: cash - price, upgrades: next };
}

// What the upgrades do to a shift's rules.
export function effects(u = emptyUpgrades(), hotelKey = 'starlite') {
  return {
    walkSpeed: RULES.walkSpeed * (1 + UPGRADES.shoes.speedUp * (u.shoes || 0)),
    liftPerFloor: RULES.liftPerFloor * (1 - UPGRADES.elevator.rideCut * (u.elevator || 0)),
    cartSlots: RULES.cartSlots + (u.cart || 0),
    cookTime: RULES.cookTime - UPGRADES.kitchen.cookCut * (u.kitchen || 0),
    pressTime: RULES.pressTime - UPGRADES.press.pressCut * (u.press || 0),
    porter: !!u.porter,
    lobbyDrain: 1 - UPGRADES.lobby.drainCut * (u.lobby || 0),
    roomDrain: (roomId) => 1 - UPGRADES.star.drainCut * (u.stars?.[roomId] || 0),
    boarded: (HOTELS[hotelKey]?.boarded || []).filter((id) => !(u.opened || []).includes(id)),
    // Fast service: the bonus and its window are set per hotel (Hotels 2 to
    // 5 pay more, with a wider window for more floors).
    fastBonus: HOTELS[hotelKey]?.fast?.bonus ?? POINTS.fast,
    fastWindow: HOTELS[hotelKey]?.fast?.window ?? POINTS.fastWindow,
  };
}
