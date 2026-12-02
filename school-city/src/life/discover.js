import * as __glob0 from "./birds/characters.behaviour.js";
import * as __glob1 from "./birds/gull.behaviour.js";
import * as __glob2 from "./birds/pigeon.behaviour.js";
import * as __glob3 from "./birds/swift.behaviour.js";
import * as __glob4 from "./boats/fishing-boat.behaviour.js";
import * as __glob5 from "./boats/rowboat.behaviour.js";
import * as __glob6 from "./boats/rower.behaviour.js";
import * as __glob7 from "./boats/sailboat.behaviour.js";
import * as __glob8 from "./doors/door-leaf.behaviour.js";
import * as __glob9 from "./dusk/beam.behaviour.js";
import * as __glob10 from "./dusk/window-light.behaviour.js";
import * as __glob11 from "./mechanisms/bell.behaviour.js";
import * as __glob12 from "./mechanisms/clock.behaviour.js";
import * as __glob13 from "./mechanisms/mill-cap.behaviour.js";
import * as __glob14 from "./mechanisms/sign.behaviour.js";
import * as __glob15 from "./mechanisms/water-jet.behaviour.js";
import * as __glob16 from "./minest/movers.behaviour.js";
import * as __glob17 from "./sky/balloon.behaviour.js";
import * as __glob18 from "./sky/cloud.behaviour.js";
import * as __glob19 from "./small/cat.behaviour.js";
import * as __glob20 from "./small/chicken.behaviour.js";
import * as __glob21 from "./small/grazer.behaviour.js";
import * as __glob22 from "./small/insect.behaviour.js";
import * as __glob23 from "./small/leaf.behaviour.js";
import * as __glob24 from "./small/sheep.behaviour.js";
import * as __glob25 from "./structures/water-wheel.behaviour.js";
import * as __glob26 from "./water/water-ring.behaviour.js";
import * as __glob27 from "./wind/sails.behaviour.js";
import * as __glob28 from "./wind/smoke.behaviour.js";
import * as __glob29 from "./wind/weathervane.behaviour.js";
import * as __glob30 from "./birds/scare.system.js";
import * as __glob31 from "./dusk/lamps.system.js";
import * as __glob32 from "./dusk/silhouette.system.js";
import * as __glob33 from "./feedback/feedback.system.js";
import * as __glob34 from "./fx/fx.system.js";
import * as __glob35 from "./mischief/brigade.system.js";
import * as __glob36 from "./mischief/lightning.system.js";
import * as __glob37 from "./mischief/mischief.system.js";
import * as __glob38 from "./mischief/nuke.system.js";
import * as __glob39 from "./mischief/shipwreck.system.js";
import * as __glob40 from "./mischief/sound.system.js";
import * as __glob41 from "./mischief/thrown.system.js";
import * as __glob42 from "./mischief/ufo.system.js";
import * as __glob43 from "./people/garrison.system.js";
import * as __glob44 from "./people/people.system.js";
import * as __glob45 from "./port/port.system.js";
import * as __glob46 from "./raid/raid.system.js";
import * as __glob47 from "./raid/sound.system.js";
import * as __glob48 from "./seasons/festival.system.js";
import * as __glob49 from "./ships/ferry.system.js";
import * as __glob50 from "./ships/harbour.system.js";
import * as __glob51 from "./ships/launched-news.system.js";
import * as __glob52 from "./sound/sound.system.js";
import * as __glob53 from "./town/talk.system.js";
import { collectExports } from '../core/discover.js';
import { isBehaviour, isSystem } from './api.js';
const behaviourModules = ({
  "/src/life/birds/characters.behaviour.ts": __glob0,
  "/src/life/birds/gull.behaviour.ts": __glob1,
  "/src/life/birds/pigeon.behaviour.ts": __glob2,
  "/src/life/birds/swift.behaviour.ts": __glob3,
  "/src/life/boats/fishing-boat.behaviour.ts": __glob4,
  "/src/life/boats/rowboat.behaviour.ts": __glob5,
  "/src/life/boats/rower.behaviour.ts": __glob6,
  "/src/life/boats/sailboat.behaviour.ts": __glob7,
  "/src/life/doors/door-leaf.behaviour.ts": __glob8,
  "/src/life/dusk/beam.behaviour.ts": __glob9,
  "/src/life/dusk/window-light.behaviour.ts": __glob10,
  "/src/life/mechanisms/bell.behaviour.ts": __glob11,
  "/src/life/mechanisms/clock.behaviour.ts": __glob12,
  "/src/life/mechanisms/mill-cap.behaviour.ts": __glob13,
  "/src/life/mechanisms/sign.behaviour.ts": __glob14,
  "/src/life/mechanisms/water-jet.behaviour.ts": __glob15,
  "/src/life/minest/movers.behaviour.ts": __glob16,
  "/src/life/sky/balloon.behaviour.ts": __glob17,
  "/src/life/sky/cloud.behaviour.ts": __glob18,
  "/src/life/small/cat.behaviour.ts": __glob19,
  "/src/life/small/chicken.behaviour.ts": __glob20,
  "/src/life/small/grazer.behaviour.ts": __glob21,
  "/src/life/small/insect.behaviour.ts": __glob22,
  "/src/life/small/leaf.behaviour.ts": __glob23,
  "/src/life/small/sheep.behaviour.ts": __glob24,
  "/src/life/structures/water-wheel.behaviour.ts": __glob25,
  "/src/life/water/water-ring.behaviour.ts": __glob26,
  "/src/life/wind/sails.behaviour.ts": __glob27,
  "/src/life/wind/smoke.behaviour.ts": __glob28,
  "/src/life/wind/weathervane.behaviour.ts": __glob29
});
const systemModules = ({
  "/src/life/birds/scare.system.ts": __glob30,
  "/src/life/dusk/lamps.system.ts": __glob31,
  "/src/life/dusk/silhouette.system.ts": __glob32,
  "/src/life/feedback/feedback.system.ts": __glob33,
  "/src/life/fx/fx.system.ts": __glob34,
  "/src/life/mischief/brigade.system.ts": __glob35,
  "/src/life/mischief/lightning.system.ts": __glob36,
  "/src/life/mischief/mischief.system.ts": __glob37,
  "/src/life/mischief/nuke.system.ts": __glob38,
  "/src/life/mischief/shipwreck.system.ts": __glob39,
  "/src/life/mischief/sound.system.ts": __glob40,
  "/src/life/mischief/thrown.system.ts": __glob41,
  "/src/life/mischief/ufo.system.ts": __glob42,
  "/src/life/people/garrison.system.ts": __glob43,
  "/src/life/people/people.system.ts": __glob44,
  "/src/life/port/port.system.ts": __glob45,
  "/src/life/raid/raid.system.ts": __glob46,
  "/src/life/raid/sound.system.ts": __glob47,
  "/src/life/seasons/festival.system.ts": __glob48,
  "/src/life/ships/ferry.system.ts": __glob49,
  "/src/life/ships/harbour.system.ts": __glob50,
  "/src/life/ships/launched-news.system.ts": __glob51,
  "/src/life/sound/sound.system.ts": __glob52,
  "/src/life/town/talk.system.ts": __glob53
});
export function collectBehaviours(modules) {
    const found = collectExports(modules, isBehaviour).map((b)=>b.item);
    const seen = new Set();
    for (const b of found){
        const k = `${b.category}:${b.type}`;
        if (seen.has(k)) throw new Error(`two behaviours animate the ${b.category} type '${b.type}'`);
        seen.add(k);
    }
    return found;
}
export function collectSystems(modules) {
    const found = collectExports(modules, isSystem).map((s)=>s.item);
    const seen = new Set();
    for (const s of found){
        if (seen.has(s.id)) throw new Error(`two systems share the id '${s.id}'`);
        seen.add(s.id);
    }
    return found.sort((a, b)=>(a.order ?? 0) - (b.order ?? 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
let behaviours = null;
let systems = null;
export function allBehaviours() {
    return behaviours ??= collectBehaviours(behaviourModules);
}
export function allSystems() {
    return systems ??= collectSystems(systemModules);
}
