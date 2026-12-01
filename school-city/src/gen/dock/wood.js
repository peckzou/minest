import { mixColor } from '../../parts/ground/kit.js';
import { PALETTE, rampColor } from '../../style/palette.js';
export function dockColors(color) {
    const deck = mixColor(rampColor('dock', color), PALETTE.wood, 0);
    return {
        deck,
        frame: mixColor(deck, PALETTE.trunk, 0.5),
        pile: mixColor(deck, PALETTE.trunk, 0.85),
        pale: mixColor(deck, PALETTE.sand, 0.45),
        rope: mixColor(PALETTE.sand, PALETTE.dirtDark, 0.45)
    };
}
