// Bo Berry, the hotel dog: a long-haired chocolate and white Chihuahua who
// naps on a dog bed in every lobby. He belongs to the hotel, not to Maggie:
// he breathes and dreams, lifts his head and wags to greet each guest who
// comes in or leaves, and a pat
// (a tap) gets a sit-up and a wag, a roll over for a belly rub, or a happy
// hop, with his name on a bone-shaped tag.
//
// Everything here is drawing and timing only: Bo never touches the game's
// rules, the score or the shift's random numbers. js/render.js owns one Bo
// (createBo) and calls draw() each frame; the guest book draws his portrait
// with drawBoPortrait.
//
// All sizes are in the game's logical pixels. He is drawn facing right and
// flipped with `dir` so that in the lobby he faces the street door.

// His coat. Chocolate body, tan eyebrow spots and cheeks, white blaze,
// muzzle, chest, paws and tail tip, a brown nose and big dark eyes.
export const BO = {
  choc: '#5c3020',
  chocLight: '#6d3c2a', // the lighter fur on his haunch and feathering
  tan: '#d9a066',
  cream: '#fbf3e6',
  creamShade: '#eadcc6', // the shadow side of his white fur
  nose: '#7a4a3a',
  eye: '#24110c',
  tongue: '#e58a8f',
  mouth: '#4a2018',
};

export const BO_NAME = 'Bo Berry';

// Where he sleeps, in the corner under the linen closet. His bed sits a
// touch in front of the floor line so he reads as nearest the player.
export const BO_SPOT = { x: 208, dy: 2, scale: 1.15 };

// How long each reaction to a pat lasts, in seconds, and their order.
const REACTIONS = ['wag', 'belly', 'hop'];
const ACT_SECONDS = { wag: 2.6, belly: 3.0, hop: 2.2 };
const TAG_SECONDS = 2.4; // how long his name tag shows

// ------------------------------------------------------------ small tools

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, k) => a + (b - a) * k;
// Ease in and out (slow, fast, slow).
const ease = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };

function ell(ctx, x, y, rx, ry, rot, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
  ctx.fill();
}
function rrect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
// Lighten (k > 0) or darken (k < 0) a #rrggbb colour.
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k));
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}
function heart(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.6, y - s * 0.15, x - s * 0.3, y - s * 0.6, x, y - s * 0.25);
  ctx.bezierCurveTo(x + s * 0.3, y - s * 0.6, x + s * 0.6, y - s * 0.15, x, y + s * 0.35);
  ctx.fill();
}

// ------------------------------------------------------------ dog beds

// Each hotel has its own bed, in that hotel's carpet colour:
//   starlite    a plain round cushion
//   marlow      a buttoned velvet cushion with gold tassels
//   stillwater  a wicker basket with a blanket over the edge
//   larch       a thick checked lodge bed
//   grand       a fringed pouf on little gilt feet
// The top of every bed is at y = g - 6, which is where Bo lies.
export const BED_OF = { starlite: 'cushion', marlow: 'velvet', stillwater: 'basket', larch: 'check', grand: 'pouf', boardwalk: 'towel', canyon: 'blanket', castle: 'chest', treetop: 'log', ice: 'hide', riverboat: 'cushion', grain: 'basket', springs: 'towel', roundhouse: 'chest', railway: 'velvet' };
const GOLD = '#d2ad5a';

function drawBed(ctx, kind, x, g, colour) {
  const dark = shade(colour, -0.2), mid = shade(colour, 0.06), light = shade(colour, 0.26);
  // Soft shadow on the floor.
  ell(ctx, x, g + 0.5, 22, 2.6, 0, 'rgba(60,40,30,0.16)');
  if (kind === 'basket') {
    const wicker = '#b98a56', wickerDark = '#9a6f42', wickerLight = '#cfa26c';
    // The far rim, then the blanket he lies on, then the near wall.
    ell(ctx, x, g - 8, 20, 3.2, 0, wickerDark);
    ell(ctx, x, g - 7.4, 17.5, 2.4, 0, light);
    ctx.fillStyle = wicker;
    ctx.beginPath();
    ctx.moveTo(x - 20, g - 8);
    ctx.quadraticCurveTo(x, g - 3.2, x + 20, g - 8);
    ctx.lineTo(x + 17, g - 0.5);
    ctx.quadraticCurveTo(x, g + 1.6, x - 17, g - 0.5);
    ctx.closePath();
    ctx.fill();
    // Weave: short upright strokes along two rows.
    ctx.strokeStyle = wickerDark;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = -8; i <= 8; i++) {
      const wx = x + i * 2.1, bow = (1 - (i / 9) ** 2) * 2.2;
      ctx.moveTo(wx, g - 6.2 + bow);
      ctx.lineTo(wx + 0.9, g - 4.2 + bow);
      ctx.moveTo(wx + 1, g - 3.4 + bow * 0.8);
      ctx.lineTo(wx + 0.1, g - 1.4 + bow * 0.6);
    }
    ctx.stroke();
    // The rolled rim at the front.
    ctx.strokeStyle = wickerLight;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 20, g - 8);
    ctx.quadraticCurveTo(x, g - 3.2, x + 20, g - 8);
    ctx.stroke();
    ctx.lineCap = 'butt';
    // A corner of blanket folded over the rim.
    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.moveTo(x + 6, g - 6.4);
    ctx.quadraticCurveTo(x + 11, g - 5.4, x + 16, g - 7.6);
    ctx.lineTo(x + 14.5, g - 2.6);
    ctx.quadraticCurveTo(x + 10, g - 1.2, x + 7, g - 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x + 8.6, g - 5.8);
    ctx.lineTo(x + 9.2, g - 2);
    ctx.moveTo(x + 12.4, g - 6.2);
    ctx.lineTo(x + 12, g - 1.8);
    ctx.stroke();
    return;
  }
  if (kind === 'pouf') {
    // Little gilt feet, a deep cushion, a gold band and fringe.
    ctx.fillStyle = GOLD;
    for (const fx of [-15, 15]) {
      ctx.beginPath();
      ctx.ellipse(x + fx, g - 0.6, 2.2, 1.6, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = dark;
    rrect(ctx, x - 20, g - 8.5, 40, 7.5, 3.6);
    ctx.fill();
    ell(ctx, x, g - 8.2, 18.5, 3.2, 0, mid);
    ell(ctx, x - 2, g - 8.8, 13, 1.6, 0, light);
    ctx.fillStyle = GOLD;
    ctx.fillRect(x - 19.4, g - 4.6, 38.8, 1.1);
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = -9; i <= 9; i++) {
      ctx.moveTo(x + i * 2, g - 3.5);
      ctx.lineTo(x + i * 2, g - 1.2);
    }
    ctx.stroke();
    return;
  }
  if (kind === 'chest') {
    // Ravenmoor: a low carved oak frame, iron studs along its rail, and a
    // velvet cushion set into it with a gold tassel at each corner.
    const oak = '#6a4c38', oakDark = '#54392a';
    ctx.fillStyle = oakDark;
    for (const fx of [-19, 19]) {
      rrect(ctx, x + fx - 2.4, g - 10, 4.8, 10, 1.6);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + fx, g - 10.6, 2.2, 0, TAU);
      ctx.fill();
    }
    ell(ctx, x, g - 7.2, 17, 3, 0, mid);
    ell(ctx, x - 2, g - 7.8, 12, 1.5, 0, light);
    ctx.fillStyle = oak;
    rrect(ctx, x - 18, g - 5.4, 36, 5.4, 1.4);
    ctx.fill();
    ctx.fillStyle = '#3f3a42';
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.arc(x + i * 5, g - 2.7, 0.75, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = GOLD;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * 15.6, g - 7.4);
      ctx.lineTo(x + s * 17.4, g - 4.6);
      ctx.lineTo(x + s * 13.8, g - 4.6);
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  if (kind === 'blanket') {
    // The Red Mesa: a folded woven saddle blanket, cream with terracotta and
    // ink stripes, a band of turquoise diamonds and a fringe at each end.
    const cream = '#efe0c4';
    ctx.fillStyle = shade(cream, -0.16);
    rrect(ctx, x - 20, g - 7.5, 40, 8, 2.4);
    ctx.fill();
    ctx.fillStyle = cream;
    rrect(ctx, x - 19.4, g - 9.6, 38.8, 4, 1.8);
    ctx.fill();
    ctx.fillStyle = '#c8714f';
    ctx.fillRect(x - 20, g - 6.6, 40, 1.3);
    ctx.fillRect(x - 20, g - 1.8, 40, 1.3);
    ctx.fillStyle = '#3a3340';
    ctx.fillRect(x - 20, g - 5.1, 40, 0.6);
    ctx.fillStyle = '#3f9a9a';
    for (let i = -3; i <= 3; i++) {
      const dx = x + i * 5.2;
      ctx.beginPath();
      ctx.moveTo(dx - 2, g - 3.3);
      ctx.lineTo(dx, g - 4.6);
      ctx.lineTo(dx + 2, g - 3.3);
      ctx.lineTo(dx, g - 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = colour;
    for (let i = -4; i <= 4; i++) ctx.fillRect(x + i * 4.2 - 1, g - 9, 2, 1.2);
    ctx.strokeStyle = '#d9c7a6';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) {
      ctx.moveTo(x + sd * 20, g - 6 + i * 1.7);
      ctx.lineTo(x + sd * 22.6, g - 6.3 + i * 1.9);
    }
    ctx.stroke();
    return;
  }
  if (kind === 'log') {
    // Cedar Hollow: half a hollow log, bark outside and pale wood at the
    // cut ends, lined with a soft cushion of moss.
    const barkC = '#80543a', wood = '#d9b58a';
    ell(ctx, x, g - 8, 19, 3.4, 0, '#5e8a5a');
    ell(ctx, x - 2, g - 8.6, 13, 1.6, 0, '#86a061');
    ctx.fillStyle = barkC;
    ctx.beginPath();
    ctx.moveTo(x - 20, g - 8);
    ctx.quadraticCurveTo(x - 20, g + 0.5, x, g + 0.5);
    ctx.quadraticCurveTo(x + 20, g + 0.5, x + 20, g - 8);
    ctx.quadraticCurveTo(x, g - 5, x - 20, g - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(barkC, -0.18);
    for (let i = -3; i <= 3; i++) ctx.fillRect(x + i * 5 - 0.5, g - 5.6, 1, 4.6);
    for (const s of [-1, 1]) ell(ctx, x + s * 19.4, g - 4.4, 1.8, 3.8, 0, wood);
    return;
  }
  if (kind === 'hide') {
    // The Snowglass: a low block of packed snow with a thick reindeer hide
    // folded over it, a knitted blanket on top.
    ctx.fillStyle = '#dfe8ef';
    rrect(ctx, x - 20, g - 6, 40, 6.5, 2);
    ctx.fill();
    ctx.fillStyle = '#fbfcfd';
    ctx.fillRect(x - 20, g - 6, 40, 1.2);
    ell(ctx, x, g - 7.4, 20, 3.6, 0, '#c8b49a');
    ell(ctx, x - 3, g - 8.2, 13, 2, 0, '#d8c8b0');
    for (let i = -3; i <= 3; i++) ell(ctx, x + i * 5.5, g - 4.6, 1.6, 2.4, 0, '#c8b49a');
    ctx.fillStyle = '#9a4f5c';
    ctx.fillRect(x + 8, g - 9, 9, 3);
    ctx.fillStyle = '#f3e6d6';
    ctx.fillRect(x + 8, g - 8, 9, 0.8);
    return;
  }
  // The three cushions share a body: a darker side with a lighter top.
  ctx.fillStyle = dark;
  rrect(ctx, x - 20, g - 7.5, 40, 8, 4);
  ctx.fill();
  ell(ctx, x, g - 7, 18.5, 3.3, 0, mid);
  if (kind === 'towel') {
    // A folded beach towel: cream stripes across it, a fringe at each end.
    ctx.fillStyle = '#fbf3e6';
    for (const sx of [-12, -4, 4, 12]) ctx.fillRect(x + sx - 1.4, g - 7.4, 2.8, 7.2);
    ctx.fillStyle = light;
    for (const sx of [-12, -4, 4, 12]) ctx.fillRect(x + sx - 1.4, g - 9.6, 2.8, 2.4);
    ctx.strokeStyle = '#fbf3e6';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      ctx.moveTo(x + s * 19.6, g - 6 + i * 1.6);
      ctx.lineTo(x + s * 22.4, g - 6.4 + i * 1.8);
    }
    ctx.stroke();
    return;
  }
  if (kind === 'check') {
    // Lodge check: lighter squares along the side and across the top.
    ctx.fillStyle = shade(colour, 0.3);
    for (let i = -4; i <= 4; i++) if (i % 2 === 0) ctx.fillRect(x + i * 4 - 2, g - 4.6, 4, 2.2);
    ctx.fillStyle = shade(colour, -0.34);
    for (let i = -4; i <= 3; i++) if (i % 2 !== 0) ctx.fillRect(x + i * 4 - 2, g - 2.4, 4, 2);
    ctx.fillStyle = light;
    for (let i = -3; i <= 3; i++) if (i % 2 !== 0) ctx.fillRect(x + i * 4.4 - 1.6, g - 8.4, 3.2, 1.6);
    return;
  }
  ell(ctx, x - 2, g - 7.6, 13, 1.7, 0, light);
  // Piping along the seam.
  ctx.strokeStyle = light;
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(x - 18.5, g - 4.4);
  ctx.quadraticCurveTo(x, g - 2.2, x + 18.5, g - 4.4);
  ctx.stroke();
  if (kind === 'velvet') {
    // Buttons on the side and a gold tassel at each end.
    ctx.fillStyle = light;
    for (const bx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.arc(x + bx, g - 2.6 - (bx ? 0 : 0.5), 0.9, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = GOLD;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + s * 20, g - 4.6, 1.3, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + s * 19.2, g - 4.2);
      ctx.lineTo(x + s * 22.4, g - 0.2);
      ctx.lineTo(x + s * 19.4, g - 0.2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// ------------------------------------------------------------ the dog

// His head, front on, centred on (0, 0) and about 16 wide.
//   earUp   0 = ears relaxed out to the sides, 1 = pricked up
//   eyes    'open' | 'closed' (asleep) | 'happy' (squeezed shut, smiling)
//   mouth   'smile' | 'open' (tongue out) | 'yawn'
//   look    -1..1, the way he is glancing (shifts his face a little)
//   twitch  -1 or 1 flicks that ear
// The Longlight Supporter bandana: a purple kerchief with a clay hem, tied
// round his neck so its point shows under his chin. Drawn before his face.
function drawBandana(ctx, fx) {
  ctx.fillStyle = '#7b3fc4';
  ctx.beginPath();
  ctx.moveTo(-7.6 + fx * 0.5, 4.2);
  ctx.quadraticCurveTo(fx * 0.6, 6.4, 7.6 + fx * 0.5, 4.2);
  ctx.lineTo(fx * 0.8, 13.4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d97757';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-5.2 + fx * 0.5, 7.4);
  ctx.lineTo(fx * 0.8, 12.2);
  ctx.lineTo(5.2 + fx * 0.5, 7.4);
  ctx.stroke();
}

function drawHead(ctx, o) {
  const { earUp = 1, eyes = 'open', mouth = 'smile', look = 0, twitch = 0, hat = false, bandana = false } = o;
  const fx = look * 1.1; // his face slides a little the way he looks
  if (bandana) drawBandana(ctx, fx);
  // Ears: big, feathered, lighter inside, with wispy ends.
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 5.5 - look * 0.5, -3.2);
    ctx.rotate(s * (lerp(1.02, 0.66, earUp) + (twitch === s ? -0.3 : 0)));
    ctx.scale(s * 0.93, 0.93);
    ctx.fillStyle = BO.choc;
    ctx.beginPath();
    ctx.moveTo(-4, 1.8);
    ctx.quadraticCurveTo(-4.2, -6.4, 0.5, -11.6);
    ctx.quadraticCurveTo(4.6, -6.2, 4.8, 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = BO.tan;
    ctx.beginPath();
    ctx.moveTo(-1.5, 1.2);
    ctx.quadraticCurveTo(-1.9, -4.2, 0.5, -7.8);
    ctx.quadraticCurveTo(2.4, -4.2, 2.3, 1.2);
    ctx.closePath();
    ctx.fill();
    // Feathering: long soft hairs off the outer edge and the tip.
    ctx.strokeStyle = BO.chocLight;
    ctx.lineWidth = 0.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0.6, -11.2);
    ctx.lineTo(1.1, -12.8);
    ctx.moveTo(3.2, -6.6);
    ctx.lineTo(5, -7.6);
    ctx.moveTo(4.2, -3.4);
    ctx.lineTo(6, -3.8);
    ctx.stroke();
    ctx.strokeStyle = BO.tan;
    ctx.beginPath();
    ctx.moveTo(4.5, -1);
    ctx.lineTo(6.3, -0.4);
    ctx.moveTo(3.8, -5);
    ctx.lineTo(5.6, -5.6);
    ctx.stroke();
    ctx.restore();
  }
  // Skull, with a tuft of ruff at each cheek.
  ell(ctx, 0, -0.2, 8.4, 7.6, 0, BO.choc);
  for (const s of [-1, 1]) ell(ctx, s * 7.4, 3.3, 2.7, 2.3, s * 0.6, BO.choc);
  // Tan cheeks and eyebrow spots.
  for (const s of [-1, 1]) {
    ell(ctx, s * 5.3 + fx, 3.1, 2.6, 2.3, 0, BO.tan);
    ell(ctx, s * 4 + fx, -4.2, 1.75, 1.1, s * 0.31, BO.tan);
  }
  // White blaze down the forehead, widening into the muzzle.
  ctx.fillStyle = BO.cream;
  ctx.beginPath();
  ctx.moveTo(-0.5 + fx * 0.6, -7.5);
  ctx.lineTo(0.5 + fx * 0.6, -7.5);
  ctx.lineTo(1.25 + fx, 1.6);
  ctx.lineTo(-1.25 + fx, 1.6);
  ctx.closePath();
  ctx.fill();
  ell(ctx, fx, 4.1, 3.9, 3.2, 0, BO.cream);
  // Mouth (under the nose, so the nose sits on top of it).
  if (mouth === 'open' || mouth === 'yawn') {
    const big = mouth === 'yawn';
    ell(ctx, fx, big ? 6 : 5.6, big ? 2.1 : 1.9, big ? 2.5 : 1.7, 0, BO.mouth);
    ell(ctx, fx, big ? 7.1 : 6.4, big ? 1.4 : 1.25, big ? 1.2 : 1.05, 0, BO.tongue);
  } else {
    ctx.strokeStyle = BO.nose;
    ctx.lineWidth = 0.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx, 3.9);
    ctx.lineTo(fx, 5.1);
    ctx.moveTo(fx - 1.8, 5.2);
    ctx.quadraticCurveTo(fx - 0.9, 6.3, fx, 5.1);
    ctx.quadraticCurveTo(fx + 0.9, 6.3, fx + 1.8, 5.2);
    ctx.stroke();
  }
  // Brown nose.
  ctx.fillStyle = BO.nose;
  ctx.beginPath();
  ctx.moveTo(fx - 1.5, 2.3);
  ctx.quadraticCurveTo(fx, 1.7, fx + 1.5, 2.3);
  ctx.quadraticCurveTo(fx + 1.3, 3.7, fx, 4.1);
  ctx.quadraticCurveTo(fx - 1.3, 3.7, fx - 1.5, 2.3);
  ctx.fill();
  // Eyes: big and dark with a catchlight, or shut.
  if (eyes === 'open') {
    for (const s of [-1, 1]) {
      ctx.fillStyle = BO.eye;
      ctx.beginPath();
      ctx.arc(s * 4.1 + fx, 0, 2.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = BO.cream;
      ctx.beginPath();
      ctx.arc(s * 4.1 + fx + 0.7 + look * 0.3, -0.8, 0.7, 0, TAU);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = BO.eye;
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const s of [-1, 1]) {
      const ex = s * 4.1 + fx;
      if (eyes === 'happy') {
        ctx.moveTo(ex - 1.9, 0.6);
        ctx.quadraticCurveTo(ex, -1.9, ex + 1.9, 0.6);
      } else {
        ctx.moveTo(ex - 1.9, -0.3);
        ctx.quadraticCurveTo(ex, 1.5, ex + 1.9, -0.3);
      }
    }
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  if (hat) {
    // The Holiday Shift: a Santa hat between his ears.
    ctx.fillStyle = '#c23f45';
    ctx.beginPath();
    ctx.moveTo(-4.6, -6);
    ctx.quadraticCurveTo(-1, -15.5, 6.6, -11.4);
    ctx.quadraticCurveTo(4.4, -8, 4.6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fbf6ea';
    rrect(ctx, -5.4, -7.6, 10.8, 2.8, 1.4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(7, -11.2, 1.6, 0, TAU);
    ctx.fill();
  }
}

// His plumed tail, drawn along +x from its base at (0, 0): chocolate where
// it leaves his back, then a long white feather whose ends hang toward -y.
function drawTail(ctx, x, y, angle, len = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(len, len);
  ctx.fillStyle = BO.cream;
  ctx.beginPath();
  ctx.moveTo(4, 2.6);
  ctx.quadraticCurveTo(10, 4.6, 15.4, 0.8);
  ctx.quadraticCurveTo(12.2, 0.2, 13.8, -2.8);
  ctx.quadraticCurveTo(10.4, -2, 10.6, -5);
  ctx.quadraticCurveTo(7.4, -3.6, 6.4, -5.2);
  ctx.quadraticCurveTo(5.4, -3.4, 4, -2.8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = BO.choc;
  ctx.beginPath();
  ctx.moveTo(0, 1.7);
  ctx.quadraticCurveTo(4, 3.4, 8.4, 2.4);
  ctx.quadraticCurveTo(5.6, 0.4, 6.2, -2.6);
  ctx.quadraticCurveTo(3, -3, 0, -1.7);
  ctx.closePath();
  ctx.fill();
  // The line of the tail itself under the feathering.
  ctx.strokeStyle = BO.creamShade;
  ctx.lineWidth = 0.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, 1.6);
  ctx.quadraticCurveTo(11, 2, 13.6, 0.9);
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.restore();
}

// Lying on his bed, head to the right. `up` 0..1 lifts his head from his
// paws (asleep) to upright (watching). The bed top is at y = 0.
function drawLying(ctx, p) {
  const { up, breathe, tailAngle } = p;
  // Tail, trailing off the back of the bed, lifted when it wags.
  drawTail(ctx, -11, -4, Math.PI - 0.1 + tailAngle, 0.9);
  // Rear white foot peeping out.
  ell(ctx, -8.5, -0.9, 3.1, 1.5, 0, BO.cream);
  // The loaf: body, a lighter haunch, a few tufts of long coat on his back.
  ell(ctx, -2.5, -6.4 - breathe * 0.5, 12.2, 6.5 + breathe * 0.5, 0, BO.choc);
  ell(ctx, -8.6, -5.4, 5.3, 4.9, -0.15, BO.chocLight);
  ctx.strokeStyle = BO.chocLight;
  ctx.lineWidth = 0.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const dx of [-5.5, -2, 1.5]) {
    ctx.moveTo(dx, -11.8 - breathe);
    ctx.lineTo(dx - 1.6, -13.2 - breathe);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
  // White chest ruff, and the front paws stretched out ahead of him.
  ell(ctx, 5.2, -6, 4.6, 4.9, 0, BO.cream);
  ell(ctx, 7.6, -3.6, 3.4, 3, 0, BO.cream);
  ell(ctx, 3.2, -3, 3, 2.6, 0, BO.cream);
  ell(ctx, 12.2, -1.5, 4.6, 1.8, 0, BO.creamShade);
  ell(ctx, 14.4, -1.1, 4.4, 1.7, 0, BO.cream);
  ctx.strokeStyle = BO.creamShade;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(17.2, -1.6);
  ctx.lineTo(17.4, -0.5);
  ctx.stroke();
  // Head: on his paws asleep, upright when watching.
  ctx.save();
  ctx.translate(lerp(10.6, 8.6, up), lerp(-6.6, -13.2, up) - breathe * 0.3 * (1 - up));
  ctx.rotate(lerp(0.2, 0, up) + (p.tilt || 0));
  drawHead(ctx, p.head);
  ctx.restore();
}

// Sitting up, front on, paws together. (0, 0) is the bed top under him.
// p.tail / p.head set to false leave that part out (the SVG picture draws
// them on their own so they can move).
const SIT_TAIL = { x: -5, y: -4.5, angle: Math.PI + 1.0, len: 0.95 };
const SIT_HEAD_Y = -20.2;
function drawSitting(ctx, p) {
  const { tailAngle = 0, bob = 0 } = p;
  if (p.tail !== false) drawTail(ctx, SIT_TAIL.x, SIT_TAIL.y, SIT_TAIL.angle + tailAngle, SIT_TAIL.len);
  // Haunches and hind feet.
  for (const s of [-1, 1]) {
    ell(ctx, s * 6.4, -4.6, 4.7, 4.8, 0, s < 0 ? BO.chocLight : BO.choc);
    ell(ctx, s * 7.9, -0.8, 2.4, 1.3, 0, BO.creamShade);
  }
  // Body and the fluffy white bib.
  ell(ctx, 0, -8.6, 7.6, 8.8, 0, BO.choc);
  ell(ctx, 0, -9.4, 4.7, 6.3, 0, BO.cream);
  for (const s of [-1, 1]) {
    ell(ctx, s * 3.5, -12.6, 2.7, 2.5, 0, BO.cream);
    ell(ctx, s * 4.2, -9.2, 2.2, 2.3, 0, BO.cream);
  }
  ell(ctx, 0, -4.8, 3.2, 2.8, 0, BO.cream);
  // White front legs and paws.
  ctx.fillStyle = BO.cream;
  rrect(ctx, -4.3, -7.2, 3.8, 7, 1.9);
  ctx.fill();
  rrect(ctx, 0.5, -7.2, 3.8, 7, 1.9);
  ctx.fill();
  ell(ctx, -2.5, -0.9, 2.6, 1.5, 0, BO.cream);
  ell(ctx, 2.5, -0.9, 2.6, 1.5, 0, BO.cream);
  ctx.strokeStyle = BO.creamShade;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(0, -6.4);
  ctx.lineTo(0, -0.6);
  ctx.stroke();
  if (p.head === false) return;
  ctx.save();
  ctx.translate(0, SIT_HEAD_Y - bob);
  ctx.rotate(p.tilt || 0);
  drawHead(ctx, p.head);
  ctx.restore();
}

// Rolled over for a belly rub: white tummy up, paws in the air. `kick`
// swings the back legs, `paw` waves the front ones.
function drawBelly(ctx, p) {
  const { tailAngle, kick = 0, paw = 0 } = p;
  drawTail(ctx, -12, -3.2, Math.PI - 0.08 + tailAngle, 0.9);
  // His back on the bed, the white tummy on top.
  ell(ctx, -2, -4.6, 12.6, 4.9, 0, BO.choc);
  ell(ctx, -8.4, -4.4, 4.6, 4.2, 0, BO.chocLight);
  ell(ctx, -1.4, -6.6, 9.4, 3.7, -0.03, BO.cream);
  ell(ctx, 4.6, -7.2, 4.2, 3.6, 0, BO.cream);
  // Back legs, kicking.
  for (const [bx, a] of [[-9.4, -0.5 + kick * 0.45], [-6.2, 0.1 - kick * 0.45]]) {
    ctx.save();
    ctx.translate(bx, -7.4);
    ctx.rotate(a);
    ctx.fillStyle = BO.choc;
    rrect(ctx, -1.7, -6.2, 3.4, 7, 1.7);
    ctx.fill();
    ell(ctx, 0, -6.4, 1.9, 1.7, 0, BO.cream);
    ctx.restore();
  }
  // Front paws, curled over his chest.
  for (const [bx, a] of [[3.2, -0.25 + paw * 0.3], [6.6, 0.35 - paw * 0.3]]) {
    ctx.save();
    ctx.translate(bx, -8.6);
    ctx.rotate(a);
    ctx.fillStyle = BO.cream;
    rrect(ctx, -1.6, -5.6, 3.2, 6.4, 1.6);
    ctx.fill();
    ell(ctx, 0.5, -5.6, 1.9, 1.6, 0, BO.cream);
    ctx.restore();
  }
  // Head lolling back on the bed, turned to look at you.
  ctx.save();
  ctx.translate(11.6, -8.2);
  ctx.rotate(0.62 + (p.tilt || 0));
  drawHead(ctx, p.head);
  ctx.restore();
}

// ------------------------------------------------------------ name tag

// A bone-shaped tag with his name, floating over him after a pat.
function drawNameTag(ctx, x, y, alpha, scale, font) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.font = `800 12px ${font}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = Math.max(48, ctx.measureText(BO_NAME).width) + 14; // room for the heart
  const half = w / 2, knob = 5.4;
  const bone = (grow, fill) => {
    ctx.fillStyle = fill;
    rrect(ctx, -half - grow, -6.2 - grow, w + grow * 2, 12.4 + grow * 2, 5);
    ctx.fill();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sx * (half + 1.6), sy * 4.6, knob + grow, 0, TAU);
      ctx.fill();
    }
  };
  bone(1.5, BO.choc);
  bone(0, BO.cream);
  ctx.fillStyle = BO.choc;
  ctx.fillText(BO_NAME, -5.5, 0.8);
  heart(ctx, half - 5.5, 0.6, 8.4, '#d9575b');
  ctx.restore();
}

// ------------------------------------------------------------ Bo himself

// One Bo for the renderer. pat() starts his next reaction; draw() paints
// him for the time `now` (milliseconds, from performance.now()).
export function createBo() {
  let act = null; // the reaction playing: { kind, t0 }
  let pats = 0; // pats this visit, to step through the reactions
  let watchUntil = 0; // he keeps his head up until this time
  let up = 0; // how far his head is up right now, eased frame to frame
  let lookNow = 0;
  let lastNow = 0;
  let tagAt = -1e9; // when the name tag last popped up

  // Start the next reaction. Returns its kind.
  function pat(now) {
    const kind = REACTIONS[pats % REACTIONS.length];
    pats++;
    act = { kind, t0: now };
    tagAt = now;
    return kind;
  }

  // Is this point (logical px) on him? `g` is the lobby floor line. He is a
  // thumb-sized target: at least 44 px each way, taller while he sits up.
  function hit(p, g, x = BO_SPOT.x) {
    const tall = act && act.kind !== 'belly';
    return Math.abs(p.x - x) <= 22 && p.y >= g - (tall ? 52 : 44) && p.y <= g + 8;
  }

  // o: { x, g, now, motion, hotel, carpet, festive, font, dir, bandana (the Longlight Supporter kerchief),
  //      watch (a guest is coming in or going out), watchSide (-1 left,
  //      1 right: where that guest is), scale }
  function draw(ctx, o) {
    const { x, g, now, motion = true, festive = false, dir = -1, bandana = false } = o;
    const t = motion ? now / 1000 : 0;
    const dt = Math.min(0.1, Math.max(0, (now - (lastNow || now)) / 1000));
    lastNow = now;
    const bedTop = g - 6;

    // Where he is in a reaction, if one is playing.
    let kind = null, a = 0, total = 0;
    if (act) {
      total = ACT_SECONDS[act.kind];
      a = (now - act.t0) / 1000;
      if (a >= total || a < 0) {
        act = null;
        watchUntil = now + 1600; // he watches you for a moment before settling
      } else kind = act.kind;
    }

    // Left to himself he sleeps; now and then he lifts his head, looks
    // about and yawns, and he watches whenever a guest comes in.
    // (With Motion off he sleeps on, and only a pat gets him up.)
    if (o.watch && motion) watchUntil = Math.max(watchUntil, now + 1800);
    const cycle = 21, phase = t % cycle, turn = Math.floor(t / cycle);
    const stirring = motion && phase > 15.5 && phase < 19.2 && turn % 3 !== 2;
    const yawning = stirring && turn % 3 === 1 && phase > 16.4 && phase < 17.5;
    const wantUp = now < watchUntil || stirring ? 1 : 0;
    const greeting = !!o.watch && motion; // a guest is coming in or going out
    const wantLook = now < watchUntil && o.watch ? (o.watchSide || 0) : stirring && !yawning ? Math.sin(phase * 1.7) : 0;
    if (motion) {
      up += (wantUp - up) * (1 - Math.exp(-dt * (wantUp ? 12 : 5)));
      lookNow += (wantLook - lookNow) * (1 - Math.exp(-dt * 6));
    } else {
      up = now < watchUntil ? 1 : 0;
      lookNow = 0;
    }
    if (Math.abs(wantUp - up) < 0.004) up = wantUp;
    const awake = up > 0.55;
    // Blink while he watches; a sleeping ear flicks now and then.
    const blink = motion && awake && (t * 0.37) % 1 > 0.955;
    const flick = motion && !awake && (t / 6.3) % 1 > 0.965 ? (Math.floor(t / 6.3) % 2 ? 1 : -1) : 0;
    const breathe = motion && !kind ? Math.sin(t * 1.7) * (1 - up * 0.6) * 0.55 : 0;

    // Everything below is drawn a little larger than life, about the
    // point where his bed meets the floor.
    const size = o.scale || 1;
    ctx.save();
    ctx.translate(x, g);
    ctx.scale(size, size);
    ctx.translate(-x, -g);
    drawBed(ctx, BED_OF[o.hotel] || 'cushion', x, g, o.carpet || '#b5584b');

    ctx.save();
    ctx.translate(x, bedTop);
    ctx.scale(dir, 1);
    const look = lookNow * dir; // which way that is once he is flipped
    const wagFast = motion ? Math.sin(t * 24) : 0.4;
    if (kind === 'wag' || kind === 'hop') {
      // Pop up with a little squash, hold, then settle back down.
      const rise = Math.min(1, a / 0.16), fall = clamp01((total - a) / 0.22);
      const k = motion ? Math.min(rise, fall) : 1;
      const squash = motion ? 1 + Math.sin(Math.min(1, a / 0.3) * Math.PI) * 0.1 : 1;
      let hop = 0;
      if (kind === 'hop' && motion) {
        // Three small bounces, each a little lower.
        const u = clamp01((a - 0.18) / 1.5) * 3;
        hop = u < 3 ? Math.abs(Math.sin(u * Math.PI)) * (5.2 - Math.floor(u) * 1.2) : 0;
      }
      ctx.translate(0, -hop);
      ctx.scale(lerp(1.12, 1, k) * (2 - squash), lerp(0.55, 1, k) * squash);
      drawSitting(ctx, {
        tailAngle: 0.25 * wagFast,
        bob: motion ? Math.abs(Math.sin(t * 12)) * 0.5 : 0,
        tilt: kind === 'wag' && motion ? Math.sin(a * 2.6) * 0.16 : 0,
        head: { earUp: kind === 'hop' && hop > 1 ? 0.75 : 1, eyes: kind === 'hop' && hop > 2.5 ? 'happy' : 'open', mouth: 'open', hat: festive, bandana },
      });
    } else if (kind === 'belly') {
      const k = motion ? Math.min(1, a / 0.2, (total - a) / 0.25) : 1;
      ctx.scale(1, lerp(0.7, 1, clamp01(k)));
      drawBelly(ctx, {
        tailAngle: 0.14 * wagFast + 0.1,
        kick: motion ? Math.sin(t * 13) : 0.3,
        paw: motion ? Math.sin(t * 9 + 1) : 0.2,
        tilt: motion ? Math.sin(t * 4) * 0.06 : 0,
        head: { earUp: 0.25, eyes: 'happy', mouth: 'open', hat: festive, bandana },
      });
    } else {
      // Tail: still while he sleeps, wagging when he is up and watching.
      const tailAngle = up * (0.55 + 0.22 * wagFast);
      drawLying(ctx, {
        up: ease(up),
        breathe,
        tailAngle,
        head: {
          earUp: ease(up),
          eyes: awake && !blink && !yawning ? 'open' : 'closed',
          mouth: yawning ? 'yawn' : greeting && awake ? 'open' : 'smile',
          look: awake ? look : 0,
          twitch: flick * dir,
          hat: festive,
          bandana,
        },
      });
    }
    ctx.restore();

    // Dreaming: a "z" drifts up from his head while he sleeps.
    if (motion && !kind && up < 0.2) {
      const u = (t / 2.8) % 1;
      if (u < 0.75) {
        ctx.save();
        ctx.globalAlpha = 0.55 * Math.sin((u / 0.75) * Math.PI);
        ctx.fillStyle = '#4e3d31';
        ctx.font = `italic 700 ${8 + u * 4}px ${o.font || 'Georgia, serif'}`;
        ctx.textAlign = 'center';
        ctx.fillText('z', x + dir * (9 + u * 5), bedTop - 16 - u * 13);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // His name on a bone, for a couple of seconds after a pat. Drawn on its
  // own (after the hearts) so nothing floats across his name.
  function drawTag(ctx, o) {
    const { x, g, now, motion = true } = o;
    const ta = (now - tagAt) / 1000;
    if (ta < 0 || ta >= TAG_SECONDS) return;
    const size = o.scale || 1;
    const pop = motion ? Math.min(1, ta / 0.14) : 1;
    const s = motion ? 0.6 + 0.4 * pop + Math.sin(Math.min(1, ta / 0.32) * Math.PI) * 0.12 : 1;
    const lift = motion ? ease(ta / TAG_SECONDS) * 5 : 0;
    drawNameTag(ctx, x, g - (57 + lift) * size, Math.min(1, pop, (TAG_SECONDS - ta) / 0.35), s * size, o.font || 'Georgia, serif');
  }

  return { pat, hit, draw, drawTag };
}

// His picture for the guest book: sitting up on the Starlite's cushion,
// happy, filling a w x h box whose floor line is `g`.
export function drawBoPortrait(ctx, cx, g, scale = 1.9, bandana = false) {
  ctx.save();
  ctx.translate(cx, g);
  ctx.scale(scale, scale);
  drawBed(ctx, 'cushion', 0, 0, '#b5584b');
  ctx.translate(0, -6);
  drawSitting(ctx, { tailAngle: 0.1, head: { earUp: 1, eyes: 'open', mouth: 'open', bandana } });
  ctx.restore();
}

// ------------------------------------------------------------ Bo as SVG

// The title picture (js/story.js) is SVG, not canvas. So that he is the
// same dog there, this little pen stands in for a canvas and writes SVG
// shapes instead: the drawing code above runs unchanged.
// make(tag, attrs, parent) creates one SVG element (story.js's `el`).
function svgPen(make, parent) {
  let m = [1, 0, 0, 1, 0, 0]; // the current transform, as SVG's matrix(a b c d e f)
  const saved = [];
  let d = ''; // the path being built
  let at = [0, 0]; // the last point, for arcTo
  const n = (v) => Math.round(v * 100) / 100;
  const times = (a, b) => [
    a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
  ];
  const where = () => `matrix(${m.map((v) => Math.round(v * 1000) / 1000).join(' ')})`;
  const pen = {
    fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'butt', globalAlpha: 1,
    save() { saved.push(m); },
    restore() { m = saved.pop() || m; },
    translate(x, y) { m = times(m, [1, 0, 0, 1, x, y]); },
    rotate(r) { const c = Math.cos(r), sn = Math.sin(r); m = times(m, [c, sn, -sn, c, 0, 0]); },
    scale(x, y) { m = times(m, [x, 0, 0, y, 0, 0]); },
    beginPath() { d = ''; },
    closePath() { d += 'Z'; },
    moveTo(x, y) { d += `M${n(x)} ${n(y)}`; at = [x, y]; },
    lineTo(x, y) { d += `L${n(x)} ${n(y)}`; at = [x, y]; },
    quadraticCurveTo(cx, cy, x, y) { d += `Q${n(cx)} ${n(cy)} ${n(x)} ${n(y)}`; at = [x, y]; },
    bezierCurveTo(ax, ay, bx, by, x, y) { d += `C${n(ax)} ${n(ay)} ${n(bx)} ${n(by)} ${n(x)} ${n(y)}`; at = [x, y]; },
    // A rounded corner at (x1, y1) on the way to (x2, y2), as canvas does it.
    arcTo(x1, y1, x2, y2, r) {
      const ux = at[0] - x1, uy = at[1] - y1, vx = x2 - x1, vy = y2 - y1;
      const ul = Math.hypot(ux, uy), vl = Math.hypot(vx, vy);
      if (!r || ul < 1e-6 || vl < 1e-6) return pen.lineTo(x1, y1);
      const cos = (ux * vx + uy * vy) / (ul * vl);
      const t = r / Math.tan(Math.acos(Math.max(-1, Math.min(1, cos))) / 2);
      const sx = x1 + (ux / ul) * t, sy = y1 + (uy / ul) * t;
      const ex = x1 + (vx / vl) * t, ey = y1 + (vy / vl) * t;
      const turn = -ux * vy + uy * vx > 0 ? 1 : 0;
      d += `${d ? 'L' : 'M'}${n(sx)} ${n(sy)}A${n(r)} ${n(r)} 0 0 ${turn} ${n(ex)} ${n(ey)}`;
      at = [ex, ey];
    },
    // Whole ellipses and circles only (all the drawing above uses).
    ellipse(x, y, rx, ry, rot = 0) {
      const c = Math.cos(rot) * rx, sn = Math.sin(rot) * rx, deg = n((rot * 180) / Math.PI);
      d += `M${n(x + c)} ${n(y + sn)}A${n(rx)} ${n(ry)} ${deg} 1 0 ${n(x - c)} ${n(y - sn)}A${n(rx)} ${n(ry)} ${deg} 1 0 ${n(x + c)} ${n(y + sn)}Z`;
    },
    arc(x, y, r) { pen.ellipse(x, y, r, r, 0); },
    fill() { if (d) make('path', { d, fill: pen.fillStyle, transform: where() }, parent); },
    stroke() { if (d) make('path', { d, fill: 'none', stroke: pen.strokeStyle, 'stroke-width': pen.lineWidth, 'stroke-linecap': pen.lineCap, transform: where() }, parent); },
  };
  return pen;
}

// Bo sitting up, as SVG, with his paws at (x, y). With motion his tail
// wags and his head tips gently from side to side.
// make(tag, attrs, parent) creates one SVG element and returns it.
export function drawBoSvg(make, parent, x, y, scale = 1, { dir = 1, motion = true, bandana = false } = {}) {
  const g = make('g', { transform: `translate(${x} ${y}) scale(${dir * scale} ${scale})` }, parent);
  make('ellipse', { cx: 0, cy: 0.6, rx: 11.5, ry: 2.2, fill: 'rgba(60,40,30,0.2)' }, g);
  const tail = make('g', {}, g);
  drawTail(svgPen(make, tail), SIT_TAIL.x, SIT_TAIL.y, SIT_TAIL.angle, SIT_TAIL.len);
  if (motion) make('animateTransform', { attributeName: 'transform', type: 'rotate', values: `-13 ${SIT_TAIL.x} ${SIT_TAIL.y};13 ${SIT_TAIL.x} ${SIT_TAIL.y};-13 ${SIT_TAIL.x} ${SIT_TAIL.y}`, dur: '0.5s', repeatCount: 'indefinite' }, tail);
  drawSitting(svgPen(make, g), { tail: false, head: false });
  const neck = make('g', { transform: `translate(0 ${SIT_HEAD_Y})` }, g);
  const head = make('g', {}, neck);
  drawHead(svgPen(make, head), { earUp: 1, eyes: 'open', mouth: 'open', bandana });
  if (motion) make('animateTransform', { attributeName: 'transform', type: 'rotate', values: '-6;7;-6', dur: '3.4s', calcMode: 'spline', keySplines: '0.45 0 0.55 1;0.45 0 0.55 1', repeatCount: 'indefinite' }, head);
  return g;
}
