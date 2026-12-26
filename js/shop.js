// The renovate shop: a sheet that slides up over the hotel between shifts.
// Its first tab sells the upgrades (js/upgrades.js); the others sell styles
// (js/style.js): Maggie's outfit and each hotel's rooms, walls, lobby and
// outside. Picking a style shows it on the hotel at once, before it is
// bought. The hotel zooms onto what is being shopped for, above the sheet.

import { HOTELS, UPGRADES } from './config.js';
import { nextPrice, tierOf, buy, forSale } from './upgrades.js';
import { heroOf, heroText } from './hero.js';
import { STYLES, STYLE_TABS, groupsOf, shopState, buyStyle, useStyle, picked, lookFor, lockText, optionOf, supporterOnly, unlocked } from './style.js';
import { LOOKS } from './render.js';
import { wallColours, paperPattern, drawFloorStrip, doorPath, doorDetail, doorDecor, drawLobbyPiece, drawWallArt, drawSign, drawStringLights, drawSeasonRoof, drawSeasonSky, drawMaggie, drawCartBody, shade } from './style-draw.js';
import { BUILDING, SHAFT, W } from './layout.js';

const FONT = 'Jost, "Century Gothic", sans-serif';
const money = (v) => (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-CA');
// A look's price: cash, or gold keys for the Gold Key looks.
const priceText = (st) => (st.pay === 'keys' ? `${st.price} 🔑` : money(st.price));
const HOTEL_NAMES = Object.fromEntries(Object.entries(HOTELS).map(([k, h]) => [k, h.name]));

// What each upgrade does, in the shop's words.
const UPGRADE_TEXT = {
  star: { label: (id) => `Room ${id}`, note: 'Each star slows patience drain in this room.' },
  room: { label: (id) => `Open room ${id}`, note: 'Pull the boards off: one more room for guests.' },
  lobby: { label: () => 'Lobby', note: 'Guests waiting in line lose patience more slowly.' },
  elevator: { label: () => 'Elevator', note: 'Faster rides between floors.' },
  shoes: { label: () => 'Shoes', note: 'Maggie walks faster.' },
  cart: { label: () => 'Cart', note: 'One more slot on the cart (2, 3, then 4).' },
  kitchen: { label: () => 'Kitchen', note: 'Meals cook faster.' },
  press: { label: () => 'Laundry press', note: 'Garments press faster.' },
  porter: { label: () => 'Porter', note: 'Carries luggage from the rack to the rooms for you.' },
};

// Small line icons for the upgrade rows.
const ICON = {
  star: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/>',
  room: '<path d="M6 21V4h12v17M4 21h16M14.5 12.5h.01" stroke-linecap="round"/><path d="M5 8l14 3M5 14l14-3" />',
  lobby: '<path d="M4 18v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5M3 18h18M6 11V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3M6 18v2M18 18v2"/>',
  elevator: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 3v18M8.5 9l1.5-2 1.5 2M12.5 15l1.5 2 1.5-2"/>',
  shoes: '<path d="M3 16c0-3 1-7 2-9h4c0 2 1 3 3 3.5 3 .7 6 1.8 8 3.5v2H3zM3 19h18"/>',
  cart: '<path d="M4 6h3l2 9h9l2-6H8M10 19.5h.01M17 19.5h.01" stroke-linecap="round"/>',
  kitchen: '<path d="M5 10h14v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM3 10h18M9 6c0-1 1-1 1-2M13 6c0-1 1-1 1-2"/>',
  press: '<path d="M3 17h17l-1.2-5.2A4 4 0 0 0 14.9 9H8M3 17l2.5-5H15M7 20h12M8 9V6.5"/>',
  porter: '<circle cx="12" cy="6" r="2.5"/><path d="M8 21v-6l-2-2 2-4h8l2 4-2 2v6M10 9h4"/>',
};
const icon = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">${ICON[k] || ''}</svg>`;

// The upgrade rows for whatever was tapped.
const TARGET_ROWS = {
  star: (t) => [{ kind: 'star', id: t.id }],
  room: (t) => [{ kind: 'room', id: t.id }],
  lobby: () => [{ kind: 'lobby' }],
  elevator: () => [{ kind: 'elevator' }],
  gear: () => [{ kind: 'shoes' }, { kind: 'cart' }],
  kitchen: () => [{ kind: 'kitchen' }],
  press: () => [{ kind: 'press' }],
  porter: () => [{ kind: 'porter' }],
};
// The style tab that goes with a tapped thing.
const TARGET_TAB = { star: 'upgrades', room: 'upgrades', lobby: 'upgrades', elevator: 'upgrades', gear: 'upgrades', kitchen: 'upgrades', press: 'upgrades', porter: 'upgrades', all: 'upgrades', outside: 'outside' };
const TITLE = { gear: "Maggie's gear", lobby: 'Lobby', elevator: 'Elevator', kitchen: 'Kitchen', press: 'Laundry press', porter: 'Porter', all: 'Shop', outside: 'Outside' };
const TAB_TITLE = { maggie: 'Maggie', rooms: 'Rooms', walls: 'Walls', lobby: 'Lobby', outside: 'Outside' };

export function createShop(app) {
  const $ = (id) => document.getElementById(id);
  const sheet = $('sheet');
  let open = false;
  let target = { kind: 'all' };
  let tab = 'upgrades';
  let trial = null; // { group, id } shown on the hotel, not yet bought
  let flash = null; // the tile or row just bought, for its little pop
  let last = { row: null, at: 0 }; // the last upgrade bought, and when

  const save = () => app.save();
  const hotel = () => app.hotelKey();

  // ---------------------------------------------------------------- look

  // The renderer reads the look live (main.js hands it app.lookFn, which
  // puts the trial on top); this tells it the look changed.
  const pushLook = () => app.renderer.setLook(app.lookFn);

  // ---------------------------------------------------------------- camera

  function sheetHeight() {
    return Math.round(Math.min(480, Math.max(330, window.innerHeight * 0.52)));
  }
  function place() {
    // As wide as the game, but never cramped: on a short, letterboxed
    // screen the sheet may run past the game's edges.
    const v = app.renderer.baseView;
    const w = Math.min(window.innerWidth, Math.max(W * v.scale, 440));
    sheet.style.left = `${(window.innerWidth - w) / 2}px`;
    sheet.style.width = `${w}px`;
    sheet.style.height = `${sheetHeight()}px`;
    if (open) aim();
  }
  // What the camera looks at for this tab and target (logical px).
  function focusRect() {
    const s = app.preview();
    if (!s) return null;
    const L = s.layout;
    const lobby = { x: 10, y: L.floorTop[0] - 14, w: 370, h: BUILDING.ground - L.floorTop[0] + 34, align: 'bottom' };
    const roomRow = (id) => {
      const lr = L.rooms.find((r) => r.id === id);
      return lr ? { x: 10, y: L.floorTop[lr.f] - 6, w: 370, h: L.floorY[lr.f] - L.floorTop[lr.f] + 18 } : null;
    };
    const maggie = { x: s.owner.x - 46, y: L.floorY[0] - 108, w: 92, h: 118, align: 'bottom' };
    if (tab === 'maggie') return maggie;
    if (tab === 'rooms') return { x: 10, y: BUILDING.top - 8, w: 370, h: L.floorTop[0] - BUILDING.top + 16 };
    if (tab === 'walls') return { x: 10, y: BUILDING.top - 8, w: 370, h: L.floorTop[0] - BUILDING.top + 70 };
    if (tab === 'lobby') return lobby;
    if (tab === 'outside') return { x: 0, y: 30, w: 390, h: 200 };
    if (target.kind === 'star' || target.kind === 'room') return roomRow(target.id);
    if (target.kind === 'gear') return { x: s.owner.x - 70, y: L.floorY[0] - 120, w: 140, h: 132, align: 'bottom' };
    if (['lobby', 'kitchen', 'press', 'porter', 'elevator'].includes(target.kind)) return lobby;
    return { x: 0, y: 40, w: 390, h: BUILDING.ground - 20 };
  }
  function aim() {
    const r = focusRect();
    app.renderer.focus(r, { top: 0, height: window.innerHeight - sheetHeight() });
  }

  // ---------------------------------------------------------------- open/close

  function show(t) {
    const wasOpen = open;
    target = t || { kind: 'all' };
    if (!wasOpen || TARGET_TAB[target.kind] === 'outside' || tab === 'upgrades' || t?.kind === 'all') tab = TARGET_TAB[target.kind] || 'upgrades';
    // Tapping a room while the Rooms tab is open keeps the tab.
    if (wasOpen && ['star', 'room'].includes(target.kind) && tab !== 'rooms') tab = 'upgrades';
    trial = null;
    open = true;
    sheet.hidden = false;
    requestAnimationFrame(() => sheet.classList.add('open'));
    app.onOpen?.(true);
    render();
    $('sheetBody').scrollTop = 0; // what was tapped is the first card, not wherever the list was left
    aim();
    pushLook();
  }
  function close() {
    if (!open) return;
    open = false;
    trial = null;
    sheet.classList.remove('open');
    app.renderer.focus(null);
    pushLook();
    app.onOpen?.(false);
    setTimeout(() => { if (!open) sheet.hidden = true; }, 260);
  }

  // ---------------------------------------------------------------- render

  function render() {
    const sv = save();
    $('sheetKicker').textContent = HOTELS[hotel()].name;
    $('sheetTitle').textContent = tab === 'upgrades' ? (target.kind === 'star' ? `Room ${target.id}` : target.kind === 'room' ? `Room ${target.id}` : heroText(TITLE[target.kind] || 'Shop', heroOf(save()))) : heroText(TAB_TITLE[tab], heroOf(save()));
    $('sheetCash').textContent = money(sv.cash);
    $('sheetKeys').textContent = String(sv.keys);
    renderTabs();
    const body = $('sheetBody');
    const scroll = body.scrollTop;
    body.innerHTML = '';
    if (tab === 'upgrades') renderUpgrades(body);
    else renderStyles(body);
    body.scrollTop = scroll;
    renderFoot();
  }

  function renderTabs() {
    const nav = $('sheetTabs');
    nav.innerHTML = '';
    for (const t of [{ id: 'upgrades', name: 'Upgrades' }, ...STYLE_TABS]) {
      const b = document.createElement('button');
      b.className = 'chip' + (t.id === tab ? ' on' : '');
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', t.id === tab ? 'true' : 'false');
      b.textContent = heroText(t.name, heroOf(save())); // the Maggie tab is Milo's when he runs the hotels
      b.onclick = () => {
        if (tab === t.id) return;
        tab = t.id;
        trial = null;
        $('sheetBody').scrollTop = 0;
        app.audio?.sfx('tap');
        render();
        aim();
        pushLook();
      };
      nav.appendChild(b);
    }
    nav.querySelector('.on')?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  }

  // ---------------------------------------------------------------- upgrades

  function upgradeRow(r, featured) {
    const sv = save();
    const u = app.upgrades();
    const def = UPGRADES[r.kind];
    const tier = tierOf(u, r.kind, r.id);
    const price = nextPrice(u, r.kind, r.id, hotel());
    const key = `u:${r.kind}:${r.id || ''}`;
    const row = document.createElement('div');
    row.className = 'uprow' + (featured ? ' featured' : '') + (flash === key ? ' pop' : '');
    const pips = r.kind === 'room' ? '' : `<span class="pips" aria-label="${tier} of ${def.tiers}">${'<i class="on"></i>'.repeat(tier)}${'<i></i>'.repeat(def.tiers - tier)}</span>`;
    const tx = UPGRADE_TEXT[r.kind];
    row.innerHTML = `<span class="uicon">${icon(r.kind)}</span><div class="utext"><b>${tx.label(r.id)}</b>${pips}<span class="small">${heroText(tx.note, heroOf(save()))}</span></div>`;
    const btn = document.createElement('button');
    btn.className = 'buy';
    if (price == null) {
      btn.textContent = r.kind === 'room' ? 'Open' : 'Maxed';
      btn.disabled = true;
    } else {
      btn.textContent = money(price);
      btn.disabled = sv.cash < price;
      if (sv.cash < price) btn.title = `Need ${money(price - sv.cash)} more`;
    }
    btn.onclick = () => {
      // The next tier's button comes up under the same thumb: a double tap buys one.
      if (last.row === key && performance.now() - last.at < 500) return;
      // Bought since in another tab, or the price moved on: show it as it is now.
      if (nextPrice(app.upgrades(), r.kind, r.id, hotel()) !== price) return render();
      const res = buy(save().cash, app.upgrades(), r.kind, r.id, hotel());
      if (!res.ok) return render();
      last = { row: key, at: performance.now() };
      app.setCash(res.cash);
      app.setUpgrades(res.upgrades);
      flash = key;
      app.audio?.sfx('delight');
      app.changed();
      render();
      setTimeout(() => { flash = null; }, 600);
    };
    row.appendChild(btn);
    return row;
  }

  function renderUpgrades(body) {
    const s = app.preview();
    const featured = TARGET_ROWS[target.kind]?.(target) || [];
    if (featured.length) {
      for (const r of featured) body.appendChild(upgradeRow(r, true));
      const hint = document.createElement('p');
      hint.className = 'small sheetHint';
      hint.innerHTML = target.kind === 'gear' ? `New outfits are on the <b>${heroOf(save()).name}</b> tab.` : target.kind === 'star' || target.kind === 'room' ? 'Door styles and decor are on the <b>Rooms</b> tab.' : target.kind === 'lobby' ? 'Lobby furniture and art are on the <b>Lobby</b> tab.' : '';
      if (hint.innerHTML) body.appendChild(hint);
    }
    // Everything else in this hotel.
    const head = (txt) => { const h = document.createElement('h3'); h.textContent = txt; body.appendChild(h); };
    const others = [{ kind: 'lobby' }, { kind: 'elevator' }, { kind: 'shoes' }, { kind: 'cart' }];
    if (forSale('kitchen', hotel())) others.push({ kind: 'kitchen' });
    if (forSale('press', hotel())) others.push({ kind: 'press' });
    if (forSale('porter', hotel())) others.push({ kind: 'porter' });
    const rest = others.filter((r) => !featured.some((f) => f.kind === r.kind));
    head(featured.length ? 'More for the hotel' : 'The hotel');
    for (const r of rest) body.appendChild(upgradeRow(r, false));
    // Rooms as a grid of small cards: tap one to shop for it.
    head('Rooms');
    const grid = document.createElement('div');
    grid.className = 'roomgrid';
    const u = app.upgrades();
    for (const room of s?.rooms || []) {
      const boarded = room.state === 'boarded';
      const kind = boarded ? 'room' : 'star';
      const price = nextPrice(u, kind, room.id, hotel());
      const st = tierOf(u, 'star', room.id);
      const b = document.createElement('button');
      b.className = 'roomcard' + (target.id === room.id ? ' on' : '') + (boarded ? ' boarded' : '');
      b.innerHTML = `<b>${room.id}</b><span class="stars">${boarded ? 'Boarded' : '★'.repeat(st) + '☆'.repeat(UPGRADES.star.tiers - st)}</span><span class="price">${price == null ? 'Max' : money(price)}</span>`;
      b.setAttribute('aria-label', `Room ${room.id}, ${boarded ? 'boarded up' : `${st} stars`}, ${price == null ? 'all bought' : money(price)}`);
      b.onclick = () => show({ kind, id: room.id });
      grid.appendChild(b);
    }
    body.appendChild(grid);
  }

  // ---------------------------------------------------------------- styles

  function renderStyles(body) {
    const sv = save();
    const groups = groupsOf(tab, sv);
    const note = document.createElement('p');
    note.className = 'small sheetHint';
    note.textContent = tab === 'maggie' ? heroText('Maggie wears {her} look in every hotel. Tap anything to try it on.', heroOf(sv)) : `Styles bought once can be used in every hotel. This look is for ${HOTELS[hotel()].name.replace(/^(The )?/, 'the ')}.`;
    body.appendChild(note);
    for (const g of groups) {
      const def = STYLES[g];
      const h = document.createElement('h3');
      h.textContent = def.name;
      body.appendChild(h);
      const row = document.createElement('div');
      row.className = 'tiles';
      row.setAttribute('role', 'listbox');
      row.setAttribute('aria-label', def.name);
      const current = picked(sv, g, hotel());
      for (const opt of def.options) {
        if (supporterOnly(opt) && !unlocked(sv, opt)) continue; // Supporter looks show only for Supporters
        const st = shopState(sv, g, opt.id);
        const on = opt.id === current;
        const trying = trial && trial.group === g && trial.id === opt.id;
        const b = document.createElement('button');
        b.className = 'tile' + (on ? ' on' : '') + (trying ? ' trying' : '') + (st.state === 'locked' ? ' locked' : '') + (flash === `s:${g}:${opt.id}` ? ' pop' : '');
        b.setAttribute('role', 'option');
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        const c = document.createElement('canvas');
        c.className = 'thumb';
        b.appendChild(c);
        const label = document.createElement('span');
        label.className = 'tname';
        label.textContent = opt.name;
        b.appendChild(label);
        const tag = document.createElement('span');
        tag.className = 'ttag';
        tag.textContent = on ? 'On' : st.state === 'owned' ? 'Owned' : st.state === 'locked' ? 'Locked' : priceText(st);
        if (on) tag.classList.add('onTag');
        b.appendChild(tag);
        b.setAttribute('aria-label', `${opt.name}, ${tag.textContent.replace('🔑', 'gold keys')}`);
        b.onclick = () => pickStyle(g, opt.id);
        row.appendChild(b);
        drawThumb(c, g, opt);
      }
      body.appendChild(row);
      // Keep the picked tile in view.
      const sel = row.querySelector('.trying') || row.querySelector('.on');
      if (sel) requestAnimationFrame(() => { row.scrollLeft = Math.max(0, sel.offsetLeft - row.clientWidth / 2 + sel.clientWidth / 2); });
    }
  }

  function pickStyle(g, id) {
    const sv = save();
    const st = shopState(sv, g, id);
    if (st.state === 'owned') {
      const res = useStyle(sv, g, id, hotel());
      if (res.ok) app.replaceSave(res.save);
      trial = null;
      app.audio?.sfx('tap');
      app.changed();
    } else {
      trial = trial && trial.group === g && trial.id === id ? null : { group: g, id };
      app.audio?.sfx('tap');
      pushLook();
    }
    render();
  }

  function renderFoot() {
    const foot = $('sheetFoot');
    if (!trial || tab === 'upgrades') { foot.hidden = true; return; }
    const sv = save();
    const opt = optionOf(trial.group, trial.id);
    const st = shopState(sv, trial.group, trial.id);
    foot.hidden = false;
    $('footName').textContent = opt.name;
    const btn = $('footBuy');
    if (st.state === 'locked') {
      $('footNote').textContent = `${lockText(opt, HOTEL_NAMES)} to unlock it.`;
      btn.textContent = 'Locked';
      btn.disabled = true;
    } else {
      $('footNote').textContent = st.state === st.pay ? `Need ${priceText({ ...st, price: st.price - sv[st.pay] })} more.` : 'Trying it on. Buy it to keep it.';
      btn.textContent = `Buy ${priceText(st)}`;
      btn.disabled = st.state !== 'buy';
    }
    btn.onclick = () => {
      const res = buyStyle(save(), trial.group, trial.id, hotel());
      if (!res.ok) return;
      flash = `s:${trial.group}:${trial.id}`;
      app.replaceSave(res.save);
      trial = null;
      app.audio?.sfx('delight');
      app.changed();
      render();
      setTimeout(() => { flash = null; }, 600);
    };
  }

  // ---------------------------------------------------------------- thumbnails

  // A small picture of one option, drawn with the hotel's own art and the
  // rest of the current look.
  function drawThumb(c, g, opt) {
    const S = 64;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    c.width = S * dpr;
    c.height = S * dpr;
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const look = { ...lookFor(save(), hotel()), [g]: opt };
    const base = LOOKS[hotel()] || LOOKS.starlite;
    const walls = wallColours(look) || base;
    const scope = STYLES[g].scope;
    ctx.fillStyle = scope === 'maggie' ? '#efe3cf' : walls.wall;
    ctx.fillRect(0, 0, S, S);
    const paperOn = (colour) => {
      const p = paperPattern(ctx, look.paper.id, colour);
      if (p) { ctx.fillStyle = p; ctx.fillRect(0, 0, S, S); }
    };
    const at = (x, y, k, fn) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(); ctx.restore(); };
    const maggieAt = (cy, k) => at(32, 32, k, () => drawMaggie(ctx, 0, -cy, look, { facing: 1 }));

    if (['hat', 'hair', 'hairdo', 'glasses', 'beard'].includes(g)) maggieAt(-57, 1.3);
    else if (g === 'top') maggieAt(-45, 1.02);
    else if (g === 'legs' || g === 'shoes') maggieAt(-15, 1.55);
    else if (g === 'cart') {
      at(32, 40, 1.7, () => {
        ctx.fillStyle = '#8c6b52';
        ctx.fillRect(-12, -17, 3, 17);
        drawCartBody(ctx, look.cart, -14, -13, 28, 5);
        ctx.fillStyle = '#4e3d31';
        for (const x of [-8, 8]) { ctx.beginPath(); ctx.arc(x, -3, 3, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#8fbcc4';
        ctx.fillRect(-11, -21, 9, 7);
        ctx.fillStyle = '#fbf7ef';
        ctx.fillRect(0, -20, 9, 6);
      });
    } else if (g === 'wall' || g === 'paper') {
      paperOn(walls.wall);
      ctx.fillStyle = walls.wallBand;
      ctx.beginPath();
      ctx.moveTo(0, 22);
      for (let x = 0; x <= S; x += 8) ctx.quadraticCurveTo(x + 4, 18 + ((x / 8) % 2 ? 6 : -2), x + 8, 22);
      ctx.lineTo(S, 30);
      ctx.lineTo(0, 30);
      ctx.fill();
      ctx.fillStyle = shade(walls.wall, -0.35);
      ctx.fillRect(0, 56, S, 8);
    } else if (g === 'carpet') {
      paperOn(walls.lobbyWall || walls.wall);
      drawFloorStrip(ctx, look.carpet, 0, S, 34, S, look.carpet.colour || base.carpet);
    } else if (g === 'door' || g === 'doorDecor') {
      paperOn(walls.wall);
      const d = { x0: 19, x1: 45, y0: 14, y1: 58 };
      ctx.fillStyle = shade(walls.wall, -0.35);
      ctx.fillRect(0, 58, S, 6);
      if (g === 'doorDecor' && opt.id === 'plant') { d.x0 += 6; d.x1 += 6; }
      ctx.fillStyle = '#8d6a9f';
      doorPath(ctx, d, look.door.id);
      ctx.fill();
      doorDetail(ctx, d, look.door.id);
      doorDecor(ctx, d, look.doorDecor.id, 0);
    } else if (g === 'lobbyPiece') {
      paperOn(walls.lobbyWall || walls.wall);
      ctx.fillStyle = look.carpet.colour || base.carpet;
      ctx.fillRect(0, 58, S, 6);
      at(32, 58, 0.78, () => drawLobbyPiece(ctx, opt.id, 0, 0, 0));
      if (opt.id === 'none') emptyMark(ctx);
    } else if (g === 'art') {
      paperOn(walls.lobbyWall || walls.wall);
      if (opt.id === 'none') emptyMark(ctx);
      else drawWallArt(ctx, opt.id, 32, 31, opt.id === 'clock' ? 34 : 38, opt.id === 'clock' ? 34 : 42, 0);
    } else if (g === 'lift') {
      ctx.fillStyle = '#c9d0cb';
      ctx.fillRect(0, 0, S, S);
      ctx.fillStyle = '#aab5b0';
      ctx.fillRect(12, 6, 40, 4);
      ctx.fillStyle = opt.colour;
      ctx.fillRect(14, 12, 17.5, 48);
      ctx.fillRect(32.5, 12, 17.5, 48);
      ctx.fillStyle = '#aab5b0';
      ctx.fillRect(31.5, 12, 1, 48);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(16, 14, 2, 44);
    } else {
      // Outside: the roof against the sky.
      ctx.fillStyle = '#e3e7df';
      ctx.fillRect(0, 0, S, S);
      const roof = look.roof.colour || base.roof;
      at(32, 46, 0.2, () => {
        ctx.translate(-195, -BUILDING.top);
        ctx.fillStyle = walls.wall;
        ctx.fillRect(BUILDING.x0, BUILDING.top, BUILDING.x1 - BUILDING.x0, 120);
        ctx.fillStyle = roof;
        ctx.beginPath();
        ctx.moveTo(BUILDING.x0 - 10, BUILDING.top);
        ctx.lineTo(BUILDING.x0 + 34, BUILDING.top - 34);
        ctx.lineTo(BUILDING.x1 - 34, BUILDING.top - 34);
        ctx.lineTo(BUILDING.x1 + 10, BUILDING.top);
        ctx.closePath();
        ctx.fill();
        drawSeasonRoof(ctx, look.season.id, BUILDING.x0, BUILDING.x1, BUILDING.top, BUILDING.top - 34);
        drawSign(ctx, look.sign.id, HOTELS[hotel()].name, 195, BUILDING.top - 4, FONT, 0);
        drawStringLights(ctx, look.lights, BUILDING.x0 - 6, BUILDING.x1 + 6, BUILDING.top + 1, 0);
      });
      if (g === 'sign') {
        // Big enough to read: the sign alone.
        ctx.fillStyle = '#e3e7df';
        ctx.fillRect(0, 0, S, S);
        ctx.fillStyle = roof;
        ctx.fillRect(0, 40, S, 24);
        at(32, 40, 0.34, () => drawSign(ctx, opt.id, HOTELS[hotel()].name, 0, 0, FONT, 0));
      } else if (g === 'lights') {
        ctx.fillStyle = roof;
        ctx.fillRect(0, 0, S, 16);
        ctx.fillStyle = walls.wall;
        ctx.fillRect(0, 16, S, S);
        if (opt.id === 'none') emptyMark(ctx);
        drawStringLights(ctx, opt, -6, 70, 17, 0, 38);
      } else if (g === 'season') {
        // Close in on the roof's corner, where the snow, blossom or leaves sit.
        ctx.fillStyle = '#e3e7df';
        ctx.fillRect(0, 0, S, S);
        if (opt.id === 'none') { ctx.fillStyle = '#f2d9a4'; ctx.beginPath(); ctx.arc(46, 16, 8, 0, Math.PI * 2); ctx.fill(); }
        at(32, 36, 0.62, () => {
          ctx.translate(-(BUILDING.x0 + 40), -(BUILDING.top - 14));
          drawSeasonSky(ctx, opt.id, 120, 200, 0);
          ctx.fillStyle = walls.wall;
          ctx.fillRect(BUILDING.x0, BUILDING.top, 120, 80);
          ctx.fillStyle = roof;
          ctx.beginPath();
          ctx.moveTo(BUILDING.x0 - 10, BUILDING.top);
          ctx.lineTo(BUILDING.x0 + 34, BUILDING.top - 34);
          ctx.lineTo(BUILDING.x0 + 160, BUILDING.top - 34);
          ctx.lineTo(BUILDING.x0 + 160, BUILDING.top);
          ctx.closePath();
          ctx.fill();
          drawSeasonRoof(ctx, opt.id, BUILDING.x0, BUILDING.x1, BUILDING.top, BUILDING.top - 34);
        });
      }
    }
  }
  function emptyMark(ctx) {
    ctx.strokeStyle = 'rgba(78,61,49,0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(16, 16, 32, 32);
    ctx.setLineDash([]);
  }

  // ---------------------------------------------------------------- wiring

  $('sheetClose').onclick = close;
  document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') close(); });
  window.addEventListener('resize', place);
  place();
  pushLook();

  return {
    show, close, place,
    get open() { return open; },
    target: () => (open ? target : null),
    get trial() { return open ? trial : null; },
    refreshLook: pushLook,
    redraw: () => { if (open) render(); }, // the save changed under it
  };
}
