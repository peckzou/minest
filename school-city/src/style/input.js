import { defineStyle } from '../core/style.js';
export const INPUT = defineStyle('input', {
    clickSlop: 5,
    tapSlop: 10,
    tapMs: 250,
    longPressMs: 450,
    edgeStrip: 0.25,
    orbitYaw: 0.4,
    orbitPitch: 0.3,
    wheelZoom: 0.0015,
    pinchZoom: 0.01,
    lengthScroll: 40,
    wheelNotch: 50,
    maxMarkers: 240
}, {
    clickSlop: [
        1,
        20,
        1
    ],
    tapSlop: [
        2,
        30,
        1
    ],
    tapMs: [
        100,
        600,
        10
    ],
    longPressMs: [
        200,
        1000,
        10
    ],
    edgeStrip: [
        0.05,
        0.45,
        0.01
    ],
    orbitYaw: [
        0.1,
        1,
        0.05
    ],
    orbitPitch: [
        0.1,
        1,
        0.05
    ],
    wheelZoom: [
        0.0002,
        0.006,
        0.0001
    ],
    pinchZoom: [
        0.002,
        0.03,
        0.001
    ],
    lengthScroll: [
        10,
        120,
        1
    ],
    wheelNotch: [
        20,
        200,
        1
    ],
    maxMarkers: [
        20,
        600,
        10
    ]
});
