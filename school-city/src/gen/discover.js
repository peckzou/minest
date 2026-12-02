import * as __glob0 from "./arch/arch.gen.js";
import * as __glob1 from "./dock/dock.gen.js";
import * as __glob2 from "./fence/fence.gen.js";
import * as __glob3 from "./floor/field.gen.js";
import * as __glob4 from "./floor/garden.gen.js";
import * as __glob5 from "./floor/path.gen.js";
import * as __glob6 from "./floor/plaza.gen.js";
import * as __glob7 from "./fountain/fountain.gen.js";
import * as __glob8 from "./house/house.gen.js";
import * as __glob9 from "./lighthouse/lighthouse.gen.js";
import * as __glob10 from "./marble/marble.gen.js";
import * as __glob11 from "./pillar/pillar.gen.js";
import * as __glob12 from "./stairs/stairs.gen.js";
import * as __glob13 from "./stall/stall.gen.js";
import * as __glob14 from "./support/supports.gen.js";
import * as __glob15 from "./terrain/terrain.gen.js";
import * as __glob16 from "./tower/tower.gen.js";
import * as __glob17 from "./tree/tree.gen.js";
import * as __glob18 from "./wall/wall.gen.js";
import * as __glob19 from "./windmill/windmill.gen.js";
import * as __glob20 from "../parts/actors/birds/bird-wing.part.js";
import * as __glob21 from "../parts/actors/birds/gull.part.js";
import * as __glob22 from "../parts/actors/birds/pigeon.part.js";
import * as __glob23 from "../parts/actors/birds/small-bird.part.js";
import * as __glob24 from "../parts/actors/birds/swift.part.js";
import * as __glob25 from "../parts/actors/boats/boat-sail.part.js";
import * as __glob26 from "../parts/actors/boats/fishing-boat.part.js";
import * as __glob27 from "../parts/actors/boats/mooring-line.part.js";
import * as __glob28 from "../parts/actors/boats/rowboat.part.js";
import * as __glob29 from "../parts/actors/boats/rower.part.js";
import * as __glob30 from "../parts/actors/boats/sailboat.part.js";
import * as __glob31 from "../parts/actors/boats/water-ring.part.js";
import * as __glob32 from "../parts/actors/doors/door-leaf.part.js";
import * as __glob33 from "../parts/actors/dusk/beam-glow.part.js";
import * as __glob34 from "../parts/actors/dusk/lighthouse-beam.part.js";
import * as __glob35 from "../parts/actors/dusk/window-light.part.js";
import * as __glob36 from "../parts/actors/dust-ring.part.js";
import * as __glob37 from "../parts/actors/mechanisms/bell.part.js";
import * as __glob38 from "../parts/actors/mechanisms/clock-hands.part.js";
import * as __glob39 from "../parts/actors/mechanisms/mill-cap.part.js";
import * as __glob40 from "../parts/actors/mechanisms/water-jet.part.js";
import * as __glob41 from "../parts/actors/puff.part.js";
import * as __glob42 from "../parts/actors/ships/barge.part.js";
import * as __glob43 from "../parts/actors/ships/cog.part.js";
import * as __glob44 from "../parts/actors/ships/fittings.part.js";
import * as __glob45 from "../parts/actors/ships/freighter.part.js";
import * as __glob46 from "../parts/actors/ships/galleon.part.js";
import * as __glob47 from "../parts/actors/ships/galley.part.js";
import * as __glob48 from "../parts/actors/ships/oars.part.js";
import * as __glob49 from "../parts/actors/ships/sail.part.js";
import * as __glob50 from "../parts/actors/ships/tug.part.js";
import * as __glob51 from "../parts/actors/sky/sky.part.js";
import * as __glob52 from "../parts/actors/small/animals.part.js";
import * as __glob53 from "../parts/actors/small/cat.part.js";
import * as __glob54 from "../parts/actors/small/small.part.js";
import * as __glob55 from "../parts/actors/sparkle.part.js";
import * as __glob56 from "../parts/actors/wind/smoke.part.js";
import * as __glob57 from "../parts/actors/wind/weathervane.part.js";
import * as __glob58 from "../parts/ground/bollard.part.js";
import * as __glob59 from "../parts/ground/dock-crane.part.js";
import * as __glob60 from "../parts/ground/dock-goods.part.js";
import * as __glob61 from "../parts/ground/dock-pile.part.js";
import * as __glob62 from "../parts/ground/pier-head.part.js";
import * as __glob63 from "../parts/ground/railing.part.js";
import * as __glob64 from "../parts/ground/ramp.part.js";
import * as __glob65 from "../parts/ground/slip-rail.part.js";
import * as __glob66 from "../parts/ground/slipway.part.js";
import * as __glob67 from "../parts/ground/terrain-steps.part.js";
import * as __glob68 from "../parts/minest/minest.part.js";
import * as __glob69 from "../parts/minest/movers.part.js";
import * as __glob70 from "../parts/openings/arcade.part.js";
import * as __glob71 from "../parts/openings/awning.part.js";
import * as __glob72 from "../parts/openings/balcony.part.js";
import * as __glob73 from "../parts/openings/chimney.part.js";
import * as __glob74 from "../parts/openings/corner-oriel.part.js";
import * as __glob75 from "../parts/openings/door.part.js";
import * as __glob76 from "../parts/openings/dormer.part.js";
import * as __glob77 from "../parts/openings/finial.part.js";
import * as __glob78 from "../parts/openings/flower-box.part.js";
import * as __glob79 from "../parts/openings/hanging-sign.part.js";
import * as __glob80 from "../parts/openings/portico.part.js";
import * as __glob81 from "../parts/openings/role-prop.part.js";
import * as __glob82 from "../parts/openings/trail.part.js";
import * as __glob83 from "../parts/openings/vista.part.js";
import * as __glob84 from "../parts/openings/windmill-sails.part.js";
import * as __glob85 from "../parts/openings/window.part.js";
import * as __glob86 from "../parts/people/figure.part.js";
import * as __glob87 from "../parts/people/garrison.part.js";
import * as __glob88 from "../parts/people/resident.part.js";
import * as __glob89 from "../parts/people/specimen.part.js";
import * as __glob90 from "../parts/port/container.part.js";
import * as __glob91 from "../parts/port/crane.part.js";
import * as __glob92 from "../parts/port/port-deck.part.js";
import * as __glob93 from "../parts/port/port-mast.part.js";
import * as __glob94 from "../parts/port/port-office.part.js";
import * as __glob95 from "../parts/port/port-stack.part.js";
import * as __glob96 from "../parts/props/bailey.part.js";
import * as __glob97 from "../parts/props/beach-find.part.js";
import * as __glob98 from "../parts/props/bike.part.js";
import * as __glob99 from "../parts/props/boulder.part.js";
import * as __glob100 from "../parts/props/commons.part.js";
import * as __glob101 from "../parts/props/country.part.js";
import * as __glob102 from "../parts/props/court.part.js";
import * as __glob103 from "../parts/props/festival.part.js";
import * as __glob104 from "../parts/props/flag.part.js";
import * as __glob105 from "../parts/props/flower-bed.part.js";
import * as __glob106 from "../parts/props/garden-fence.part.js";
import * as __glob107 from "../parts/props/green.part.js";
import * as __glob108 from "../parts/props/guardian.part.js";
import * as __glob109 from "../parts/props/hanging-lantern.part.js";
import * as __glob110 from "../parts/props/lamp.part.js";
import * as __glob111 from "../parts/props/landmarks.part.js";
import * as __glob112 from "../parts/props/laundry-line.part.js";
import * as __glob113 from "../parts/props/lily-pads.part.js";
import * as __glob114 from "../parts/props/park.part.js";
import * as __glob115 from "../parts/props/plots.part.js";
import * as __glob116 from "../parts/props/reeds.part.js";
import * as __glob117 from "../parts/props/retaining-wall.part.js";
import * as __glob118 from "../parts/props/street.part.js";
import * as __glob119 from "../parts/props/structures.part.js";
import * as __glob120 from "../parts/props/town.part.js";
import * as __glob121 from "../parts/props/tuft.part.js";
import * as __glob122 from "../parts/props/wall.part.js";
import * as __glob123 from "../parts/props/yard.part.js";
import * as __glob124 from "../parts/structures/fronts.part.js";
import * as __glob125 from "../parts/structures/mill.part.js";
import { collectExports } from '../core/discover.js';
import { createGeneratorRegistry, createPartRegistry, isGenerator, isLayer, isPart } from './api.js';
import { withDamage } from './damage/damage.js';
import { withFestivalStyle } from '../parts/props/spring-festival.js';
import { fallbackGenerator, fallbackPart } from './fallback.js';
const genModules = ({
  "/src/gen/arch/arch.gen.ts": __glob0,
  "/src/gen/dock/dock.gen.ts": __glob1,
  "/src/gen/fence/fence.gen.ts": __glob2,
  "/src/gen/floor/field.gen.ts": __glob3,
  "/src/gen/floor/garden.gen.ts": __glob4,
  "/src/gen/floor/path.gen.ts": __glob5,
  "/src/gen/floor/plaza.gen.ts": __glob6,
  "/src/gen/fountain/fountain.gen.ts": __glob7,
  "/src/gen/house/house.gen.ts": __glob8,
  "/src/gen/lighthouse/lighthouse.gen.ts": __glob9,
  "/src/gen/marble/marble.gen.ts": __glob10,
  "/src/gen/pillar/pillar.gen.ts": __glob11,
  "/src/gen/stairs/stairs.gen.ts": __glob12,
  "/src/gen/stall/stall.gen.ts": __glob13,
  "/src/gen/support/supports.gen.ts": __glob14,
  "/src/gen/terrain/terrain.gen.ts": __glob15,
  "/src/gen/tower/tower.gen.ts": __glob16,
  "/src/gen/tree/tree.gen.ts": __glob17,
  "/src/gen/wall/wall.gen.ts": __glob18,
  "/src/gen/windmill/windmill.gen.ts": __glob19
});
const partModules = ({
  "/src/parts/actors/birds/bird-wing.part.ts": __glob20,
  "/src/parts/actors/birds/gull.part.ts": __glob21,
  "/src/parts/actors/birds/pigeon.part.ts": __glob22,
  "/src/parts/actors/birds/small-bird.part.ts": __glob23,
  "/src/parts/actors/birds/swift.part.ts": __glob24,
  "/src/parts/actors/boats/boat-sail.part.ts": __glob25,
  "/src/parts/actors/boats/fishing-boat.part.ts": __glob26,
  "/src/parts/actors/boats/mooring-line.part.ts": __glob27,
  "/src/parts/actors/boats/rowboat.part.ts": __glob28,
  "/src/parts/actors/boats/rower.part.ts": __glob29,
  "/src/parts/actors/boats/sailboat.part.ts": __glob30,
  "/src/parts/actors/boats/water-ring.part.ts": __glob31,
  "/src/parts/actors/doors/door-leaf.part.ts": __glob32,
  "/src/parts/actors/dusk/beam-glow.part.ts": __glob33,
  "/src/parts/actors/dusk/lighthouse-beam.part.ts": __glob34,
  "/src/parts/actors/dusk/window-light.part.ts": __glob35,
  "/src/parts/actors/dust-ring.part.ts": __glob36,
  "/src/parts/actors/mechanisms/bell.part.ts": __glob37,
  "/src/parts/actors/mechanisms/clock-hands.part.ts": __glob38,
  "/src/parts/actors/mechanisms/mill-cap.part.ts": __glob39,
  "/src/parts/actors/mechanisms/water-jet.part.ts": __glob40,
  "/src/parts/actors/puff.part.ts": __glob41,
  "/src/parts/actors/ships/barge.part.ts": __glob42,
  "/src/parts/actors/ships/cog.part.ts": __glob43,
  "/src/parts/actors/ships/fittings.part.ts": __glob44,
  "/src/parts/actors/ships/freighter.part.ts": __glob45,
  "/src/parts/actors/ships/galleon.part.ts": __glob46,
  "/src/parts/actors/ships/galley.part.ts": __glob47,
  "/src/parts/actors/ships/oars.part.ts": __glob48,
  "/src/parts/actors/ships/sail.part.ts": __glob49,
  "/src/parts/actors/ships/tug.part.ts": __glob50,
  "/src/parts/actors/sky/sky.part.ts": __glob51,
  "/src/parts/actors/small/animals.part.ts": __glob52,
  "/src/parts/actors/small/cat.part.ts": __glob53,
  "/src/parts/actors/small/small.part.ts": __glob54,
  "/src/parts/actors/sparkle.part.ts": __glob55,
  "/src/parts/actors/wind/smoke.part.ts": __glob56,
  "/src/parts/actors/wind/weathervane.part.ts": __glob57,
  "/src/parts/ground/bollard.part.ts": __glob58,
  "/src/parts/ground/dock-crane.part.ts": __glob59,
  "/src/parts/ground/dock-goods.part.ts": __glob60,
  "/src/parts/ground/dock-pile.part.ts": __glob61,
  "/src/parts/ground/pier-head.part.ts": __glob62,
  "/src/parts/ground/railing.part.ts": __glob63,
  "/src/parts/ground/ramp.part.ts": __glob64,
  "/src/parts/ground/slip-rail.part.ts": __glob65,
  "/src/parts/ground/slipway.part.ts": __glob66,
  "/src/parts/ground/terrain-steps.part.ts": __glob67,
  "/src/parts/minest/minest.part.ts": __glob68,
  "/src/parts/minest/movers.part.ts": __glob69,
  "/src/parts/openings/arcade.part.ts": __glob70,
  "/src/parts/openings/awning.part.ts": __glob71,
  "/src/parts/openings/balcony.part.ts": __glob72,
  "/src/parts/openings/chimney.part.ts": __glob73,
  "/src/parts/openings/corner-oriel.part.ts": __glob74,
  "/src/parts/openings/door.part.ts": __glob75,
  "/src/parts/openings/dormer.part.ts": __glob76,
  "/src/parts/openings/finial.part.ts": __glob77,
  "/src/parts/openings/flower-box.part.ts": __glob78,
  "/src/parts/openings/hanging-sign.part.ts": __glob79,
  "/src/parts/openings/portico.part.ts": __glob80,
  "/src/parts/openings/role-prop.part.ts": __glob81,
  "/src/parts/openings/trail.part.ts": __glob82,
  "/src/parts/openings/vista.part.ts": __glob83,
  "/src/parts/openings/windmill-sails.part.ts": __glob84,
  "/src/parts/openings/window.part.ts": __glob85,
  "/src/parts/people/figure.part.ts": __glob86,
  "/src/parts/people/garrison.part.ts": __glob87,
  "/src/parts/people/resident.part.ts": __glob88,
  "/src/parts/people/specimen.part.ts": __glob89,
  "/src/parts/port/container.part.ts": __glob90,
  "/src/parts/port/crane.part.ts": __glob91,
  "/src/parts/port/port-deck.part.ts": __glob92,
  "/src/parts/port/port-mast.part.ts": __glob93,
  "/src/parts/port/port-office.part.ts": __glob94,
  "/src/parts/port/port-stack.part.ts": __glob95,
  "/src/parts/props/bailey.part.ts": __glob96,
  "/src/parts/props/beach-find.part.ts": __glob97,
  "/src/parts/props/bike.part.ts": __glob98,
  "/src/parts/props/boulder.part.ts": __glob99,
  "/src/parts/props/commons.part.ts": __glob100,
  "/src/parts/props/country.part.ts": __glob101,
  "/src/parts/props/court.part.ts": __glob102,
  "/src/parts/props/festival.part.ts": __glob103,
  "/src/parts/props/flag.part.ts": __glob104,
  "/src/parts/props/flower-bed.part.ts": __glob105,
  "/src/parts/props/garden-fence.part.ts": __glob106,
  "/src/parts/props/green.part.ts": __glob107,
  "/src/parts/props/guardian.part.ts": __glob108,
  "/src/parts/props/hanging-lantern.part.ts": __glob109,
  "/src/parts/props/lamp.part.ts": __glob110,
  "/src/parts/props/landmarks.part.ts": __glob111,
  "/src/parts/props/laundry-line.part.ts": __glob112,
  "/src/parts/props/lily-pads.part.ts": __glob113,
  "/src/parts/props/park.part.ts": __glob114,
  "/src/parts/props/plots.part.ts": __glob115,
  "/src/parts/props/reeds.part.ts": __glob116,
  "/src/parts/props/retaining-wall.part.ts": __glob117,
  "/src/parts/props/street.part.ts": __glob118,
  "/src/parts/props/structures.part.ts": __glob119,
  "/src/parts/props/town.part.ts": __glob120,
  "/src/parts/props/tuft.part.ts": __glob121,
  "/src/parts/props/wall.part.ts": __glob122,
  "/src/parts/props/yard.part.ts": __glob123,
  "/src/parts/structures/fronts.part.ts": __glob124,
  "/src/parts/structures/mill.part.ts": __glob125
});
export function collectGenerators(modules) {
    return withDamage(createGeneratorRegistry(collectExports(modules, isGenerator).map((g)=>g.item), collectExports(modules, isLayer).map((l)=>l.item), fallbackGenerator));
}
export function collectParts(modules) {
    return withFestivalStyle(createPartRegistry(collectExports(modules, isPart).map((p)=>p.item), fallbackPart));
}
let generators = null;
let parts = null;
export function allGenerators() {
    return generators ??= collectGenerators(genModules);
}
export function allParts() {
    return parts ??= collectParts(partModules);
}
