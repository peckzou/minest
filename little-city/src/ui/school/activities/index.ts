// Registers every activity kind (minest). A new kind is one file in ./kinds and one line here.

import { balanceScale } from './kinds/balance-scale';
import { blockCode } from './kinds/block-code';
import { bits } from './kinds/bits';
import { circuit } from './kinds/circuit';
import { clockSet } from './kinds/clock-set';
import { fractionCut } from './kinds/fraction-cut';
import { geometryDrag } from './kinds/geometry-drag';
import { graphPlot } from './kinds/graph-plot';
import { leverPulley } from './kinds/lever-pulley';
import { probability } from './kinds/probability';
import { sortAlgo } from './kinds/sort-algo';
import { waveTune } from './kinds/wave-tune';
import { dragSort } from './kinds/drag-sort';
import { launch } from './kinds/launch';
import { pairConnect } from './kinds/pair-connect';
import { sliderMatch } from './kinds/slider-match';
import { anatomyTap } from './kinds/anatomy-tap';
import { atomBalance } from './kinds/atom-balance';
import { cycleOrder } from './kinds/cycle-order';
import { dnaPair } from './kinds/dna-pair';
import { elementMerge } from './kinds/element-merge';
import { energyFlow } from './kinds/energy-flow';
import { foodWeb } from './kinds/food-web';
import { growSim } from './kinds/grow-sim';
import { labelDrag } from './kinds/label-drag';
import { mixer } from './kinds/mixer';
import { orbitSim } from './kinds/orbit-sim';
import { weatherDraw } from './kinds/weather-draw';
import { colorPaint } from './kinds/color-paint';
import { countTap } from './kinds/count-tap';
import { lighthouseSail } from './kinds/lighthouse-sail';
import { mapPin } from './kinds/map-pin';
import { memoryFlip } from './kinds/memory-flip';
import { pianoRhythm } from './kinds/piano-rhythm';
import { sentenceBuild } from './kinds/sentence-build';
import { strokeTrace } from './kinds/stroke-trace';
import { supplyDemand } from './kinds/supply-demand';
import { timeline } from './kinds/timeline';
import { seq } from './kinds/seq';
import { registerKind } from './registry';

for (const kind of [
  sliderMatch, dragSort, pairConnect, launch,
  balanceScale, blockCode, bits, circuit, clockSet, fractionCut, geometryDrag, graphPlot, leverPulley, probability, sortAlgo, waveTune,
  labelDrag, foodWeb, atomBalance, mixer, orbitSim, cycleOrder, growSim, elementMerge, anatomyTap, dnaPair, weatherDraw, energyFlow,
  timeline, mapPin, supplyDemand, pianoRhythm, strokeTrace, memoryFlip, countTap, sentenceBuild, lighthouseSail, colorPaint, seq,
]) registerKind(kind);

export { getKind, kindIds } from './registry';
