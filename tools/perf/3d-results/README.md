# High-tier before and after · Chromium 156.0.8078.47

Base: `c039858d`; updated runtime: `b5b12358`. Both: SwiftShader, 880 × 640, requested DPR 1, fresh browser context per view. See [measurement method](../README-3d.md) and the original [before JSON](before.json) / [after JSON](after.json). These software-rendered timings do not predict device FPS.

Values are **before → after**. The five loads marked † use repeat-run medians; other values are from the original pass. Renderer counts are geometries / textures / draw calls.

| View | Load (ms) | Mean frame (ms) | P95 frame (ms) | Peak JS heap (MiB) | Renderer counts |
| --- | ---: | ---: | ---: | ---: | ---: |
| room:santorini | — → 2955.1 | — → 286.1 | — → 487.1 | — → 56.0 | — → 379 / 19 / 332 |
| room:manhattan | 6267.3 → 3633.4 | 494.9 → 413.4 | 819.9 → 1091.4 | 53.4 → 58.2 | 382 / 20 / 335 → 382 / 20 / 335 |
| room:alpine | 6188.6 → 3841.0 | 936.5 → 499.3 | 3249.9 → 819.8 | 115.5 → 117.6 | 385 / 18 / 338 → 385 / 18 / 338 |
| room:train | — → 4616.1 | — → 419.8 | — → 1692.9 | — → 99.8 | — → 145 / 13 / 107 |
| room:study | — → 6120.4 | — → 356.9 | — → 638.5 | — → 44.6 | — → 385 / 28 / 322 |
| room:meadow-office | 5619.6 → 3058.3 | 155.6 → 123.1 | 263.6 → 488.4 | 45.6 → 43.2 | 351 / 13 / 323 → 355 / 13 / 322 |
| room:garden-tea | 3020.6 → 2915.3 | 142.8 → 153.0 | 517.6 → 603.4 | 55.2 → 54.7 | 444 / 17 / 409 → 444 / 17 / 409 |
| room:lofoten-terrace | 2697.2 → 2769.8 | 121.1 → 124.8 | 221.7 → 647.4 | 53.7 → 49.2 | 392 / 16 / 253 → 392 / 16 / 253 |
| room:plitvice-terrace | 2859.4 → 2911.6 | 108.7 → 129.8 | 222.0 → 641.7 | 50.6 → 53.8 | 384 / 16 / 251 → 384 / 16 / 251 |
| room:bled-deck | 2116.1 → 2231.1 | 127.2 → 118.8 | 195.9 → 141.5 | 45.1 → 44.0 | 506 / 15 / 450 → 506 / 15 / 450 |
| room:hobbiton | 2844.3 → 2622.9 | 205.7 → 187.2 | 227.7 → 244.9 | 41.9 → 52.6 | 538 / 17 / 488 → 538 / 17 / 488 |
| room:cambridge-backs | 2597.5 → 2602.8 | 160.6 → 163.2 | 195.7 → 218.4 | 46.6 → 40.3 | 456 / 18 / 430 → 456 / 18 / 429 |
| room:santorini-oia | 2852.2 → 2879.8 | 182.0 → 157.2 | 254.0 → 200.5 | 44.7 → 45.1 | 422 / 14 / 386 → 422 / 14 / 386 |
| room:lauterbrunnen | 2582.3 → 2377.6 | 160.8 → 183.3 | 477.2 → 260.0 | 44.6 → 45.3 | 415 / 16 / 395 → 415 / 16 / 395 |
| room:maroon-bells | 2224.2 → 2357.8 | 118.6 → 100.8 | 207.4 → 112.3 | 44.7 → 45.2 | 405 / 16 / 354 → 405 / 16 / 354 |
| room:mt-hood | 3179.6 → 3054.6 | 170.4 → 122.2 | 261.1 → 144.0 | 42.7 → 44.7 | 413 / 15 / 401 → 413 / 15 / 399 |
| room:neuschwanstein | 3256.6 → 2157.1 | 1486.9 → 122.4 | 2025.8 → 264.1 | 43.4 → 42.6 | 399 / 15 / 348 → 399 / 15 / 348 |
| room:kings-hall | 23350.1 → 17631.0 | 602.4 → 405.6 | 1130.7 → 1050.2 | 150.5 → 130.1 | 1130 / 40 / 1061 → 1130 / 40 / 1062 |
| room:victorian | 14898.4 → 13410.9 | 319.9 → 463.2 | 819.2 → 906.3 | 103.9 → 115.8 | 1015 / 74 / 939 → 1015 / 74 / 939 |
| room:studio | 4496.0 → 4621.9 | 290.7 → 282.8 | 534.8 → 538.3 | 55.6 → 58.4 | 1194 / 33 / 647 → 1194 / 33 / 647 |
| room:living | 5637.8 → 5405.4 † | 304.3 → 274.4 | 603.3 → 551.3 | 60.9 → 59.4 | 1554 / 36 / 969 → 1554 / 36 / 969 |
| room:yard | 5768.0 → 5599.5 | 412.7 → 713.2 | 713.5 → 1560.8 | 52.0 → 63.2 | 1463 / 38 / 1089 → 1463 / 38 / 1089 |
| room:yard-back | 4717.0 → 4588.2 | 436.5 → 384.7 | 523.6 → 566.0 | 49.7 → 54.5 | 1268 / 29 / 520 → 1268 / 29 / 520 |
| room:church | 12429.9 → 12582.4 | 429.0 → 417.0 | 800.7 → 740.5 | 58.9 → 59.2 | 1219 / 65 / 1095 → 1219 / 65 / 1096 |
| clun | 2109.6 → 2170.2 | 486.3 → 475.4 | 511.2 → 497.1 | 29.4 → 31.8 | 275 / 42 / 275 → 275 / 42 / 275 |
| clun-valley | 1631.9 → 1597.1 | 188.6 → 190.3 | 208.2 → 550.2 | 36.0 → 34.4 | 389 / 54 / 341 → 389 / 54 / 341 |
| clun-house | 2577.5 → 2251.9 | 631.8 → 605.2 | 664.1 → 619.7 | 59.8 → 60.9 | 416 / 65 / 448 → 416 / 65 / 448 |
| theme-park | 7457.7 → 6409.3 † | 875.3 → 793.2 | 1123.9 → 825.8 | 495.3 → 466.5 | 3295 / 163 / 3362 → 3296 / 163 / 3362 |
| my-world-exterior | 2840.4 → 2794.1 † | 242.8 → 151.7 | 988.9 → 225.0 | 27.2 → 27.3 | 119 / 4 / 234 → 119 / 4 / 234 |
| my-world-manor | 277.3 → 268.1 † | 277.9 → 243.6 | 632.4 → 502.9 | 26.8 → 26.5 | 137 / 4 / 32 → 137 / 4 / 32 |
| my-world-castle | 432.9 → 450.2 † | 219.1 → 240.7 | 477.5 → 499.9 | 40.7 → 41.7 | 139 / 4 / 36 → 139 / 4 / 36 |
| my-world-library | 403.2 → 442.0 | 298.3 → 270.9 | 769.7 → 291.0 | 44.6 → 44.2 | 142 / 4 / 42 → 142 / 4 / 42 |
| badge-preview | 1714.6 → 1629.2 | 486.2 → 529.8 | 807.7 → 928.6 | 27.0 → 34.0 | 24 / 9 / 31 → 24 / 9 / 31 |
| badge-wall | 686.7 → 710.1 | 225.4 → 202.2 | 380.2 → 306.2 | 35.3 → 36.1 | 24 / 7 / 20 → 24 / 7 / 20 |

## High-tier load recheck

Five of the 31 comparable cold opens exceeded +10% on the original pass; none of the three room switches did. We repeated those five cold opens three times per checkout with the same probe and settings, alternating which checkout ran first. The original single samples are excluded from the repeat medians.

| View | Before samples (ms) | After samples (ms) | Median change |
| --- | --- | --- | ---: |
| theme-park | 7457.7, 6501.2, 9101.9 | 6538.8, 6409.3, 6273.9 | −14.1% |
| room:living | 6565.2, 5637.8, 5227.1 | 5405.4, 5276.2, 5621.6 | −4.1% |
| my-world-exterior | 2456.5, 2232.8, 2195.9, 3407.9, 3237.1, 3224.3 | 2402.7, 2500.8, 2524.7, 4070.0, 3153.2, 3063.4 | −1.6% |
| my-world-manor | 316.1, 260.3, 277.3 | 271.8, 255.5, 268.1 | −3.3% |
| my-world-castle | 415.7, 465.8, 432.9 | 498.7, 355.0, 450.2 | +4.0% |

Theme Park's original +58.2% did not reproduce. My World Exterior still measured +12.0% in its first three repeats, so we tested whether scheduling the first render through the visibility loop was responsible. The median delay from loop startup to the first draw was 0.8 ms before and 0.9 ms after; bypassing the wait in a browser-only diagnostic cut that interval to 0.3 ms but did not improve median time to a completed frame (2419.0 ms with the bypass vs. 2259.7 ms without it). Three more unmodified runs per checkout also did not reproduce the regression (3237.1 → 3153.2 ms). The Exterior row reports the median of all six unmodified repeats per checkout. No confirmed load regression warranted a runtime change.

## Switch from Manhattan

The unmodified baseline could not cold-open Santorini, Train or Study (see below). All three do render when switched to from Manhattan. These separate runs compare that same transition on both checkouts. Switch memory includes the starting room and the transition; load is switch-to-ready. See [before switch JSON](before-switch.json) and [after switch JSON](after-switch.json).

| View | Load (ms) | Mean frame (ms) | P95 frame (ms) | Peak JS heap (MiB) | Renderer counts |
| --- | ---: | ---: | ---: | ---: | ---: |
| room:santorini | 4212.0 → 4237.4 | 272.8 → 228.5 | 599.2 → 304.2 | 80.4 → 80.1 | 379 / 27 / 331 → 379 / 19 / 331 |
| room:train | 3745.3 → 3985.2 | 408.7 → 534.4 | 424.3 → 664.5 | 161.4 → 143.7 | 169 / 22 / 102 → 169 / 13 / 107 |
| room:study | 6115.8 → 5924.2 | 356.0 → 361.5 | 461.7 → 498.7 | 57.3 → 58.5 | 409 / 36 / 322 → 409 / 28 / 322 |

## Unavailable measurements

- Before, room:santorini: `Uncaught TypeError: Cannot read properties of undefined (reading 'p')`. No screenshot or timing was recorded.
- Before, room:train: `Uncaught TypeError: Cannot read properties of undefined (reading 'p')`. No screenshot or timing was recorded.
- Before, room:study: `Uncaught TypeError: Cannot read properties of undefined (reading 'p')`. No screenshot or timing was recorded.

## Screenshot comparisons

Each row shows the base checkout on the left and the updated checkout on the right. Animated elements and loading state can differ between independent captures. For Santorini, Train and Study both images use the separate Manhattan transition for a like-for-like comparison.

- [room:santorini through room:meadow-office](comparison-1.jpg)
- [room:garden-tea through room:cambridge-backs](comparison-2.jpg)
- [room:santorini-oia through room:kings-hall](comparison-3.jpg)
- [room:victorian through room:church](comparison-4.jpg)
- [clun through my-world-manor](comparison-5.jpg)
- [my-world-castle through badge-wall](comparison-6.jpg)
