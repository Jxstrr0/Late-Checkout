// Touch and mouse input. Tap a room or station to queue a job, tap a badge to
// cancel it, drag a waiting party onto a room (or tap the party, then the room).

import { assignParty, queueJob, cancelJob, partyById, undoLast } from './sim.js';
import { SHACK, COOLER, CUPBOARD, CANOPY, HUT, UPSTAIRS_ITEMS } from './config.js';

const DRAG_START = 8; // logical px before a press becomes a drag
const near = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 <= r * r;
const inRect = (p, x0, y0, x1, y1) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;

export function attachInput(canvas, renderer, game) {
  const ui = { drag: null, selected: null };
  let press = null;

  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return renderer.toLogical(e.clientX - r.left, e.clientY - r.top);
  };

  function roomAt(s, p) {
    return s.layout.rooms.find((r) => inRect(p, r.cell.x0, r.cell.y0, r.cell.x1, r.cell.y1));
  }

  // Renovation: tap the Shop button, a "+" badge, a room, the lobby, the
  // elevator, the roof or Maggie to open the shop sheet there.
  function renovateTap(p) {
    const s = game.preview();
    if (!s) return;
    const sheet = game.sheetOpen?.();
    if (!sheet && inRect(p, 10, 8, 380, 56)) return game.shop({ kind: 'all' });
    if (!sheet) for (const sp of renderer.renoSpots(s)) if (near(p, sp, 22)) return game.shop(sp.target);
    const egg = !sheet && renderer.eggAt(s, p);
    if (egg) return game.egg(egg, s);
    const room = roomAt(s, p);
    if (room) {
      const r = s.rooms.find((x) => x.id === room.id);
      return game.shop(r.state === 'boarded' ? { kind: 'room', id: r.id } : { kind: 'star', id: r.id });
    }
    const L = s.layout;
    const o = s.owner;
    if (Math.abs(p.x - o.x) < 30 && p.y > L.floorY[o.f] - 110 && p.y < L.floorY[o.f] + 6) return game.shop({ kind: 'gear' });
    if (p.x >= 314 && p.y >= L.floorTop[L.floors] && p.y <= L.floorY[0]) return game.shop({ kind: 'elevator' });
    const st = stationAt(s, p);
    if (st?.kind === 'kitchen') return game.shop({ kind: 'kitchen' });
    if (st?.kind === 'press') return game.shop({ kind: 'press' });
    if (st?.kind === 'rack' && game.porterForSale?.()) return game.shop({ kind: 'porter' });
    if (p.y >= L.floorTop[0] && p.y <= L.floorY[0]) return game.shop({ kind: 'lobby' });
    if (p.y >= L.floorTop[L.floors] - 40 && p.y < L.floorTop[L.floors]) return game.shop({ kind: 'outside' });
  }

  // Station hit boxes, padded out to at least 44 px.
  function stationAt(s, p) {
    const S = s.layout.stations;
    const pad = (R, px, py) => inRect(p, R.x0 - px, R.y0 - py, R.x1 + px, R.y1 + 6);
    if (pad(S.towel.rect, 0, 0)) return { kind: 'linen', item: 'towel' };
    if (pad(S.pillow.rect, 0, 0)) return { kind: 'linen', item: 'pillow' };
    if (pad(S.bin.rect, 8, 14)) return { kind: 'bin' };
    const st = s.stations || new Set();
    // The basket shelf sits between the kitchen and the luggage rack, so it
    // is checked first and the rack's padding only reaches up to it.
    if (st.has('baskets') && inRect(p, S.baskets.rect.x0 - 2, S.baskets.rect.y0 + 4, S.baskets.rect.x1 + 2, S.baskets.rect.y1)) return { kind: 'baskets' };
    if (pad(S.rack.rect, 4, 30)) return { kind: 'rack' };
    if (st.has('desk') && pad(S.desk.rect, 0, 4)) return { kind: 'desk' };
    if (st.has('coffee') && pad(S.coffee.rect, 0, 4)) return { kind: 'coffee' };
    if (st.has('maintenance') && pad(S.tools.rect, 0, 4)) return { kind: 'tools' };
    if (st.has('laundry') && S.press && pad(S.press.rect, 0, 4)) return { kind: 'press' };
    if (st.has('kitchen') && pad(S.kitchen.rect, 0, 4)) return { kind: 'kitchen' };
    // The boardwalk's beach shack, up on the sun deck: picked up like linen.
    if (st.has('shack')) for (const item of SHACK) if (S[item] && pad(S[item].rect, 0, 4)) return { kind: 'linen', item };
    // The canyon motor lodge's patio cooler, up on the roof patio: the same.
    if (st.has('cooler')) for (const item of COOLER) if (S[item] && pad(S[item].rect, 0, 4)) return { kind: 'linen', item };
    // The castle inn's crypt cupboard, down in the crypt: the same.
    if (st.has('cupboard')) for (const item of CUPBOARD) if (S[item] && pad(S[item].rect, 0, 4)) return { kind: 'linen', item };
    // The treetop lodge's canopy post, out on the rope bridge: two shelves,
    // so no padding up or down between them.
    if (st.has('canopy')) for (const item of CANOPY) if (S[item] && pad(S[item].rect, 0, 0)) return { kind: 'linen', item };
    if (st.has('hut')) for (const item of HUT) if (S[item] && pad(S[item].rect, 0, 0)) return { kind: 'linen', item };
    // Chapter 2's River Road stations (deck locker, pie safe, bathhouse,
    // signal box, porter's stand): two shelves each, like the canopy post.
    for (const st2 of ['locker', 'piesafe', 'bathhouse', 'signalbox', 'porter']) if (st.has(st2)) for (const item of UPSTAIRS_ITEMS[st2]) if (S[item] && pad(S[item].rect, 0, 0)) return { kind: 'linen', item };
    // The supply chute's hatch and the mail tube's mouth, on the lobby's back wall.
    if (S.chute && pad(S.chute.rect, 0, 0)) return { kind: 'chute' };
    if (S.tube && pad(S.tube.rect, 0, 0)) return { kind: 'tube' };
    return null;
  }

  // A job's number can sit on the station next door. A tap inside that
  // station's own box is for the station; the chips along the bottom still
  // cancel the job.
  function otherStation(s, p, target) {
    const st = stationAt(s, p);
    if (!st || (st.kind === target?.kind && st.item === target.item)) return false;
    const R = s.layout.stations[st.item || st.kind].rect;
    return inRect(p, R.x0, R.y0, R.x1, R.y1);
  }

  function partyAt(s, p) {
    const y = s.layout.floorY[0];
    let best = null;
    for (const g of s.parties) {
      if (g.state !== 'lobby' && g.state !== 'arriving') continue;
      if (g.f !== 0 || g.climb) continue; // still on the way back down after an undo
      if (Math.abs(g.x - p.x) < 22 && p.y > y - 72 && p.y < y + 8) {
        if (!best || Math.abs(g.x - p.x) < Math.abs(best.x - p.x)) best = g;
      }
    }
    return best;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (game.renovating()) return renovateTap(point(e));
    const s = game.shift();
    if (!s || !(game.playing() || game.coachPass(point(e)))) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    const p = point(e);

    if (inRect(p, 4, 6, 150, 58)) return game.pause(); // pause button and clock
    if (renderer.undoAt(p)) {
      ui.selected = null;
      return void undoLast(s);
    }
    const egg = renderer.eggAt(s, p);
    if (egg) return game.egg(egg, s);

    // Tap an item on the cart to send it to the discard bin.
    const slot = renderer.cartSlotAt(p);
    if (slot != null) {
      const it = s.owner.carry[slot];
      if (it && !s.queue.some((j) => j.target.kind === 'bin' && j.target.itemId === it.id)) {
        queueJob(s, { kind: 'bin', itemId: it.id });
      }
      return;
    }
    const chip = renderer.chipSpots().find((c) => near(c, p, 19));
    if (chip) return void cancelJob(s, chip.i);
    const badge = renderer.badgeSpots(s).find((b) => near(b, p, 18));
    if (badge && !otherStation(s, p, s.queue[badge.i]?.target)) return void cancelJob(s, badge.i);

    const party = partyAt(s, p);
    if (party) {
      if (press && press.id !== e.pointerId) return; // another finger already has a guest
      press = { partyId: party.id, sx: p.x, sy: p.y, id: e.pointerId };
      return;
    }

    const room = roomAt(s, p);
    if (room) {
      if (ui.selected && assignParty(s, ui.selected, room.id)) {
        ui.selected = null;
        return;
      }
      ui.selected = null;
      queueJob(s, { kind: 'room', id: room.id });
      return;
    }

    const st = stationAt(s, p);
    if (st) {
      queueJob(s, st);
      return;
    }
    ui.selected = null;
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!press || e.pointerId !== press.id) return;
    const p = point(e);
    if (!ui.drag && Math.hypot(p.x - press.sx, p.y - press.sy) > DRAG_START) {
      ui.drag = { partyId: press.partyId, active: true, x: p.x, y: p.y };
      ui.selected = null;
    }
    if (ui.drag) {
      ui.drag.x = p.x;
      ui.drag.y = p.y;
    }
  });

  const end = (e) => {
    if (!press || e.pointerId !== press.id) return;
    const s = game.shift();
    if (ui.drag) {
      // Drop on the room under the guest's feet (drawn just above the finger).
      const room = roomAt(s, { x: ui.drag.x, y: ui.drag.y - 14 }) || roomAt(s, ui.drag);
      const took = room && assignParty(s, press.partyId, room.id);
      // A room that can't take them says so: the door shakes (js/render.js).
      if (room && !took && s.rooms.find((r) => r.id === room.id).state !== 'free') s.events.push({ kind: 'roomTaken', roomId: room.id });
    } else {
      // With a coffee on the cart (or on its way), a tap on a waiting party
      // pours it for them; otherwise a tap selects the party for rooming.
      const cup = s.owner.carry.some((i) => i.kind === 'coffee') || s.queue.some((j) => j.target.kind === 'coffee');
      const pouring = s.queue.some((j) => j.target.kind === 'party' && j.target.id === press.partyId);
      if (cup && !pouring) queueJob(s, { kind: 'party', id: press.partyId });
      else ui.selected = ui.selected === press.partyId ? null : press.partyId;
    }
    ui.drag = null;
    press = null;
  };
  canvas.addEventListener('pointerup', end);
  const lost = (e) => { if (press && e.pointerId === press.id) ui.letGo(); };
  canvas.addEventListener('pointercancel', lost);
  canvas.addEventListener('lostpointercapture', lost); // (after a lift too, when it has nothing left to do)

  // Forget a selection once that party has left the lobby.
  ui.tidy = (s) => {
    const p = ui.selected && partyById(s, ui.selected);
    if (ui.selected && (!p || (p.state !== 'lobby' && p.state !== 'arriving'))) ui.selected = null;
    const d = ui.drag && partyById(s, ui.drag.partyId);
    if (ui.drag && (!d || (d.state !== 'lobby' && d.state !== 'arriving'))) {
      ui.drag = null;
      press = null;
    }
  };
  // The phone took the touch away, or the shift paused under it: the player
  // never let go, so the guest goes back in line.
  ui.letGo = () => {
    ui.drag = null;
    press = null;
  };
  ui.reset = () => {
    ui.letGo();
    ui.selected = null;
  };
  return ui;
}
