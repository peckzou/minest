// The shared body of a kind's mount() (minest): a stage with a paper background, a frame loop, the pointer,
// the miss callback and the sparkle celebration. A kind only describes its Scene. destroy() cancels the frame
// loop and removes the listeners and the canvas.

import { setActLang } from '@/school/i18n-en';
import { Celebration, createStage, onPointer, paintPaper, startLoop, type PointerHandlers, type Stage } from './ink';
import type { ActivityContext, Mounted } from './types';

export interface SceneApi {
  readonly stage: Stage;
  readonly ctx: ActivityContext;
  /** The player solved it: sparkles at (x, y), then ctx.onDone(). Input stops. */
  win(x: number, y: number): void;
  miss(): void;
  /** Has the player won already? */
  readonly won: boolean;
}

export interface Scene {
  /** Draws one frame on top of the paper; `t` is seconds since the mount. */
  draw(c: CanvasRenderingContext2D, w: number, h: number, dt: number, t: number): void;
  pointer: PointerHandlers;
}

/** How many scenes are mounted. The language of the activities is set while any is, and goes back to Chinese after the last. */
let live = 0;

export function mountScene(host: HTMLElement, height: number, label: string, ctx: ActivityContext, make: (api: SceneApi) => Scene): Mounted {
  live++;
  setActLang(ctx.lang);
  let stage: ReturnType<typeof createStage>;
  try {
    stage = createStage(host, height, label);
  } catch (e) {
    if (--live === 0) setActLang('zh');
    throw e;
  }
  let dead = false;
  const party = new Celebration(() => {
    if (!dead) ctx.onDone();
  }, ctx.reduceMotion);
  const api: SceneApi = {
    stage,
    ctx,
    win: (x, y) => party.start(x, y),
    miss: () => ctx.onMiss(),
    get won() {
      return party.active;
    },
  };
  const scene = make(api);
  const stopLoop = startLoop(host, (dt, t) => {
    const { c, w, h } = stage;
    paintPaper(c, w, h);
    scene.draw(c, w, h, dt, t);
    party.update(dt);
    party.draw(c);
  });
  const stopPointer = onPointer(stage.canvas, {
    down: (x, y) => !party.active && scene.pointer.down(x, y),
    move: (x, y, d) => {
      if (!party.active) scene.pointer.move(x, y, d);
    },
    up: (x, y) => scene.pointer.up(x, y),
  });
  return {
    destroy() {
      if (dead) return;
      dead = true;
      if (--live === 0) setActLang('zh');
      stopLoop();
      stopPointer();
      stage.destroy();
    },
  };
}
