// A simple greedy player used by the tests and the balance check.
import { assignParty, queueJob } from './sim.js';
import { RULES } from './config.js';

export function botTick(s, { skill = 1 } = {}) {
  // Room waiting parties, colour matches first.
  for (const p of s.parties.filter((p) => p.state === 'lobby')) {
    const free = s.rooms.filter((r) => r.state === 'free');
    const r = free.find((r) => r.colour === p.colour) || free[0];
    if (r) assignParty(s, p.id, r.id);
  }
  if (s.queue.length > 1) return;
  const queued = (kind, id) => s.queue.some((j) => j.target.kind === kind && j.target.id === id);
  const room = (id) => !queued('room', id) && queueJob(s, { kind: 'room', id });
  for (const b of s.owner.carry) room(b.roomId);
  for (const r of s.rooms) {
    const p = s.parties.find((p) => p.id === r.partyId);
    if (p && p.state === 'checkout') room(r.id);
  }
  const free = RULES.cartSlots - s.owner.carry.length;
  const rackJobs = s.queue.filter((j) => j.target.kind === 'rack').length;
  for (let i = rackJobs; i < Math.min(free, s.rack.length); i++) queueJob(s, { kind: 'rack' });
  if (skill > 0.5) for (const r of s.rooms) if (r.state === 'dirty') room(r.id);
}
