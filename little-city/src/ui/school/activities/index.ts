// Registers every activity kind (minest). A new kind is one file in ./kinds and one line here.

import { dragSort } from './kinds/drag-sort';
import { launch } from './kinds/launch';
import { pairConnect } from './kinds/pair-connect';
import { sliderMatch } from './kinds/slider-match';
import { registerKind } from './registry';

for (const kind of [sliderMatch, dragSort, pairConnect, launch]) registerKind(kind);

export { getKind, kindIds } from './registry';
