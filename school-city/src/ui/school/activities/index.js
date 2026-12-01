import { dragSort } from './kinds/drag-sort.js';
import { launch } from './kinds/launch.js';
import { pairConnect } from './kinds/pair-connect.js';
import { sliderMatch } from './kinds/slider-match.js';
import { registerKind } from './registry.js';
for (const kind of [
    sliderMatch,
    dragSort,
    pairConnect,
    launch
])registerKind(kind);
export { getKind, kindIds } from './registry.js';
