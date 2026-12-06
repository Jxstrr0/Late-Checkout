// The innkeeper: who runs the hotels. The player picks Maggie or Milo before
// the opening story (and can switch in Settings). Purely cosmetic: the same
// rules, the same shifts. The choice is `save.hero`; a save without one is
// Maggie's, so every older save carries on as before.
//
// Each innkeeper has a name for the captions, the words the captions use
// for them, and a starting look: shop groups whose free default differs from
// Maggie's (js/style.js reads `look`). `skin` is null for the shared skin
// tone in js/style-draw.js.

export const HEROES = {
  maggie: {
    id: 'maggie', name: 'Maggie', full: 'Maggie Hale',
    she: 'she', She: 'She', her: 'her', // her = possessive (her savings)
    look: {}, skin: null,
    blurb: 'Auburn bun, round glasses',
  },
  milo: {
    id: 'milo', name: 'Milo', full: 'Milo Hale',
    she: 'he', She: 'He', her: 'his',
    look: { hairdo: 'crop', hair: 'chestnut', beard: 'stubble' }, skin: null,
    blurb: 'Chestnut crop, round glasses',
  },
};
export const HERO_IDS = Object.keys(HEROES);

export const heroOf = (save) => HEROES[save?.hero] || HEROES.maggie;
export const heroIdOf = (save) => heroOf(save).id;

// Captions are written for Maggie, with {she}, {She} and {her} (possessive)
// wherever they speak of her. This puts in the picked innkeeper's name and
// words. "Maggie" inside another name is never touched.
export function heroText(text, hero = HEROES.maggie) {
  return String(text)
    .replace(/\bMaggie Hale\b/g, hero.full)
    .replace(/\bMaggie\b/g, hero.name)
    .replace(/\{she\}/g, hero.she)
    .replace(/\{She\}/g, hero.She)
    .replace(/\{her\}/g, hero.her);
}
