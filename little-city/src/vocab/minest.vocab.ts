// Vocabulary added by minest for My World's buildings (src/minest/buildings.ts). Types only.

import '@/core/vocab';

declare module '@/core/vocab' {
  interface RoleVocab {
    'museum': 'house';
    'bank': 'house';
    'library': 'house';
    'cafe': 'house';
    'cinema': 'house';
    'fire-station': 'house';
    'factory': 'house';
    'hospital': 'house';
    'hotel': 'house';
    'skyscraper': 'house';
    'tea-house': 'house';
    'aquarium': 'house';
    'station': 'house';
    'blue-dome': 'house';
    'pagoda': 'tower';
    'pyramid': 'marble';
  }
  interface FeatureVocab {
    // N02: over or beside the main door, on the wall plane (cell + dir, as the door).
    'mw-front': true;
    'mw-front/museum': true;
    'mw-front/bank': true;
    'mw-front/library': true;
    'mw-front/cafe': true;
    'mw-front/cinema': true;
    'mw-front/fire-station': true;
    'mw-front/factory': true;
    'mw-front/hospital': true;
    'mw-front/hotel': true;
    'mw-front/tea-house': true;
    'mw-front/aquarium': true;
    'mw-front/station': true;
    // N02: on the middle of the main roof (cell = the roof cell; dir as a bell-cupola's).
    'mw-roof': true;
    'mw-roof/dome': true;
    'mw-roof/blue-dome': true;
    'mw-roof/antenna': true;
    'mw-roof/lantern': true;
    'mw-roof/clock': true;
    'mw-roof/star': true;
    'mw-roof/fish': true;
    'mw-roof/cross': true;
    // N02: one per storey of a pagoda (cell, no dir): the flared eaves round the top of that storey.
    'mw-tier': true;
    // N02: on a pyramid's top cell: the gilded capstone.
    'mw-capstone': true;
  }
  interface SocketVocab {
    // N02: where a moving piece of one of these hangs; its name is the piece's (src/parts/minest/movers.part.ts).
    'mw-move': true;
  }
  interface ActorVocab {
    // N03: the moving piece itself (src/life/minest/movers.behaviour.ts).
    'mw-mover': true;
    'mw-mover.piece': string;
  }
}
