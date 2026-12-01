import { balanceScale } from './kinds/balance-scale.js';
import { blockCode } from './kinds/block-code.js';
import { bits } from './kinds/bits.js';
import { circuit } from './kinds/circuit.js';
import { clockSet } from './kinds/clock-set.js';
import { fractionCut } from './kinds/fraction-cut.js';
import { geometryDrag } from './kinds/geometry-drag.js';
import { graphPlot } from './kinds/graph-plot.js';
import { leverPulley } from './kinds/lever-pulley.js';
import { probability } from './kinds/probability.js';
import { sortAlgo } from './kinds/sort-algo.js';
import { waveTune } from './kinds/wave-tune.js';
import { dragSort } from './kinds/drag-sort.js';
import { launch } from './kinds/launch.js';
import { pairConnect } from './kinds/pair-connect.js';
import { sliderMatch } from './kinds/slider-match.js';
import { anatomyTap } from './kinds/anatomy-tap.js';
import { atomBalance } from './kinds/atom-balance.js';
import { cycleOrder } from './kinds/cycle-order.js';
import { dnaPair } from './kinds/dna-pair.js';
import { elementMerge } from './kinds/element-merge.js';
import { energyFlow } from './kinds/energy-flow.js';
import { foodWeb } from './kinds/food-web.js';
import { growSim } from './kinds/grow-sim.js';
import { labelDrag } from './kinds/label-drag.js';
import { mixer } from './kinds/mixer.js';
import { orbitSim } from './kinds/orbit-sim.js';
import { weatherDraw } from './kinds/weather-draw.js';
import { colorPaint } from './kinds/color-paint.js';
import { countTap } from './kinds/count-tap.js';
import { lighthouseSail } from './kinds/lighthouse-sail.js';
import { mapPin } from './kinds/map-pin.js';
import { memoryFlip } from './kinds/memory-flip.js';
import { pianoRhythm } from './kinds/piano-rhythm.js';
import { sentenceBuild } from './kinds/sentence-build.js';
import { strokeTrace } from './kinds/stroke-trace.js';
import { supplyDemand } from './kinds/supply-demand.js';
import { timeline } from './kinds/timeline.js';
import { seq } from './kinds/seq.js';
import { registerKind } from './registry.js';
for (const kind of [
    sliderMatch,
    dragSort,
    pairConnect,
    launch,
    balanceScale,
    blockCode,
    bits,
    circuit,
    clockSet,
    fractionCut,
    geometryDrag,
    graphPlot,
    leverPulley,
    probability,
    sortAlgo,
    waveTune,
    labelDrag,
    foodWeb,
    atomBalance,
    mixer,
    orbitSim,
    cycleOrder,
    growSim,
    elementMerge,
    anatomyTap,
    dnaPair,
    weatherDraw,
    energyFlow,
    timeline,
    mapPin,
    supplyDemand,
    pianoRhythm,
    strokeTrace,
    memoryFlip,
    countTap,
    sentenceBuild,
    lighthouseSail,
    colorPaint,
    seq
])registerKind(kind);
export { getKind, kindIds } from './registry.js';
