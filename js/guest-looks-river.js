// The looks of Chapter 2's guests (the River Road, hotels 11 to 15: the
// Marigold Belle, the Prairie Rose, Kettle Creek, the Turntable and the
// Bellwether), and of their guests of honour, Delphine Rook among them.
// Added December 2026.
//
// Same rules as js/guest-looks.js (read its header): the body stays in the
// party colour, a look only adds clothes, hats and things to carry, and
// everything is drawn in the guest's own coordinates (feet at 0, 0; head
// centre P.hy, about 52 px up; hands near (-11, -18) and (11, -18)).
// render.js merges RIVER_LOOKS into GUEST_LOOKS and RIVER_HONOUR_LOOKS into
// HONOUR_LOOKS.

import { rr, dot, line, mix, strap, toque } from './guest-looks.js';

const GOLD = '#d6a441';
const EMERALD = '#2f7d5b';

// A peaked cap: a crown and a short brim to one side of the face.
function cap(ctx, P, colour, brim, tilt = 1) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(0, P.hy - 4, 12.2, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = brim || colour;
  ctx.beginPath();
  ctx.ellipse(tilt * 6, P.hy - 4, 11, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Two panels down the sides of the body (vests, jackets, robes), leaving
// the party colour showing down the middle.
function sides(ctx, P, colour, inset = 4, top = -40, bottom = -12) {
  const b = P.bob;
  ctx.fillStyle = colour;
  rr(ctx, -12.5, top + b, 12.5 - inset, bottom - top, 4);
  ctx.fill();
  rr(ctx, inset, top + b, 12.5 - inset, bottom - top, 4);
  ctx.fill();
}

// ---------------------------------------------------- the Marigold Belle

// Canoe trippers: an orange life jacket, quick-dry shorts, river sandals,
// a bucket hat, and a paddle over the shoulder.
const canoeists = {
  trousers: '#7a7a5e',
  shorts: true,
  shoes: '#3f4a52',
  back(ctx, P) {
    const b = P.bob;
    const s = P.role % 2 ? -1 : 1;
    line(ctx, '#b98a5a', 2.2, [s * 6, -12 + b, s * 18, -78 + b]);
    ctx.fillStyle = '#c9985e';
    ctx.beginPath();
    ctx.ellipse(s * 19.5, -84 + b, 4.2, 10, s * 0.17, 0, Math.PI * 2);
    ctx.fill();
  },
  front(ctx, P) {
    const b = P.bob;
    sides(ctx, P, '#ec7a32', 3.5, -41, -16);
    ctx.fillStyle = '#c9612a';
    for (const x of [-11, 4.5]) for (const y of [-34, -27]) ctx.fillRect(x, y + b, 6.5, 1.4);
    ctx.fillStyle = '#2f2a26';
    for (const y of [-31, -22]) rr(ctx, -4, y + b, 8, 2.4, 1), ctx.fill();
  },
  head(ctx, P) {
    ctx.fillStyle = P.role % 2 ? '#c9b48f' : '#6f8f7a';
    rr(ctx, -10, P.hy - 18, 20, 11, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 7, 15, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(-10, P.hy - 10, 20, 2);
  },
};

// Showboat players: a straw boater and a red bow tie, striped trousers and
// spats; every other one has a feather boa and a feather in the hair.
const showboat = {
  trousers: '#f1e6cf',
  pyjamas: '#b9483e',
  shoes: '#2d2622',
  front(ctx, P) {
    const b = P.bob;
    if (P.role % 2) {
      // A feather boa looped round the neck.
      // Across the shoulders, then hanging down the right-hand side.
      const pts = [[-9, -41], [-4.5, -40], [0, -39.5], [4.5, -40], [9, -41], [8.5, -35], [8, -29], [8.5, -23]];
      pts.forEach(([x, y], i) => dot(ctx, x, y + b, 3.2, i % 2 ? '#e88aa8' : '#f2a8be'));
      return;
    }
    ctx.fillStyle = '#c94b3d';
    ctx.beginPath();
    ctx.moveTo(-6, -42 + b);
    ctx.lineTo(0, -39 + b);
    ctx.lineTo(-6, -36 + b);
    ctx.closePath();
    ctx.moveTo(6, -42 + b);
    ctx.lineTo(0, -39 + b);
    ctx.lineTo(6, -36 + b);
    ctx.closePath();
    ctx.fill();
    dot(ctx, 0, -39 + b, 1.6, '#a83a30');
    // A cane in hand.
    line(ctx, '#2d2622', 1.8, [15, -1, 13, -22 + b]);
    ctx.strokeStyle = '#2d2622';
    ctx.beginPath();
    ctx.arc(10.5, -22 + b, 2.6, Math.PI, 0);
    ctx.stroke();
  },
  head(ctx, P) {
    if (P.role % 2) {
      // A sequinned band with a tall feather.
      ctx.fillStyle = GOLD;
      rr(ctx, -12, P.hy - 9, 24, 3, 1.5);
      ctx.fill();
      ctx.fillStyle = '#e88aa8';
      ctx.beginPath();
      ctx.ellipse(8, P.hy - 18, 2.6, 9, 0.35, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = '#e9cf8a';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 8, 16, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, -9.5, P.hy - 17, 19, 9, 2);
    ctx.fill();
    ctx.fillStyle = '#c94b3d';
    ctx.fillRect(-9.5, P.hy - 12, 19, 3);
  },
};

// Catfish anglers: green chest waders with their straps, a bucket hat with
// a lure on it, a rod over the shoulder, and the first one holding up a
// whiskery catfish.
const catfish = {
  trousers: '#4f6347',
  shoes: '#4f6347',
  back(ctx, P) {
    if (P.role !== 1) return;
    const b = P.bob;
    line(ctx, '#6b4a2e', 1.8, [-8, -18 + b, -20, -86 + b]);
    ctx.strokeStyle = 'rgba(240,240,240,0.7)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.moveTo(-20, -86 + b);
    ctx.quadraticCurveTo(-28, -60 + b, -24, -44 + b);
    ctx.stroke();
    dot(ctx, -24, -43 + b, 1.8, '#c94b3d');
  },
  front(ctx, P) {
    const b = P.bob;
    // The waders' bib and straps.
    ctx.fillStyle = '#4f6347';
    rr(ctx, -11, -28 + b, 22, 17, 4);
    ctx.fill();
    strap(ctx, '#3e4f38', -8, -40 + b, -7, -28 + b, 2);
    strap(ctx, '#3e4f38', 8, -40 + b, 7, -28 + b, 2);
    if (P.role !== 0) return;
    // The catfish, held up by the gill.
    ctx.fillStyle = '#8a7f62';
    ctx.beginPath();
    ctx.ellipse(16, -16 + b, 4, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(16, -6 + b);
    ctx.lineTo(12, -1 + b);
    ctx.lineTo(20, -1 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9bf9e';
    ctx.beginPath();
    ctx.ellipse(16.6, -15 + b, 1.8, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    line(ctx, '#5c5340', 0.7, [13.5, -24 + b, 9.5, -21 + b]);
    line(ctx, '#5c5340', 0.7, [18.5, -24 + b, 22.5, -21 + b]);
    dot(ctx, 14.5, -23 + b, 0.8, '#2d2622');
    dot(ctx, 17.5, -23 + b, 0.8, '#2d2622');
  },
  head(ctx, P) {
    ctx.fillStyle = '#9a8f62';
    rr(ctx, -10, P.hy - 18, 20, 11, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 7, 15, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // A lure hooked in the band.
    dot(ctx, 5, P.hy - 11, 1.8, '#e8c25a');
    dot(ctx, 7, P.hy - 11, 1.2, '#c94b3d');
  },
};

// ------------------------------------------------------ the Prairie Rose

// Harvest crew: denim overalls, a straw hat, a stalk of wheat in the mouth,
// and a red bandana on every other one.
const harvest = {
  trousers: '#4f6e8c',
  shoes: '#6b4a2e',
  face(ctx, P) {
    if (P.role % 2) return;
    line(ctx, '#d8b65a', 1, [3, P.hy + 6, 11, P.hy + 3]);
    line(ctx, '#d8b65a', 1.6, [11, P.hy + 3, 13.5, P.hy + 2]);
  },
  front(ctx, P) {
    const b = P.bob;
    ctx.fillStyle = '#4f6e8c';
    rr(ctx, -8, -32 + b, 16, 21, 3);
    ctx.fill();
    strap(ctx, '#3f5a75', -7, -40 + b, -6, -31 + b, 2.2);
    strap(ctx, '#3f5a75', 7, -40 + b, 6, -31 + b, 2.2);
    for (const x of [-6, 6]) dot(ctx, x, -31 + b, 1.2, GOLD);
    ctx.fillStyle = '#3f5a75';
    rr(ctx, -4, -27 + b, 8, 6, 1.5);
    ctx.fill();
    if (P.role % 2) {
      ctx.fillStyle = '#c94b3d';
      ctx.beginPath();
      ctx.moveTo(-9, -42 + b);
      ctx.lineTo(9, -42 + b);
      ctx.lineTo(0, -34 + b);
      ctx.closePath();
      ctx.fill();
      for (const [x, y] of [[-4, -40], [3, -40], [0, -37]]) dot(ctx, x, y + b, 0.7, '#fbf6ea');
    }
  },
  head(ctx, P) {
    ctx.fillStyle = '#e9cf8a';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 7, 17, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, -9, P.hy - 18, 18, 11, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,120,60,0.35)';
    for (let x = -14; x <= 14; x += 4) ctx.fillRect(x, P.hy - 8, 1, 2);
    ctx.fillStyle = '#a8552f';
    ctx.fillRect(-9, P.hy - 11, 18, 2.4);
  },
};

// Curling team: matching team toques, gripper shoes, a broom each over the
// shoulder, and the skip (the first) with a curling stone in hand.
const curlers = {
  trousers: '#2f2a2e',
  shoes: '#2d2622',
  back(ctx, P) {
    if (P.role === 0) return;
    const b = P.bob;
    const s = P.role % 2 ? 1 : -1;
    line(ctx, '#2d2622', 2, [s * 5, -14 + b, s * 16, -74 + b]);
    ctx.fillStyle = P.role % 2 ? '#c94b3d' : '#3f6f9f';
    ctx.save();
    ctx.translate(s * 17, -78 + b);
    ctx.rotate(s * 0.18);
    rr(ctx, -7, -3, 14, 7, 3);
    ctx.fill();
    ctx.restore();
  },
  front(ctx, P) {
    if (P.role !== 0) return;
    const b = P.bob;
    ctx.fillStyle = '#8c8f94';
    ctx.beginPath();
    ctx.ellipse(16, -9 + b, 7.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6f7378';
    ctx.fillRect(8.5, -10 + b, 15, 2);
    ctx.fillStyle = '#c94b3d';
    rr(ctx, 13, -18 + b, 6, 5, 2);
    ctx.fill();
    ctx.fillRect(15, -16 + b, 6, 2);
  },
  head(ctx, P) {
    toque(ctx, P, '#c94b3d', '#f3ead8');
  },
};

// Storm chasers: a yellow rain jacket's hood up (the second wears a cap on
// backwards), and a tablet showing the radar; the second holds up a little
// wind gauge whose cups spin.
const stormChasers = {
  trousers: '#3f4652',
  shoes: '#6b4a2e',
  sleeves: '#e8c25a',
  front(ctx, P) {
    const b = P.bob;
    sides(ctx, P, '#e8c25a', 4, -41, -12);
    if (P.role % 2) {
      line(ctx, '#5c5340', 1.6, [13, -18 + b, 14, -34 + b]);
      const t = P.motion ? P.phase * 9 : 0;
      for (let i = 0; i < 3; i++) {
        const a = t + i * 2.09;
        dot(ctx, 14 + Math.cos(a) * 5, -35 + b + Math.sin(a) * 1.2, 1.8, '#a9aeb3');
      }
      return;
    }
    ctx.fillStyle = '#2d2622';
    rr(ctx, 5, -28 + b, 12, 14, 2);
    ctx.fill();
    ctx.fillStyle = '#3f5a6e';
    ctx.fillRect(6.2, -26.8 + b, 9.6, 11.6);
    ctx.fillStyle = '#7fbf6a';
    ctx.beginPath();
    ctx.ellipse(10, -22 + b, 3.6, 2.6, 0.5, 0, Math.PI * 2);
    ctx.fill();
    dot(ctx, 11, -21.4 + b, 1.5, '#e8c25a');
    dot(ctx, 11.3, -21 + b, 0.8, '#c94b3d');
  },
  head(ctx, P) {
    if (P.role % 2) {
      cap(ctx, P, '#3f4652', '#3f4652', -1);
      return;
    }
    ctx.fillStyle = '#e8c25a';
    ctx.beginPath();
    ctx.arc(0, P.hy - 1, 15, Math.PI * 0.95, Math.PI * 2.05);
    ctx.lineTo(13, P.hy + 10);
    ctx.lineTo(11, P.hy + 10);
    ctx.arc(0, P.hy, 11.5, 0.05 * Math.PI, -1.05 * Math.PI, true);
    ctx.lineTo(-13, P.hy + 10);
    ctx.closePath();
    ctx.fill();
    line(ctx, '#c9a03a', 0.8, [-3, P.hy + 11, -3, P.hy + 15]);
    line(ctx, '#c9a03a', 0.8, [3, P.hy + 11, 3, P.hy + 15]);
  },
};

// ----------------------------------------------------- Kettle Creek

// Spa weekenders: a fluffy white robe and slippers; the first has a towel
// wrapped up into a turban, the second a sleep mask pushed up on the head.
const spa = {
  trousers: '#f3eee4',
  shoes: '#f8f6f0',
  sleeves: '#f3eee4',
  front(ctx, P) {
    const b = P.bob;
    sides(ctx, P, '#f8f4ec', 3.5, -41, -10);
    ctx.fillStyle = '#e6dfd2';
    ctx.fillRect(-12, -24 + b, 24, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (const y of [-36, -30, -18, -14]) ctx.fillRect(-11, y + b, 7, 1);
  },
  head(ctx, P) {
    if (P.role % 2) {
      ctx.fillStyle = '#7fa8c8';
      rr(ctx, -11, P.hy - 12, 22, 5, 2.5);
      ctx.fill();
      ctx.fillStyle = '#fbf6ea';
      ctx.fillRect(-7, P.hy - 11, 4, 1);
      ctx.fillRect(3, P.hy - 11, 4, 1);
      return;
    }
    ctx.fillStyle = '#f8f4ec';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 12, 13, 8.5, 0, Math.PI, 0);
    ctx.lineTo(12.5, P.hy - 6);
    ctx.lineTo(-12.5, P.hy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(2, P.hy - 19, 7, 4.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e1d9ca';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-10, P.hy - 9);
    ctx.quadraticCurveTo(0, P.hy - 17, 9, P.hy - 13);
    ctx.stroke();
  },
};

// Trail hikers: a tall pack on a frame, a bedroll on top, hiking boots and
// shorts, a trekking pole, and a wide-brimmed hat.
const hikers = {
  trousers: '#8a7a5a',
  shorts: true,
  shoes: '#6b4a2e',
  back(ctx, P) {
    const b = P.bob;
    ctx.fillStyle = '#b5584b';
    rr(ctx, -16, -50 + b, 32, 36, 8);
    ctx.fill();
    ctx.fillStyle = '#4f7a6a';
    rr(ctx, -14, -58 + b, 28, 9, 4.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(-14, -54 + b, 28, 1.2);
  },
  front(ctx, P) {
    const b = P.bob;
    strap(ctx, '#3f3a36', -9, -40 + b, -8, -20 + b, 2.4);
    strap(ctx, '#3f3a36', 9, -40 + b, 8, -20 + b, 2.4);
    ctx.fillStyle = '#3f3a36';
    ctx.fillRect(-8, -30 + b, 16, 1.6);
    line(ctx, '#a9aeb3', 1.4, [12, -18 + b, 17, 0]);
    ctx.fillStyle = '#2d2622';
    rr(ctx, 10.5, -24 + b, 3, 6, 1.4);
    ctx.fill();
  },
  head(ctx, P) {
    ctx.fillStyle = P.role % 2 ? '#c9b48f' : '#8a7a5a';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 7, 17, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, -9, P.hy - 17, 18, 10, 3.5);
    ctx.fill();
    ctx.fillStyle = '#5c4535';
    ctx.fillRect(-9, P.hy - 10, 18, 2);
  },
};

// Yoga retreat: leggings and bare feet, a rolled mat slung across the back
// on a strap, a headband, and the hair up in a top knot.
const yoga = {
  trousers: '#3f3a4e',
  shoes: 'skin',
  back(ctx, P) {
    const b = P.bob;
    ctx.save();
    ctx.translate(0, -36 + b);
    ctx.rotate(-0.72);
    ctx.fillStyle = ['#8fb3a8', '#c8a2c8', '#e8a87c', '#9db4d8'][P.role % 4];
    rr(ctx, -26, -4.5, 52, 9, 4.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(26, 0, 2.4, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
  front(ctx, P) {
    const b = P.bob;
    strap(ctx, '#6f6a5e', -10, -40 + b, 10, -18 + b, 1.4);
  },
  head(ctx, P) {
    dot(ctx, 0, P.hy - 15, 5.2, P.hair);
    ctx.fillStyle = ['#8fb3a8', '#c8a2c8', '#e8a87c', '#9db4d8'][P.role % 4];
    rr(ctx, -12, P.hy - 9, 24, 3.4, 1.7);
    ctx.fill();
  },
};

// ------------------------------------------------------- the Turntable

// Trainspotters: corduroy trousers, a flat cap, binoculars round the neck,
// and a notebook and pencil for the engine numbers.
const trainspotters = {
  trousers: '#7a5a3e',
  shoes: '#3f2f26',
  front(ctx, P) {
    const b = P.bob;
    strap(ctx, '#2f2a26', -6, -40 + b, -3, -31 + b, 1);
    strap(ctx, '#2f2a26', 6, -40 + b, 3, -31 + b, 1);
    ctx.fillStyle = '#3f3a36';
    rr(ctx, -6, -32 + b, 5, 6, 1.5);
    ctx.fill();
    rr(ctx, 1, -32 + b, 5, 6, 1.5);
    ctx.fill();
    // The notebook and a pencil behind it.
    ctx.fillStyle = '#f3ead8';
    rr(ctx, 9, -26 + b, 9, 12, 1);
    ctx.fill();
    ctx.fillStyle = '#b8aa98';
    for (const y of [-23, -20, -17]) ctx.fillRect(10.5, y + b, 6, 0.8);
    line(ctx, '#e8c25a', 1.2, [17, -29 + b, 20, -16 + b]);
  },
  head(ctx, P) {
    ctx.fillStyle = P.role % 2 ? '#6f6a5e' : '#8a7a5a';
    ctx.beginPath();
    ctx.moveTo(-12, P.hy - 4);
    ctx.quadraticCurveTo(-10, P.hy - 15, 2, P.hy - 14);
    ctx.quadraticCurveTo(13, P.hy - 12, 16, P.hy - 5);
    ctx.lineTo(-12, P.hy - 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(4, P.hy - 6, 12, 1.4);
  },
};

// Model railway club: a striped engineer's cap each, and between them the
// club's little green engine and a length of track.
const modelClub = {
  trousers: '#3f4a5c',
  shoes: '#2d2622',
  front(ctx, P) {
    const b = P.bob;
    if (P.role === 0) {
      ctx.fillStyle = '#2f6b4f';
      rr(ctx, 7, -24 + b, 14, 8, 2);
      ctx.fill();
      rr(ctx, 16, -30 + b, 6, 8, 1.5);
      ctx.fill();
      ctx.fillStyle = '#2d2622';
      ctx.fillRect(9, -28 + b, 3, 4);
      for (const x of [10, 18]) dot(ctx, x, -15 + b, 2.4, '#2d2622');
      dot(ctx, 7.4, -21 + b, 1, GOLD);
    } else if (P.role === 1) {
      ctx.fillStyle = '#7a5a3e';
      for (let i = 0; i < 4; i++) ctx.fillRect(9 + i * 3.2, -30 + b, 1.8, 14);
      ctx.fillStyle = '#a9aeb3';
      ctx.fillRect(8, -27 + b, 13, 1.2);
      ctx.fillRect(8, -20 + b, 13, 1.2);
    }
  },
  head(ctx, P) {
    ctx.fillStyle = '#3f6f9f';
    ctx.beginPath();
    ctx.arc(0, P.hy - 5, 12.4, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8eef4';
    for (let x = -10; x <= 10; x += 4) ctx.fillRect(x, P.hy - 16 + Math.abs(x) * 0.25, 1.4, 11 - Math.abs(x) * 0.25);
    ctx.fillStyle = '#2f4f6f';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 5, 13.5, 2.6, 0, 0, Math.PI);
    ctx.fill();
  },
};

// Night-train travellers: off the sleeper in striped pyjamas, slippers and a
// nightcap with a bobble, a pillow under the arm.
const nightTrain = {
  trousers: '#d8dfe8',
  pyjamas: '#7f93b0',
  shoes: '#8a5a6a',
  front(ctx, P) {
    const b = P.bob;
    ctx.fillStyle = '#f8f4ec';
    rr(ctx, 8, -30 + b, 13, 10, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(9, -25.5 + b, 11, 1);
  },
  head(ctx, P) {
    const flop = P.role % 2 ? -1 : 1;
    ctx.fillStyle = '#7f93b0';
    ctx.beginPath();
    ctx.moveTo(-12, P.hy - 5);
    ctx.quadraticCurveTo(-5, P.hy - 22, flop * 14, P.hy - 14);
    ctx.quadraticCurveTo(flop * 6, P.hy - 12, 12, P.hy - 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d8dfe8';
    rr(ctx, -12.5, P.hy - 8, 25, 4.5, 2.2);
    ctx.fill();
    dot(ctx, flop * 15, P.hy - 13, 3, '#f8f4ec');
  },
};

// ------------------------------------------------------- the Bellwether

// Commuters: a trench coat open over the party colour, a tie, a briefcase,
// and a coffee to go; every other one has earbuds in.
const commuters = {
  trousers: '#3f4652',
  shoes: '#2d2622',
  sleeves: '#c9b48f',
  face(ctx, P) {
    if (P.role % 2 === 0) return;
    dot(ctx, -11.5, P.hy + 2, 1.6, '#f8f6f0');
    dot(ctx, 11.5, P.hy + 2, 1.6, '#f8f6f0');
  },
  front(ctx, P) {
    const b = P.bob;
    sides(ctx, P, '#c9b48f', 4, -41, -8);
    ctx.fillStyle = '#b39e78';
    ctx.fillRect(-12, -24 + b, 8, 2);
    ctx.fillRect(4, -24 + b, 8, 2);
    ctx.fillStyle = '#7a3f45';
    ctx.beginPath();
    ctx.moveTo(-1.6, -38 + b);
    ctx.lineTo(1.6, -38 + b);
    ctx.lineTo(2.2, -26 + b);
    ctx.lineTo(0, -23 + b);
    ctx.lineTo(-2.2, -26 + b);
    ctx.closePath();
    ctx.fill();
    // The briefcase, and a paper cup in the other hand.
    ctx.fillStyle = '#5c4535';
    rr(ctx, 10, -18, 12, 9, 2);
    ctx.fill();
    ctx.fillStyle = '#3f2f26';
    rr(ctx, 13.5, -21, 5, 3, 1.4);
    ctx.fill();
    ctx.fillStyle = '#f8f4ec';
    ctx.beginPath();
    ctx.moveTo(-16, -24 + b);
    ctx.lineTo(-9, -24 + b);
    ctx.lineTo(-10, -15 + b);
    ctx.lineTo(-15, -15 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6240';
    ctx.fillRect(-15.6, -21 + b, 6.2, 3);
  },
};

// Theatre-goers: dressed for opening night. A top hat and white bow tie for
// the first, pearls and a feathered hair clip for the second, and opera
// glasses on a stick.
const theatre = {
  trousers: '#2d2622',
  shoes: '#1f1a17',
  front(ctx, P) {
    const b = P.bob;
    if (P.role % 2) {
      for (let i = 0; i < 7; i++) dot(ctx, -6 + i * 2, -39 + Math.sin((i / 6) * Math.PI) * 3 + b, 1.2, '#f8f4ec');
      line(ctx, GOLD, 1.2, [11, -20 + b, 13, -32 + b]);
      ctx.fillStyle = GOLD;
      rr(ctx, 9, -36 + b, 4.5, 4, 2);
      ctx.fill();
      rr(ctx, 14, -36 + b, 4.5, 4, 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = '#f8f4ec';
    ctx.beginPath();
    ctx.moveTo(-6, -42 + b);
    ctx.lineTo(0, -39 + b);
    ctx.lineTo(-6, -36 + b);
    ctx.closePath();
    ctx.moveTo(6, -42 + b);
    ctx.lineTo(0, -39 + b);
    ctx.lineTo(6, -36 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2d2622';
    sides(ctx, P, '#2d2622', 5, -38, -12);
  },
  head(ctx, P) {
    if (P.role % 2) {
      ctx.fillStyle = GOLD;
      rr(ctx, 6, P.hy - 12, 6, 4, 2);
      ctx.fill();
      ctx.fillStyle = '#f2ead8';
      ctx.beginPath();
      ctx.ellipse(12, P.hy - 18, 2.4, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.fillStyle = '#1f1a17';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 8, 15, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    rr(ctx, -9, P.hy - 26, 18, 18, 2);
    ctx.fill();
    ctx.fillStyle = '#7a3f45';
    ctx.fillRect(-9, P.hy - 13, 18, 3);
  },
};

// Cup fans: striped scarves in the home colours, face paint, bobble toques,
// and a big foam finger for the first of them.
const cupFans = {
  trousers: '#3f4a5c',
  shoes: '#f4efe6',
  face(ctx, P) {
    ctx.fillStyle = '#c94b3d';
    ctx.fillRect(-9.5, P.hy + 3, 4.5, 1.6);
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(-9.5, P.hy + 4.6, 4.5, 1.6);
    ctx.fillStyle = '#c94b3d';
    ctx.fillRect(5, P.hy + 3, 4.5, 1.6);
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(5, P.hy + 4.6, 4.5, 1.6);
  },
  front(ctx, P) {
    const b = P.bob;
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#f3ead8' : '#c94b3d';
      ctx.fillRect(-11 + i * 3.7, -42 + b, 3.7, 4.6);
      ctx.fillRect(-8, -38 + i * 3.6 + b, 5, 3.6);
    }
    if (P.role !== 0) return;
    ctx.fillStyle = '#e8c25a';
    rr(ctx, 9, -34 + b, 11, 14, 4);
    ctx.fill();
    rr(ctx, 12.5, -48 + b, 5, 16, 2.5);
    ctx.fill();
    ctx.fillStyle = '#c94b3d';
    ctx.fillRect(10.5, -27 + b, 8, 2);
  },
  head(ctx, P) {
    toque(ctx, P, P.role % 2 ? '#f3ead8' : '#c94b3d', P.role % 2 ? '#c94b3d' : '#f3ead8');
  },
};

// ------------------------------------------------ the guests of honour

// Captain Ruby Lafleur: forty-four years at the Marigold Belle's wheel. A
// white captain's cap with gold braid, silver hair, a navy jacket with
// brass buttons.
const ruby = {
  trousers: '#2f3d55',
  shoes: '#2d2622',
  sleeves: '#2f3d55',
  hair: () => '#ece6dc',
  front(ctx, P) {
    const b = P.bob;
    sides(ctx, P, '#2f3d55', 4, -41, -10);
    for (const y of [-34, -27, -20]) {
      dot(ctx, -5.5, y + b, 1.2, GOLD);
      dot(ctx, 5.5, y + b, 1.2, GOLD);
    }
    ctx.fillStyle = GOLD;
    ctx.fillRect(-12.5, -40 + b, 4, 1.4);
    ctx.fillRect(8.5, -40 + b, 4, 1.4);
  },
  head(ctx, P) {
    ctx.fillStyle = '#f8f6f0';
    rr(ctx, -12.5, P.hy - 17, 25, 9, 4);
    ctx.fill();
    ctx.fillStyle = '#1f2a3c';
    ctx.beginPath();
    ctx.ellipse(0, P.hy - 7, 12.5, 3, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillRect(-12.5, P.hy - 9.5, 25, 2.5);
    ctx.fillStyle = GOLD;
    ctx.fillRect(-11, P.hy - 10.5, 22, 1.2);
    dot(ctx, 0, P.hy - 13, 2.4, GOLD);
  },
};

// Arnie Lund: forty-one years weighing wheat. A red feed cap, a grey
// moustache, braces, and his weigh-scale clipboard.
const arnie = {
  trousers: '#4e5d6e',
  shoes: '#6b4a2e',
  hair: () => '#d8d2c6',
  face(ctx, P) {
    ctx.fillStyle = '#d8d2c6';
    ctx.beginPath();
    ctx.ellipse(-3, P.hy + 5, 4, 1.8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(3, P.hy + 5, 4, 1.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
  },
  front(ctx, P) {
    const b = P.bob;
    strap(ctx, '#7a3f35', -6, -40 + b, -6, -12 + b, 2);
    strap(ctx, '#7a3f35', 6, -40 + b, 6, -12 + b, 2);
    ctx.fillStyle = '#9a6b4b';
    rr(ctx, 9, -27 + b, 10, 13, 1.5);
    ctx.fill();
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(10.5, -24 + b, 7, 9);
    ctx.fillStyle = '#a9aeb3';
    ctx.fillRect(12, -28 + b, 4, 2);
    ctx.fillStyle = '#b8aa98';
    for (const y of [-22, -19.5, -17]) ctx.fillRect(11.5, y + b, 5, 0.8);
  },
  head(ctx, P) {
    cap(ctx, P, '#b5584b', '#8a3f35', 1);
    ctx.fillStyle = '#f3ead8';
    rr(ctx, -5, P.hy - 13, 9, 5, 1.5);
    ctx.fill();
  },
};

// Opal Strand: sixty years of mornings in Kettle Creek. A white robe and
// slippers, a towel round her shoulders, her silver hair in a bun with a
// flower, and a smooth river stone in her hand.
const opal = {
  trousers: '#efe8da',
  shoes: '#f8f6f0',
  sleeves: '#f3eee4',
  hair: () => '#ece6dc',
  front(ctx, P) {
    const b = P.bob;
    sides(ctx, P, '#f8f4ec', 3.5, -41, -10);
    ctx.fillStyle = '#8fb3a8';
    rr(ctx, -13, -43 + b, 26, 6, 3);
    ctx.fill();
    rr(ctx, -13, -40 + b, 5, 14, 2.5);
    ctx.fill();
    ctx.fillStyle = '#8c8f94';
    ctx.beginPath();
    ctx.ellipse(13, -18 + b, 4, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3eee4';
    ctx.fillRect(9.4, -18.6 + b, 7.4, 1.2);
  },
  head(ctx, P) {
    dot(ctx, 0, P.hy - 14, 5.6, P.hair);
    dot(ctx, 5, P.hy - 15, 2.6, '#e88aa8');
    dot(ctx, 5, P.hy - 15, 1, '#e8c25a');
  },
};

// Ezra Okafor: thirty-eight years firing the night express. A blue-grey
// engineer's cap, a red neckerchief, a grey moustache and his pocket watch
// on its chain.
const ezra = {
  trousers: '#3e3a3a',
  shoes: '#2d2622',
  skin: () => '#8a5a3c',
  hair: () => '#3a2f2a',
  face(ctx, P) {
    ctx.fillStyle = '#c9c2b6';
    ctx.beginPath();
    ctx.ellipse(0, P.hy + 5.2, 5.6, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  front(ctx, P) {
    const b = P.bob;
    ctx.fillStyle = '#c2453d';
    ctx.beginPath();
    ctx.moveTo(-9, -42 + b);
    ctx.lineTo(9, -42 + b);
    ctx.lineTo(0, -33 + b);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-8, -26 + b);
    ctx.quadraticCurveTo(-2, -21 + b, 4, -25 + b);
    ctx.stroke();
    dot(ctx, 5.5, -25 + b, 2.6, GOLD);
    dot(ctx, 5.5, -25 + b, 1.7, '#f6efe0');
  },
  head(ctx, P) {
    cap(ctx, P, '#4f6e8c', '#3f5a75', 1);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let x = -9; x <= 9; x += 3) ctx.fillRect(x, P.hy - 15, 1, 10);
  },
};

// Delphine Rook: the champion, a guest for once. Her emerald blazer open
// over the party colour, a white collar, the brass rook pin on her lapel,
// and her black bob with its one silver streak.
const rook = {
  trousers: '#2b2b33',
  shoes: '#1f1a17',
  sleeves: EMERALD,
  hair: () => '#1f1f26',
  front(ctx, P) {
    const b = P.bob;
    sides(ctx, P, EMERALD, 4, -41, -9);
    ctx.fillStyle = mix(EMERALD, '#000000', 0.25);
    ctx.beginPath();
    ctx.moveTo(-4, -41 + b);
    ctx.lineTo(-9, -32 + b);
    ctx.lineTo(-4, -30 + b);
    ctx.closePath();
    ctx.moveTo(4, -41 + b);
    ctx.lineTo(9, -32 + b);
    ctx.lineTo(4, -30 + b);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f6efe0';
    ctx.beginPath();
    ctx.moveTo(-4, -41 + b);
    ctx.lineTo(0, -34 + b);
    ctx.lineTo(4, -41 + b);
    ctx.closePath();
    ctx.fill();
    dot(ctx, -8, -30 + b, 2, '#c9a048');
    dot(ctx, -8, -30.6 + b, 0.8, '#f2d98a');
  },
  head(ctx, P) {
    // The bob: down to the jaw on both sides, a straight fringe.
    ctx.fillStyle = '#1f1f26';
    rr(ctx, -13.5, P.hy - 8, 6, 17, 3);
    ctx.fill();
    rr(ctx, 7.5, P.hy - 8, 6, 17, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, P.hy - 2, 13, Math.PI, 0);
    ctx.lineTo(13, P.hy - 4);
    ctx.lineTo(-13, P.hy - 4);
    ctx.closePath();
    ctx.fill();
    line(ctx, '#d9dde2', 1.8, [5, P.hy - 14, 9, P.hy - 8, 10, P.hy + 6]);
  },
};

export const RIVER_LOOKS = {
  canoeists, showboat, catfish,
  harvest, curlers, stormChasers,
  spa, hikers, yoga,
  trainspotters, modelClub, nightTrain,
  commuters, theatre, cupFans,
  ruby, arnie, opal, ezra, rook,
};

// The River Road's guests of honour, by hotel key.
export const RIVER_HONOUR_LOOKS = { riverboat: 'ruby', grain: 'arnie', springs: 'opal', roundhouse: 'ezra', railway: 'rook' };
