// N03 · Moving pieces (minest): an actor for every moving piece of My World's buildings, at the socket N02 declared for
// it. What they do is src/life/minest/movers.behaviour.ts; what they are, src/parts/minest/movers.part.ts.

import { defineRule } from '@/resolve/engine/api';
import { socketsOfType } from '@/resolve/facts/plan-index.fact';

export default defineRule<{ socket: string; piece: string }>({
  id: 'N03.minest-movers',
  part: 'life',
  tier: 2,
  priority: 705,
  about: 'Reads: mw-move sockets. Emits: an mw-mover actor at each, for its moving piece.',
  find: ({ facts }) => socketsOfType(facts, 'mw-move').map((s) => ({ anchor: s.cell, structure: s.structure, key: s.id, data: { socket: s.id, piece: s.name ?? '' } })),
  apply(c, out) {
    out.actor({ type: 'mw-mover', at: { socket: c.data.socket }, home: c.structure, params: { piece: c.data.piece } });
  },
});
