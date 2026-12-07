// The looks of the guests who came with hotels 6 to 10 (the Sandpiper, the
// Red Mesa, Ravenmoor, Cedar Hollow and the Snowglass), plus some of their
// guests of honour. Added
// December 2026, at Kelbo's request, so every guest type has a look of its
// own instead of the plain figure.
//
// render.js draws every guest the same way (legs, arms, body in the party
// colour, round head, face) and asks this table for the extras. The body
// always stays in the party colour, because that is what the player matches
// to a door: a look only adds clothes, hats and things to carry around it.
//
// Each entry may give:
//   trousers, shoes   colours for the legs and feet (shoes 'skin' = bare feet)
//   shorts            the trousers stop at the knee and show skin below
//   pyjamas           thin stripes down the trousers
//   sleeves           a colour for the arms instead of the party colour's shade
//   skin, hair        (skin, hair) => colours, to change the guest's own
//   alpha, float      a see-through guest who floats (the castle ghost)
//   back(ctx, P)      drawn behind the arms and body (boards, tubes, tails)
//   front(ctx, P)     drawn over the body (straps, vests, things in hand)
//   face(ctx, P)      drawn on the head before the eyes and mouth (tan
//                     lines, beards), so the face still shows the mood
//   head(ctx, P)      drawn last, over the head (hats, helmets, a pet owl)
// P = { hy (head centre y), bob, col (party colour), role (place in the
// party, 0 = first), kid (a small guest), phase, motion, skin, hair, C (the
// hotel's colours), shade (colour mixer) }. Everything is in the guest's
// own coordinates: feet at (0, 0), head about 52 px up, facing the player.

const GOLD = '#d6a441';
const STEEL = '#a9aeb3';
const STEEL_DARK = '#7f858b';

function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function dot(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}
function line(ctx, colour, width, pts) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.stroke();
}
// Mix two #rrggbb colours: u = 0 gives a, 1 gives b.
function mix(a, b, u) {
  const A = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const B = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * u).toString(16).padStart(2, '0')).join('');
}

// A small round-cornered strap from one point to another (bag and case straps).
function strap(ctx, colour, x0, y0, x1, y1, w = 2.2) {
  line(ctx, colour, w, [x0, y0, x1, y1]);
}

// ------------------------------------------------------------ the Sandpiper

// Sunburnt tourist: pink from the sun, with pale "sunglasses" patches where
// the glasses were (the glasses now pushed up on the head), white sunscreen
// on the nose, a striped beach towel over one shoulder, shorts and flip-flops.
const sunburnt = {
  trousers: '#e8c25a',
  shorts: true,
  shoes: '#4f8fa0',
  skin: (skin) => mix(skin, '#e8705a', 0.42),
  face(ctx, P) {
    // The tan lines keep the guest's own skin colour.
    ctx.fillStyle = P.ownSkin;
    rr(ctx, -9, P.hy - 2.5, 8, 6, 3);
    ctx.fill();
    rr(ctx, 1, P.hy - 2.5, 8, 6, 3);
    ctx.fill();
    ctx.fillRect(-2, P.hy - 1.5, 4, 2);
    // Sunscreen down the nose.
    ctx.fillStyle = '#fbf6ea';
    rr(ctx, -1.4, P.hy + 0.5, 2.8, 4.5, 1.4);
    ctx.fill();
  },
  front(ctx, P) {
    // A beach towel over the left shoulder, hanging down the front.
    const b = P.bob;
    const stripes = ['#e07a5f', '#fbf6ea', '#4f8fa0', '#fbf6ea'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = stripes[i % 4];
      ctx.fillRect(-10, -41 + i * 4.4 + b, 7, 4.4);
    }
    ctx.fillStyle = '#fbf6ea';
    for (const fx of [-9.5, -7.2, -4.9]) ctx.fillRect(fx, -14.6 + b, 1, 2.6);
  },
  head(ctx, P) {
    // Sunglasses pushed up on the head.
    const y = P.hy - 9;
    ctx.fillStyle = '#2d2622';
    rr(ctx, -9, y - 2.5, 7.5, 5, 2.4);
    ctx.fill();
    rr(ctx, 1.5, y - 2.5, 7.5, 5, 2.4);
    ctx.fill();
    ctx.fillRect(-2, y - 1.4, 4, 1.4);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(-7.5, y - 1.5, 2.5, 1.2);
    ctx.fillRect(3, y - 1.5, 2.5, 1.2);
  },
};

// Sandcastle family: the grown-ups bring a folded striped beach umbrella and
// wear sun visors; the kids wear floppy sun hats and carry a bucket and spade.
const sandcastle = {
  trousers: '#e9dcc0',
  shorts: true,
  shoes: '#d27a5a',
  back(ctx, P) {
    if (P.kid || P.role !== 0) return;
    // A folded beach umbrella over the shoulder.
    const b = P.bob;
    line(ctx, '#7a5a3e', 2, [-6, -14 + b, -22, -82 + b]);
    const cols = ['#e07a5f', '#fbf6ea'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i % 2];
      const t0 = 0.48 + i * 0.1, t1 = t0 + 0.1;
      const p = (t) => [-6 - 16 * t, -14 + b - 68 * t];
      const [ax, ay] = p(t0), [bx, by] = p(t1);
      const w0 = 2 + (1 - Math.abs(t0 - 0.72) * 3.2) * 3.4, w1 = 2 + (1 - Math.abs(t1 - 0.72) * 3.2) * 3.4;
      ctx.beginPath();
      ctx.moveTo(ax - w0, ay);
      ctx.lineTo(bx - w1, by);
      ctx.lineTo(bx + w1, by);
      ctx.lineTo(ax + w0, ay);
      ctx.closePath();
      ctx.fill();
    }
  },
  front(ctx, P) {
    if (!P.kid) return;
    // A sand bucket in hand (with a spade sticking out).
    const b = P.bob;
    line(ctx, '#c9a35a', 2, [15, -27 + b, 13, -11 + b]);
    ctx.fillStyle = '#c9a35a';
    rr(ctx, 10.5, -31 + b, 7, 5, 1.5);
    ctx.fill();
    ctx.fillStyle = P.role % 2 ? '#e07a5f' : '#e8c25a';
    ctx.beginPath();
    ctx.moveTo(8, -18 + b);
    ctx.lineTo(20, -18 + b);
    ctx.lineTo(18.5, -7 + b);
    ctx.lineTo(9.5, -7 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(8.6, -17.5 + b, 10.8, 2);
    ctx.strokeStyle = 'rgba(78,61,49,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(14, -18 + b, 6, Math.PI, 0);
    ctx.stroke();
  },
  head(ctx, P) {
    if (P.kid) {
      // A floppy sun hat.
      ctx.fillStyle = P.role % 2 ? '#e8c25a' : '#f3ead8';
      ctx.beginPath();
      ctx.moveTo(-15, P.hy - 3);
      ctx.quadraticCurveTo(0, P.hy - 9, 15, P.hy - 3);
      ctx.lineTo(10, P.hy - 8);
      ctx.lineTo(-10, P.hy - 8);
      ctx.closePath();
      ctx.fill();
      rr(ctx, -10, P.hy - 19, 20, 12, 6);
      ctx.fill();
      ctx.fillStyle = '#e07a5f';
      ctx.fillRect(-10, P.hy - 10.5, 20, 2.4);
      return;
    }
    // A sun visor: a band and a peak, hair showing on top.
    ctx.fillStyle = P.role === 0 ? '#fbf6ea' : '#e07a5f';
    rr(ctx, -12, P.hy - 9, 24, 4, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 5.5, 13, 3, 0, 0, Math.PI);
    ctx.fill();
  },
};

// Surfers: wetsuits (dark sleeves and legs round a chest panel in the party
// colour), bare feet, sun-bleached shaggy hair and a board each, standing
// upright behind them.
const surfers = {
  trousers: '#2f3a44',
  shoes: 'skin',
  sleeves: '#2f3a44',
  hair: (hair, seed) => ['#d9b56a', '#c9a35a', '#e3c27e', '#b98a4a'][(seed >> 5) % 4],
  back(ctx, P) {
    const b = P.bob;
    const side = P.role % 2 ? -1 : 1;
    ctx.save();
    ctx.translate(side * 15, -40 + b);
    ctx.rotate(side * 0.08);
    const board = P.role % 2 ? '#f3ead8' : '#f0c76a';
    ctx.fillStyle = board;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7.5, 39, 0, 0, Math.PI * 2);
    ctx.fill();
    // A stripe in the party colour, and the fin at the tail.
    ctx.fillStyle = P.shade(P.col, 0.1);
    ctx.fillRect(-7.5, -6, 15, 4);
    ctx.fillStyle = P.shade(P.col, -0.15);
    ctx.fillRect(-0.8, -36, 1.6, 66);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(-3, -14, 1.6, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  front(ctx, P) {
    // The wetsuit's dark sides and collar, and a zip cord down the back
    // (seen over the shoulder).
    const b = P.bob;
    ctx.fillStyle = '#2f3a44';
    rr(ctx, -12, -40 + b, 4, 29, 2);
    ctx.fill();
    rr(ctx, 8, -40 + b, 4, 29, 2);
    ctx.fill();
    rr(ctx, -8, -41 + b, 16, 4, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,250,240,0.55)';
    ctx.fillRect(-7, -22 + b, 14, 1.4);
    line(ctx, '#f0c76a', 1.2, [6, -39 + b, 9, -31 + b]);
  },
  head(ctx, P) {
    // A shaggy fringe swept to one side.
    ctx.fillStyle = P.hair;
    ctx.beginPath();
    ctx.moveTo(-12, P.hy - 3);
    ctx.quadraticCurveTo(-8, P.hy - 15, 4, P.hy - 13);
    ctx.quadraticCurveTo(11, P.hy - 11, 12.5, P.hy - 2);
    ctx.quadraticCurveTo(8, P.hy - 8, 2, P.hy - 6);
    ctx.quadraticCurveTo(-5, P.hy - 7, -12, P.hy - 3);
    ctx.fill();
    for (const [x, y, r] of [[-6, P.hy - 12, 3.2], [5, P.hy - 12.5, 3]]) dot(ctx, x, y, r, P.hair);
  },
};

// Ida Wren, the Sandpiper's guest of honour: forty summers a lifeguard.
// Silver hair, a white visor, sunscreen on the nose, a whistle on a red cord
// and a red rescue float under her arm.
const ida = {
  trousers: '#c2453d',
  shorts: true,
  shoes: '#fbf6ea',
  hair: () => '#dcd6cc',
  face(ctx, P) {
    ctx.fillStyle = '#fbf6ea';
    rr(ctx, -1.4, P.hy + 0.5, 2.8, 4.5, 1.4);
    ctx.fill();
  },
  front(ctx, P) {
    const b = P.bob;
    // The whistle on its cord.
    ctx.strokeStyle = '#c2453d';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-6, -40 + b);
    ctx.quadraticCurveTo(-3, -30 + b, 0, -28 + b);
    ctx.quadraticCurveTo(3, -30 + b, 6, -40 + b);
    ctx.stroke();
    ctx.fillStyle = '#d8dadc';
    rr(ctx, -2.5, -29 + b, 6, 4, 2);
    ctx.fill();
    dot(ctx, -1, -27 + b, 1.2, '#9aa0a6');
    // The rescue float under the right arm.
    ctx.save();
    ctx.translate(17, -24 + b);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#d9533f';
    rr(ctx, -12, -4, 24, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#fbf6ea';
    ctx.fillRect(-5, -4, 1.5, 8);
    ctx.fillRect(4, -4, 1.5, 8);
    ctx.restore();
  },
  head(ctx, P) {
    // A neat bun and a white visor with a red band.
    dot(ctx, 0, P.hy - 13, 4.4, '#dcd6cc');
    ctx.fillStyle = '#fbf6ea';
    rr(ctx, -12, P.hy - 9, 24, 4, 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 5.5, 13, 3, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#c2453d';
    ctx.fillRect(-12, P.hy - 8, 24, 1.3);
  },
};

// ------------------------------------------------------------ the Red Mesa

// Road trippers: denim, a cooler and a map that no longer folds. The first
// wears a trucker cap and holds the map open; the second wears aviators and
// a bandana and carries the cooler.
const roadTrippers = {
  trousers: '#56698a',
  shoes: '#8a6a4a',
  front(ctx, P) {
    const b = P.bob;
    if (P.role % 2 === 0) {
      // The map, half unfolded, a red route line across it.
      ctx.save();
      ctx.translate(18, -22 + b);
      ctx.rotate(0.12);
      ctx.fillStyle = '#f3ead8';
      ctx.beginPath();
      ctx.moveTo(-8, -9);
      ctx.lineTo(0, -11);
      ctx.lineTo(8, -9);
      ctx.lineTo(8, 9);
      ctx.lineTo(0, 7);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(78,61,49,0.12)';
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, -9);
      ctx.lineTo(8, 9);
      ctx.lineTo(0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9b48f';
      ctx.fillRect(-6, -4, 5, 4);
      ctx.fillRect(2, 1, 4, 5);
      line(ctx, '#c2453d', 1.2, [-6, 5, -2, 0, 2, -2, 6, -6]);
      ctx.restore();
    } else {
      // A bandana knotted at the neck, and the cooler in the left hand.
      ctx.fillStyle = '#c2453d';
      ctx.beginPath();
      ctx.moveTo(-8, -41 + b);
      ctx.lineTo(8, -41 + b);
      ctx.lineTo(0, -32 + b);
      ctx.closePath();
      ctx.fill();
      dot(ctx, -2, -38 + b, 0.8, '#fbf6ea');
      dot(ctx, 2.5, -37.5 + b, 0.8, '#fbf6ea');
      ctx.fillStyle = '#d9533f';
      rr(ctx, -27, -17, 16, 12, 2.5);
      ctx.fill();
      ctx.fillStyle = '#fbf6ea';
      rr(ctx, -27, -19, 16, 4.5, 2);
      ctx.fill();
      line(ctx, '#7f858b', 1.4, [-22, -19, -22, -22, -16, -22, -16, -19]);
    }
  },
  head(ctx, P) {
    if (P.role % 2 === 0) {
      // A trucker cap: a cream front, mesh back, and peak.
      ctx.fillStyle = '#8a6a4a';
      ctx.beginPath();
      ctx.arc(0, P.hy - 4, 12, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f3ead8';
      rr(ctx, -7, P.hy - 15, 14, 9, 4);
      ctx.fill();
      dot(ctx, 0, P.hy - 10.5, 2.4, '#c2453d');
      ctx.fillStyle = '#8a6a4a';
      ctx.beginPath();
      ctx.ellipse(3, P.hy - 4, 13, 3, 0, 0, Math.PI);
      ctx.fill();
    } else {
      // Aviator sunglasses.
      ctx.fillStyle = '#4a3a2e';
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * 1.5, P.hy - 1.5);
        ctx.lineTo(sx * 9, P.hy - 1.5);
        ctx.quadraticCurveTo(sx * 9, P.hy + 5, sx * 5, P.hy + 4.5);
        ctx.quadraticCurveTo(sx * 1.5, P.hy + 4, sx * 1.5, P.hy - 1.5);
        ctx.fill();
      }
      ctx.strokeStyle = GOLD;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-9.5, P.hy - 1.8);
      ctx.lineTo(9.5, P.hy - 1.8);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(-7, P.hy - 0.5, 2.5, 1.2);
      ctx.fillRect(4.5, P.hy - 0.5, 2.5, 1.2);
    }
  },
};

// Stargazers: knitted toques with a pompom, a telescope in a long case
// slung across the back of the first, and a thermos of cocoa for the second.
const stargazers = {
  trousers: '#4a4560',
  shoes: '#5c4535',
  back(ctx, P) {
    if (P.role % 2 !== 0) return;
    const b = P.bob;
    // The telescope case, diagonally behind them.
    line(ctx, '#3f4a6b', 7, [17, -12 + b, -15, -72 + b]);
    line(ctx, '#d6c7a0', 7.6, [-13.6, -69.4 + b, -15.4, -72.8 + b]);
    line(ctx, '#d6c7a0', 7.6, [16.4, -13.2 + b, 17.4, -11.4 + b]);
    line(ctx, '#56628a', 1.4, [15, -15 + b, -13, -68 + b]);
  },
  front(ctx, P) {
    const b = P.bob;
    if (P.role % 2 === 0) {
      // The case's strap across the chest, with a little star patch.
      strap(ctx, '#3f4a6b', 9, -14 + b, -8, -39 + b, 2.4);
      starShape(ctx, 4.5, -24 + b, 3, GOLD);
    } else {
      // A thermos with a red cup lid, in the right hand.
      ctx.fillStyle = '#7890ad';
      rr(ctx, 10, -24, 7, 15, 2.5);
      ctx.fill();
      ctx.fillStyle = '#c2453d';
      rr(ctx, 9.5, -27, 8, 4.5, 1.5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(11.2, -21, 1.4, 10);
    }
  },
  head(ctx, P) {
    // A knitted toque with a ribbed cuff and a pompom.
    const knit = P.role % 2 ? '#d6a441' : '#3f4a6b';
    const cuff = P.role % 2 ? '#c08f35' : '#56628a';
    ctx.fillStyle = knit;
    ctx.beginPath();
    ctx.arc(0, P.hy - 5, 12, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = cuff;
    rr(ctx, -12.5, P.hy - 8, 25, 5, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let x = -10; x <= 10; x += 3) ctx.fillRect(x, P.hy - 7.5, 1, 4);
    if (P.role % 2 === 0) starShape(ctx, 4, P.hy - 11.5, 2.4, '#f3ead8');
    dot(ctx, 0, P.hy - 18, 4.2, '#f3ead8');
  },
};
function starShape(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  ctx.closePath();
  ctx.fill();
}

// Prospector: a dusty wide-brimmed hat with a dent, a big grey beard, a red
// neckerchief, braces, worn jeans and boots, and a gold pan with a glint.
const prospector = {
  trousers: '#5d6a80',
  shoes: '#6b4a2e',
  hair: () => '#cfc8bc',
  face(ctx, P) {
    // The beard, under the mouth so the mood still shows.
    ctx.fillStyle = '#d9d3c8';
    ctx.beginPath();
    ctx.moveTo(-11.5, P.hy + 1);
    ctx.quadraticCurveTo(-11, P.hy + 15, 0, P.hy + 19);
    ctx.quadraticCurveTo(11, P.hy + 15, 11.5, P.hy + 1);
    ctx.quadraticCurveTo(7, P.hy + 9, 0, P.hy + 9);
    ctx.quadraticCurveTo(-7, P.hy + 9, -11.5, P.hy + 1);
    ctx.fill();
    // A moustache over the mouth's corners.
    ctx.beginPath();
    ctx.ellipse(-3, P.hy + 4, 4, 2, 0.15, 0, Math.PI * 2);
    ctx.ellipse(3, P.hy + 4, 4, 2, -0.15, 0, Math.PI * 2);
    ctx.fill();
  },
  front(ctx, P) {
    const b = P.bob;
    // Braces, a neckerchief and the gold pan.
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(-7, -40 + b, 2.4, 29);
    ctx.fillRect(4.6, -40 + b, 2.4, 29);
    ctx.fillStyle = '#c2453d';
    ctx.beginPath();
    ctx.moveTo(-6, -38 + b);
    ctx.lineTo(6, -38 + b);
    ctx.lineTo(0, -31 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6f5c48';
    ctx.beginPath();
    ctx.ellipse(18, -16, 9, 4.6, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#9a8468';
    ctx.beginPath();
    ctx.ellipse(18, -16.6, 6.6, 3, -0.12, 0, Math.PI * 2);
    ctx.fill();
    dot(ctx, 17, -16.8, 1.6, GOLD);
    dot(ctx, 20, -16, 1.1, GOLD);
    if (P.motion && Math.sin(P.phase * 1.7) > 0.6) starShape(ctx, 15.5, -19.5, 2.6, '#fff4cf');
  },
  head(ctx, P) {
    // A wide dusty hat with a dented crown.
    ctx.fillStyle = '#9a7a52';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 8, 18, 4.2, -0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-9, P.hy - 9);
    ctx.lineTo(-8, P.hy - 19);
    ctx.quadraticCurveTo(0, P.hy - 15, 8, P.hy - 19);
    ctx.lineTo(9, P.hy - 9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(-9, P.hy - 12.5, 18, 2.8);
    ctx.fillStyle = 'rgba(255,240,210,0.18)';
    ctx.beginPath();
    ctx.ellipse(-8, P.hy - 9, 7, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  },
};

// ------------------------------------------------------------ Ravenmoor

// Ghost hunters: cargo trousers, a satchel strap, and their kit. The first
// wears a cap with a headlamp and holds a crackling radio with a blinking
// light; the second wears a beanie and holds a torch with a soft beam.
const ghostHunters = {
  trousers: '#57564c',
  shoes: '#3f3a36',
  front(ctx, P) {
    const b = P.bob;
    strap(ctx, '#6b5a44', 8, -40 + b, -8, -15 + b, 2.4);
    ctx.fillStyle = '#7a6550';
    rr(ctx, -14, -17 + b, 9, 8, 2);
    ctx.fill();
    if (P.role % 2 === 0) {
      // The radio, antenna up, its light blinking red and green.
      ctx.fillStyle = '#3f3a36';
      rr(ctx, 11, -27, 9, 14, 2);
      ctx.fill();
      line(ctx, '#3f3a36', 1.2, [18, -27, 21, -38]);
      dot(ctx, 21, -38.5, 1.2, '#3f3a36');
      ctx.fillStyle = '#a9bfc3';
      rr(ctx, 12.5, -25, 6, 4, 1);
      ctx.fill();
      const on = !P.motion || Math.sin(P.phase * 5) > 0;
      dot(ctx, 15.5, -17.5, 1.5, on ? '#e0614f' : '#7fa287');
      ctx.fillStyle = '#5c5650';
      ctx.fillRect(12.5, -14.5, 6, 1);
    } else {
      // A torch and its soft beam, pointing down and out.
      ctx.fillStyle = 'rgba(255,240,190,0.28)';
      ctx.beginPath();
      ctx.moveTo(19, -18);
      ctx.lineTo(34, -2);
      ctx.lineTo(24, 2);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.translate(15, -20);
      ctx.rotate(-0.75);
      ctx.fillStyle = '#3f3a36';
      rr(ctx, -2.5, -2, 9, 4.5, 1.5);
      ctx.fill();
      ctx.fillStyle = '#fff1c4';
      ctx.fillRect(6, -2.2, 1.6, 5);
      ctx.restore();
    }
  },
  head(ctx, P) {
    if (P.role % 2 === 0) {
      // A cap with a headlamp strapped over it.
      ctx.fillStyle = '#4f5a4a';
      ctx.beginPath();
      ctx.arc(0, P.hy - 4, 12, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(4, P.hy - 4, 12, 2.6, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#2d2622';
      ctx.fillRect(-12, P.hy - 9, 24, 2.2);
      ctx.fillStyle = 'rgba(255,240,190,0.35)';
      ctx.beginPath();
      ctx.arc(0, P.hy - 8, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f3a36';
      rr(ctx, -3.5, P.hy - 11, 7, 5.5, 1.8);
      ctx.fill();
      dot(ctx, 0, P.hy - 8.2, 1.9, '#fff1c4');
    } else {
      // A slouchy beanie.
      ctx.fillStyle = '#6b5a7a';
      ctx.beginPath();
      ctx.moveTo(-12.5, P.hy - 4);
      ctx.quadraticCurveTo(-12, P.hy - 18, 2, P.hy - 18);
      ctx.quadraticCurveTo(12, P.hy - 17, 12.5, P.hy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a4a68';
      rr(ctx, -12.5, P.hy - 7, 25, 4, 2);
      ctx.fill();
    }
  },
};

// Night owl: striped pyjama trousers and fluffy slippers, a dressing gown
// tied with a sash, a long nightcap with a tassel, tired rings under the
// eyes, and a little owl perched on one shoulder.
const nightOwl = {
  trousers: '#e9dfcf',
  pyjamas: '#7890ad',
  shoes: '#d9c2e0',
  face(ctx, P) {
    ctx.strokeStyle = 'rgba(110,80,120,0.4)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(-4.2, P.hy + 1.5, 2.8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.moveTo(7.2 - 0.3, P.hy + 2.3);
    ctx.arc(4.2, P.hy + 1.5, 2.8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  },
  front(ctx, P) {
    const b = P.bob;
    // The gown's lapels and its sash, tied in a bow.
    const gown = P.shade(P.col, -0.2);
    ctx.fillStyle = gown;
    ctx.beginPath();
    ctx.moveTo(-8, -40 + b);
    ctx.lineTo(-1, -40 + b);
    ctx.lineTo(1, -23 + b);
    ctx.lineTo(-4, -23 + b);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -40 + b);
    ctx.lineTo(1, -40 + b);
    ctx.lineTo(1, -23 + b);
    ctx.lineTo(5, -23 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e9dfcf';
    ctx.beginPath();
    ctx.moveTo(-3, -40 + b);
    ctx.lineTo(3, -40 + b);
    ctx.lineTo(0, -33 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = P.shade(P.col, 0.3);
    ctx.fillRect(-12, -24 + b, 24, 3.4);
    ctx.beginPath();
    ctx.ellipse(-3, -22.3 + b, 3, 2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(3, -22.3 + b, 3, 2, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-1.6, -21 + b, 1.4, 6);
    ctx.fillRect(0.6, -21 + b, 1.4, 5);
  },
  head(ctx, P) {
    const hy = P.hy;
    // A long nightcap flopping over to one side, with a tassel.
    ctx.fillStyle = '#3f4a6b';
    ctx.beginPath();
    ctx.moveTo(-12, hy - 6);
    ctx.quadraticCurveTo(-6, hy - 26, 12, hy - 22);
    ctx.quadraticCurveTo(17, hy - 16, 18, hy - 9);
    ctx.quadraticCurveTo(10, hy - 15, 12, hy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3ead8';
    for (const [x, y] of [[-5, hy - 14], [3, hy - 19], [9, hy - 13]]) starShape(ctx, x, y, 1.8, '#f3ead8');
    rr(ctx, -12.5, hy - 9, 25, 4.5, 2.2);
    ctx.fill();
    dot(ctx, 18, hy - 7, 3, GOLD);
    // The little owl on the left shoulder.
    const ox = -16.5, oy = -45 + P.bob;
    const tilt = P.motion ? Math.sin(P.phase * 0.9) * 0.12 : 0;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(tilt);
    ctx.fillStyle = '#8a6a4a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 6.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-4.6, -3);
    ctx.lineTo(-4.2, -8);
    ctx.lineTo(-1.8, -4.5);
    ctx.moveTo(4.6, -3);
    ctx.lineTo(4.2, -8);
    ctx.lineTo(1.8, -4.5);
    ctx.fill();
    ctx.fillStyle = '#d9c2a0';
    ctx.beginPath();
    ctx.ellipse(0, 2.5, 3.2, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    dot(ctx, -2.1, -2.2, 2.3, '#fbf6ea');
    dot(ctx, 2.1, -2.2, 2.3, '#fbf6ea');
    dot(ctx, -2, -2, 1.1, '#2d2622');
    dot(ctx, 2, -2, 1.1, '#2d2622');
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.moveTo(-0.9, -0.6);
    ctx.lineTo(0.9, -0.6);
    ctx.lineTo(0, 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};

// Knight reenactors: grey mail sleeves and leggings, steel boots, a tabard
// in the party colour with a cream cross, and open steel helmets with a
// nose guard. The first wears a red plume; they take turns carrying a
// shield or wearing a sword.
const knights = {
  trousers: '#8f959b',
  shoes: STEEL_DARK,
  sleeves: '#8f959b',
  front(ctx, P) {
    const b = P.bob;
    // A belt and the tabard's cross.
    ctx.fillStyle = '#5c4535';
    ctx.fillRect(-12, -20 + b, 24, 2.6);
    ctx.fillStyle = GOLD;
    ctx.fillRect(-1.5, -20.3 + b, 3, 3.2);
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(-1.5, -37 + b, 3, 15);
    ctx.fillRect(-6.5, -32 + b, 13, 3);
    // Mail at the neck.
    ctx.fillStyle = STEEL;
    rr(ctx, -8, -42 + b, 16, 4, 2);
    ctx.fill();
    if (P.role % 2 === 0) {
      // A heater shield on the left arm, in the party colour with a band.
      ctx.save();
      ctx.translate(-19, -24 + b);
      ctx.fillStyle = '#f3ead8';
      ctx.beginPath();
      ctx.moveTo(-7.5, -9);
      ctx.lineTo(7.5, -9);
      ctx.lineTo(7.5, 0);
      ctx.quadraticCurveTo(6, 8, 0, 12);
      ctx.quadraticCurveTo(-6, 8, -7.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = P.shade(P.col, -0.1);
      ctx.beginPath();
      ctx.moveTo(-1.8, -9);
      ctx.lineTo(1.8, -9);
      ctx.lineTo(1.8, 11);
      ctx.lineTo(0, 12);
      ctx.lineTo(-1.8, 11);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-7.5, -4, 15, 3.4);
      ctx.restore();
    } else {
      // A sword in its scabbard at the right hip.
      ctx.save();
      ctx.translate(13, -19 + b);
      ctx.rotate(0.28);
      ctx.fillStyle = '#5c4535';
      rr(ctx, -1.8, 0, 3.6, 19, 1.5);
      ctx.fill();
      ctx.fillStyle = GOLD;
      ctx.fillRect(-4.5, -1.5, 9, 2);
      ctx.fillStyle = '#6b4a2e';
      ctx.fillRect(-1, -6, 2, 4.5);
      dot(ctx, 0, -6.8, 1.6, GOLD);
      ctx.restore();
    }
  },
  head(ctx, P) {
    const hy = P.hy;
    // An open steel helmet with a rim and a nose guard.
    ctx.fillStyle = STEEL;
    ctx.beginPath();
    ctx.arc(0, hy - 2, 12.8, Math.PI, 0);
    ctx.quadraticCurveTo(13, hy - 11, 0, hy - 17);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, hy - 3, 13, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.32)';
    ctx.beginPath();
    ctx.ellipse(-5, hy - 10, 3, 4.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = STEEL_DARK;
    rr(ctx, -13.5, hy - 5, 27, 3.4, 1.6);
    ctx.fill();
    rr(ctx, -1.2, hy - 4, 2.4, 7, 1.2);
    ctx.fill();
    // Mail hanging at the sides of the face.
    ctx.fillStyle = '#8f959b';
    rr(ctx, -13, hy - 3, 3.6, 12, 1.8);
    ctx.fill();
    rr(ctx, 9.4, hy - 3, 3.6, 12, 1.8);
    ctx.fill();
    if (P.role === 0) {
      // A red plume.
      ctx.fillStyle = '#c2453d';
      ctx.beginPath();
      ctx.moveTo(-1, hy - 15);
      ctx.quadraticCurveTo(-4, hy - 28, 8, hy - 30);
      ctx.quadraticCurveTo(4, hy - 24, 3, hy - 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = GOLD;
      rr(ctx, -2, hy - 17, 5, 3, 1);
      ctx.fill();
    }
  },
};

// Sir Percival, Ravenmoor's guest of honour: the castle ghost. Pale and a
// little see-through, floating, with a ruff collar, a plumed cavalier hat,
// a wispy tail where his legs would be and a candlestick in his hand.
const percival = {
  alpha: 0.82,
  float: true,
  tail: true,
  skin: () => '#e3ecee',
  hair: () => '#c8d6dc',
  back(ctx, P) {
    // The wispy tail, waving gently.
    const w = P.motion ? Math.sin(P.phase * 2.4) * 2.5 : 0;
    ctx.fillStyle = P.shade(P.col, 0.18);
    ctx.beginPath();
    ctx.moveTo(-11, -20);
    ctx.quadraticCurveTo(-12, -6, -6 + w, 0);
    ctx.quadraticCurveTo(-3 + w, -4, 0 + w, 1);
    ctx.quadraticCurveTo(3 + w, -3, 7 + w, 2);
    ctx.quadraticCurveTo(11, -8, 11, -20);
    ctx.closePath();
    ctx.fill();
  },
  front(ctx, P) {
    // The silver candlestick, with a flickering flame.
    ctx.fillStyle = '#c9ced2';
    rr(ctx, 13, -15, 8, 2.5, 1.2);
    ctx.fill();
    ctx.fillRect(15.8, -24, 2.4, 10);
    rr(ctx, 13.5, -25, 7, 2, 1);
    ctx.fill();
    ctx.fillStyle = '#f6efe0';
    ctx.fillRect(15.6, -31, 2.8, 6.5);
    const f = P.motion ? 1 + Math.sin(P.phase * 9) * 0.15 : 1;
    ctx.fillStyle = 'rgba(255,214,120,0.35)';
    ctx.beginPath();
    ctx.arc(17, -34, 5.5 * f, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2b544';
    ctx.beginPath();
    ctx.ellipse(17, -34, 1.8, 3.2 * f, 0, 0, Math.PI * 2);
    ctx.fill();
    dot(ctx, 17, -33.2, 0.9, '#fff4cf');
  },
  head(ctx, P) {
    const hy = P.hy;
    // The ruff under his chin: a ring of little pleats.
    for (let i = -4; i <= 4; i++) dot(ctx, i * 2.8, hy + 12.5 - Math.abs(i) * 0.5, 3, '#f6f3ec');
    ctx.fillStyle = 'rgba(140,150,165,0.55)';
    for (let i = -3.5; i <= 3.5; i += 1) ctx.fillRect(i * 2.8 - 0.4, hy + 10.5 - Math.abs(i) * 0.5, 0.8, 4);
    // A cavalier hat, brim turned up on one side, with a long cream feather.
    ctx.save();
    ctx.translate(0, hy - 9);
    ctx.rotate(-0.12);
    ctx.fillStyle = '#4a3a52';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, -8.5, -10, 17, 11, 5);
    ctx.fill();
    ctx.fillStyle = '#f3ead8';
    ctx.beginPath();
    ctx.moveTo(-6, -6);
    ctx.quadraticCurveTo(-18, -16, -20, -2);
    ctx.quadraticCurveTo(-14, -9, -6, -3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = GOLD;
    dot(ctx, -6, -4.5, 1.8, GOLD);
    ctx.restore();
  },
};

// ------------------------------------------------------------ Cedar Hollow

// Binoculars on a strap round the neck, shared by the birdwatchers and
// Hazel Fairweather.
function binoculars(ctx, b) {
  strap(ctx, '#5c4535', -7, -40 + b, 0, -27 + b, 1.2);
  strap(ctx, '#5c4535', 7, -40 + b, 0, -27 + b, 1.2);
  ctx.fillStyle = '#3f3a36';
  rr(ctx, -6, -29 + b, 5, 8, 2);
  ctx.fill();
  rr(ctx, 1, -29 + b, 5, 8, 2);
  ctx.fill();
  ctx.fillRect(-1, -27 + b, 2, 2.4);
  dot(ctx, -3.5, -21.6 + b, 1.6, '#8fb3bd');
  dot(ctx, 3.5, -21.6 + b, 1.6, '#8fb3bd');
}

// Birdwatchers: khaki, sensible boots and binoculars on a strap. The first
// wears a sage bucket hat; the second a wide sun hat with a feather, and
// carries a little field guide.
const birdwatchers = {
  trousers: '#8a7f5a',
  shoes: '#6b4a2e',
  front(ctx, P) {
    binoculars(ctx, P.bob);
    if (P.role % 2) {
      ctx.fillStyle = '#5c7fa0';
      rr(ctx, 10, -24, 9, 12, 1.5);
      ctx.fill();
      ctx.fillStyle = '#f3ead8';
      ctx.fillRect(11.5, -21, 6, 1);
      dot(ctx, 14.5, -16.5, 2, '#c96f5a');
    }
  },
  head(ctx, P) {
    if (P.role % 2 === 0) {
      ctx.fillStyle = '#9aa77a';
      ctx.beginPath();
      ctx.moveTo(-15, P.hy - 3);
      ctx.lineTo(-10, P.hy - 9);
      ctx.lineTo(10, P.hy - 9);
      ctx.lineTo(15, P.hy - 3);
      ctx.closePath();
      ctx.fill();
      rr(ctx, -10, P.hy - 18, 20, 11, 5);
      ctx.fill();
      ctx.fillStyle = '#7f8c62';
      ctx.fillRect(-10, P.hy - 10, 20, 2);
      return;
    }
    ctx.fillStyle = '#e8d6a8';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 7, 18, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, -9, P.hy - 18, 18, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#5c7fa0';
    ctx.fillRect(-9, P.hy - 10.5, 18, 2.4);
    line(ctx, '#c96f5a', 2, [7, P.hy - 11, 15, P.hy - 22]);
    line(ctx, '#f3ead8', 0.8, [8, P.hy - 12, 14, P.hy - 21]);
  },
};

// Scout troop: khaki shorts, knee socks, a yellow neckerchief with a woggle,
// a sash of badges, and a campaign hat (the first) or a green cap.
const scouts = {
  trousers: '#a89a6a',
  shorts: true,
  shoes: '#6b4a2e',
  front(ctx, P) {
    const b = P.bob;
    strap(ctx, '#5e7d5a', -8, -40 + b, 8, -13 + b, 3);
    for (const [x, y, c] of [[-3.6, -32, '#e8c25a'], [0, -26, '#c96f5a'], [3.6, -20, '#f3ead8']]) dot(ctx, x, y + b, 1.6, c);
    ctx.fillStyle = '#e8c25a';
    ctx.beginPath();
    ctx.moveTo(-8, -41 + b);
    ctx.lineTo(8, -41 + b);
    ctx.lineTo(0, -33 + b);
    ctx.closePath();
    ctx.fill();
    dot(ctx, 0, -36 + b, 1.6, '#8a6a4a');
  },
  head(ctx, P) {
    if (P.role % 2 === 0) {
      ctx.fillStyle = '#9a7a52';
      ctx.beginPath();
      ctx.ellipse(0, P.hy - 7, 17, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8, P.hy - 8);
      ctx.lineTo(-3, P.hy - 21);
      ctx.lineTo(0, P.hy - 17);
      ctx.lineTo(3, P.hy - 21);
      ctx.lineTo(8, P.hy - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6b4a2e';
      ctx.fillRect(-8, P.hy - 11, 16, 2.4);
      return;
    }
    ctx.fillStyle = '#5e7d5a';
    ctx.beginPath();
    ctx.arc(0, P.hy - 4, 12, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4, P.hy - 4, 12, 3, 0, 0, Math.PI);
    ctx.fill();
    dot(ctx, 0, P.hy - 12, 2.2, '#e8c25a');
  },
};

// Mushroom forager: a woolly cardigan look (cuffs and a scarf), a knitted
// toque in rust, wellies, and a wicker basket of mushrooms on the arm.
const forager = {
  trousers: '#6a5a4a',
  shoes: '#4f6a52',
  front(ctx, P) {
    const b = P.bob;
    ctx.fillStyle = '#b5584b';
    rr(ctx, -9, -42 + b, 18, 5, 2.5);
    ctx.fill();
    ctx.fillRect(4, -39 + b, 4, 12);
    ctx.strokeStyle = '#9a6f42';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-18, -18, 7, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#b98a56';
    ctx.beginPath();
    ctx.moveTo(-26, -18);
    ctx.lineTo(-10, -18);
    ctx.lineTo(-12, -9);
    ctx.lineTo(-24, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9a6f42';
    ctx.fillRect(-25, -15, 14, 0.9);
    ctx.fillRect(-24.5, -12, 13, 0.9);
    for (const [x, c] of [[-22, '#c96f5a'], [-17.5, '#e2c294'], [-13.5, '#c96f5a']]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, -18, 2.6, Math.PI, 0);
      ctx.fill();
      dot(ctx, x - 0.8, -19.2, 0.5, '#fbf3e6');
    }
  },
  head(ctx, P) {
    ctx.fillStyle = '#b5584b';
    ctx.beginPath();
    ctx.arc(0, P.hy - 5, 12, Math.PI, 0);
    ctx.fill();
    rr(ctx, -12.5, P.hy - 8, 25, 4.6, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let x = -10; x <= 10; x += 3) ctx.fillRect(x, P.hy - 7.5, 1, 3.6);
    dot(ctx, 0, P.hy - 17.5, 3.6, '#e2c294');
  },
};

// Hazel Fairweather, Cedar Hollow's guest of honour: fifty years a fire
// lookout. Silver hair, a ranger's flat-brimmed hat, a green jacket's
// shoulder patch, binoculars, and a walking stick she doesn't need.
const hazel = {
  trousers: '#5e6a4a',
  shoes: '#6b4a2e',
  hair: () => '#dcd6cc',
  front(ctx, P) {
    const b = P.bob;
    binoculars(ctx, b);
    ctx.fillStyle = '#e8c25a';
    rr(ctx, -12, -38 + b, 5, 6, 2);
    ctx.fill();
    line(ctx, '#8a6240', 2, [17, -26, 21, 0]);
    dot(ctx, 17, -26, 2, '#8a6240');
  },
  head(ctx, P) {
    ctx.fillStyle = '#8c6b52';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 7, 18, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-8, P.hy - 8);
    ctx.lineTo(-4, P.hy - 20);
    ctx.lineTo(0, P.hy - 16);
    ctx.lineTo(4, P.hy - 20);
    ctx.lineTo(8, P.hy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5e4a3a';
    ctx.fillRect(-8, P.hy - 11, 16, 2.4);
    dot(ctx, 5, P.hy - 10, 1.2, GOLD);
  },
};

// ------------------------------------------------------------ The Snowglass

// A knitted toque with a pompom, shared by the aurora chasers and Eli.
function toque(ctx, P, colour, band) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(0, P.hy - 5, 12.4, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = band;
  rr(ctx, -13, P.hy - 8, 26, 5, 2.4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  for (let x = -11; x <= 11; x += 3) ctx.fillRect(x, P.hy - 7.5, 1, 4);
  dot(ctx, 0, P.hy - 18, 3.8, band);
}

// Aurora chasers: snow trousers and boots, a camera with a long lens round
// the neck. The first wears a toque with a head torch; the second a hood
// with a fur ruff.
const aurora = {
  trousers: '#3f4a5c',
  shoes: '#5c4535',
  front(ctx, P) {
    const b = P.bob;
    strap(ctx, '#2f2a26', -7, -40 + b, -2, -28 + b, 1.2);
    strap(ctx, '#2f2a26', 7, -40 + b, 2, -28 + b, 1.2);
    ctx.fillStyle = '#3f3a36';
    rr(ctx, -6, -30 + b, 12, 8, 2);
    ctx.fill();
    ctx.fillStyle = '#2f2a26';
    rr(ctx, -3, -24 + b, 6, 8, 2);
    ctx.fill();
    dot(ctx, 0, -16.5 + b, 2.4, '#7fa8c8');
    dot(ctx, 3, -28 + b, 1, '#f2d27a');
  },
  head(ctx, P) {
    if (P.role % 2 === 0) {
      toque(ctx, P, '#5f7f99', '#e4f0f6');
      // The head torch on its strap, glowing.
      ctx.fillStyle = '#2f2a26';
      ctx.fillRect(-12, P.hy - 9.5, 24, 1.6);
      rr(ctx, -3.5, P.hy - 12.5, 7, 5, 1.5);
      ctx.fill();
      dot(ctx, 0, P.hy - 10, 1.8, '#fff1c4');
      return;
    }
    ctx.fillStyle = '#d8c8b0';
    ctx.beginPath();
    ctx.arc(0, P.hy - 1, 15.5, Math.PI * 1.02, Math.PI * 1.98);
    ctx.lineTo(13, P.hy - 3);
    ctx.arc(0, P.hy - 1, 12, Math.PI * 1.95, Math.PI * 1.05, true);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let a = 1.1; a < 1.95; a += 0.12) dot(ctx, Math.cos(a * Math.PI) * 14, P.hy - 1 + Math.sin(a * Math.PI) * 14, 1.2, 'rgba(255,255,255,0.4)');
  },
};

// Dog sledders: heavy trousers, mukluks, big mittens, goggles pushed up on
// a fur-trimmed hat. The first carries a coil of harness line.
const sledders = {
  trousers: '#5c5a4a',
  shoes: '#c8b49a',
  front(ctx, P) {
    const b = P.bob;
    for (const x of [-15, 15]) {
      ctx.fillStyle = '#9a4f5c';
      rr(ctx, x - 4, -24 + b, 8, 8, 3.5);
      ctx.fill();
      ctx.fillStyle = '#f3e6d6';
      ctx.fillRect(x - 4, -18 + b, 8, 1.6);
    }
    if (P.role % 2 === 0) {
      ctx.strokeStyle = '#d6a441';
      ctx.lineWidth = 1.6;
      for (const r of [6, 4.2]) {
        ctx.beginPath();
        ctx.arc(18, -12 + b, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  },
  head(ctx, P) {
    ctx.fillStyle = '#6b4a2e';
    ctx.beginPath();
    ctx.arc(0, P.hy - 5, 12.6, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#d8c8b0';
    rr(ctx, -14, P.hy - 8.5, 28, 6, 3);
    ctx.fill();
    for (const x of [-15, 15]) {
      ctx.beginPath();
      ctx.ellipse(x, P.hy + 1, 3.6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Goggles pushed up.
    ctx.fillStyle = '#3f3a36';
    rr(ctx, -9, P.hy - 15, 18, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#e8a35a';
    rr(ctx, -7.5, P.hy - 14, 6.5, 4, 2);
    ctx.fill();
    rr(ctx, 1, P.hy - 14, 6.5, 4, 2);
    ctx.fill();
  },
};

// Polar plungers: straight out of the bay. Swim shorts, bare feet, a big
// striped towel round the shoulders, a bright swim cap, and a puff of
// steam off the top.
const plungers = {
  trousers: '#3f8f94',
  shorts: true,
  shoes: 'skin',
  front(ctx, P) {
    const b = P.bob;
    ctx.fillStyle = '#fbf6ea';
    ctx.beginPath();
    ctx.moveTo(-14, -42 + b);
    ctx.quadraticCurveTo(0, -36 + b, 14, -42 + b);
    ctx.lineTo(13, -20 + b);
    ctx.lineTo(8, -20 + b);
    ctx.lineTo(6, -36 + b);
    ctx.lineTo(-6, -36 + b);
    ctx.lineTo(-8, -20 + b);
    ctx.lineTo(-13, -20 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c96f5a';
    ctx.fillRect(-12.6, -27 + b, 4.6, 2);
    ctx.fillRect(8.2, -27 + b, 4.6, 2);
    ctx.fillStyle = '#7fa8c8';
    ctx.fillRect(-12.8, -24 + b, 4.8, 1.4);
    ctx.fillRect(8, -24 + b, 4.8, 1.4);
  },
  head(ctx, P) {
    ctx.fillStyle = P.role % 2 ? '#e8c25a' : '#e07a8a';
    ctx.beginPath();
    ctx.arc(0, P.hy - 2, 12.8, Math.PI * 1.05, Math.PI * 1.95);
    ctx.lineTo(12, P.hy - 4);
    ctx.lineTo(-12, P.hy - 4);
    ctx.closePath();
    ctx.fill();
    dot(ctx, -5, P.hy - 10, 1.4, 'rgba(255,255,255,0.5)');
    // Steam.
    const t = P.motion ? P.phase : 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (const x of [-5, 4]) {
      const o = Math.sin(t * 3 + x) * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, P.hy - 17);
      ctx.quadraticCurveTo(x + 3 + o, P.hy - 21, x + o, P.hy - 25);
      ctx.stroke();
    }
  },
};

// Eli Northcott, the Snowglass's guest of honour: thirty winters carving
// the hotel out of the bay. A white beard, a blue toque, a cable-knit
// collar and his ice chisel in hand.
const eli = {
  trousers: '#4f5d6e',
  shoes: '#5c4535',
  hair: () => '#ece6dc',
  face(ctx, P) {
    ctx.fillStyle = '#ece6dc';
    ctx.beginPath();
    ctx.moveTo(-11.5, P.hy + 1);
    ctx.quadraticCurveTo(-11, P.hy + 14, 0, P.hy + 17);
    ctx.quadraticCurveTo(11, P.hy + 14, 11.5, P.hy + 1);
    ctx.quadraticCurveTo(7, P.hy + 9, 0, P.hy + 9);
    ctx.quadraticCurveTo(-7, P.hy + 9, -11.5, P.hy + 1);
    ctx.fill();
  },
  front(ctx, P) {
    const b = P.bob;
    ctx.fillStyle = '#e4dccb';
    rr(ctx, -9, -43 + b, 18, 5, 2.5);
    ctx.fill();
    line(ctx, '#8a6240', 2.4, [16, -22, 18, -8]);
    ctx.fillStyle = '#a9aeb3';
    ctx.beginPath();
    ctx.moveTo(16.4, -8.5);
    ctx.lineTo(19.6, -8.5);
    ctx.lineTo(18.6, -1);
    ctx.lineTo(17.4, -1);
    ctx.closePath();
    ctx.fill();
  },
  head(ctx, P) {
    toque(ctx, P, '#7fa8c8', '#5f7f99');
  },
};

export const GUEST_LOOKS = { sunburnt, sandcastle, surfers, ida, roadTrippers, stargazers, prospector, ghostHunters, nightOwl, knights, percival, birdwatchers, scouts, forager, hazel, aurora, sledders, plungers, eli };

// Guests of honour drawn with a look of their own rather than their type's
// (Cornelius Vane's trilby stays in render.js).
export const HONOUR_LOOKS = { boardwalk: 'ida', castle: 'percival', treetop: 'hazel', ice: 'eli' };

// Types whose last members are children (drawn small).
export const KID_TYPES = new Set(['family', 'sandcastle']);

// Shared with the River Road looks (js/guest-looks-river.js).
export { rr, dot, line, mix, strap, toque };
