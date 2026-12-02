// Minest's console (minest, not upstream): inside My World the town is one half of the screen and Minest's console
// the other. `?console=1` in a frame: the town comes from the page around it and every save goes back to it (an
// island of My World keeps its own town; nothing is read from or written to this browser's towns), the game's own
// tray is put away, and the console's keys arrive as messages. tools/city-mode/city-mode.js is the other side.
//
//   to Minest    { type: 'minest-city', op }
//     hello                              the page is up and asks for its town
//     ready   { v, drawers, buildings }             what can be held: [{ id, label, items: [{ id, label, hint, icon }] }]
//     state   { … }                      what is held and can be done, whenever it changes
//     save    { town }                   the town as a code (world/save.ts), a moment after every change
//     replace { town }                   the town that is about to give way to another (New island, a file opened)
//     answers { value }                  the skills panel's answers
//     look    { coat, time, season, weather }   how it is painted and lit now, when the console changed it
//     lang    { lang }                   another language was chosen (the page reloads in it)
//     building { cell, cells, columns, floors, kind, role }   a building was tapped while going in
//     decor { rows }                     what is set out from the backpack, after every change
//     models { list }                    every model there is, in the order of models/sheets
//     nodecor { why }                    a model that could not stand there
//     stamped { id } · nostamp { why }   a building set down, or why not ('level' | 'taken' | 'outside')
//     nobuilding {}                      a tap that met no building
//     trouble { what }                   'unreadable': the town given could not be read; nothing will be saved over it
//   from Minest  { type: 'minest-city', op }
//     start   { town, start, answers }   answers hello: a code, or none and 'school' | 'island'
//     do      { act, … }                 a key of the console
//
// Only the frame's parent is listened to. What it can do is what a player can do.

import type { Lang } from '@/i18n';

export const consoleMode: boolean = new URLSearchParams(location.search).get('console') === '1' && window.parent !== window;

export interface ConsoleStart {
  town: string | null;
  start: 'school' | 'island';
  answers: string | null;
  /** The coat, the hour, the season and the weather this town was left in. */
  look: Readonly<Record<string, string>>;
  /** What is set out from the backpack: [model, x, y, z, eighth turns, scale]. */
  decor: unknown;
}
export type ConsoleAct = { act: string; [k: string]: unknown };

const HELLO_MS = 6000;

export function sendConsole(op: string, data: Record<string, unknown> = {}): void {
  // The app's page is a file: its origin is "null", which no targetOrigin names. What goes is the player's own town.
  if (consoleMode) window.parent.postMessage({ type: 'minest-city', op, ...data }, '*');
}

function listen(fn: (m: Record<string, unknown>) => void): () => void {
  const on = (e: MessageEvent): void => {
    const m = e.data as Record<string, unknown> | null;
    if (e.source === window.parent && m && typeof m === 'object' && m.type === 'minest-city') fn(m);
  };
  window.addEventListener('message', on);
  return () => window.removeEventListener('message', on);
}

/** Reads a start message; anything that is not what it should be counts as absent. */
export function readStart(m: Record<string, unknown>): ConsoleStart {
  return {
    town: typeof m.town === 'string' && m.town !== '' ? m.town : null,
    start: m.start === 'island' ? 'island' : 'school',
    answers: typeof m.answers === 'string' ? m.answers : null,
    look: Object.fromEntries(Object.entries(m.look && typeof m.look === 'object' ? m.look : {}).filter((e): e is [string, string] => typeof e[1] === 'string')),
    decor: m.decor,
  };
}

/** Asks Minest for the town; null when nobody answers (then nothing is saved either). */
export function consoleHello(ms = HELLO_MS): Promise<ConsoleStart | null> {
  if (!consoleMode) return Promise.resolve(null);
  return new Promise((resolve) => {
    const off = listen((m) => {
      if (m.op === 'start') done(readStart(m));
    });
    const timer = setTimeout(() => done(null), ms);
    const done = (s: ConsoleStart | null): void => {
      clearTimeout(timer);
      off();
      resolve(s);
    };
    sendConsole('hello');
  });
}

export function onConsoleAct(fn: (a: ConsoleAct) => void): void {
  listen((m) => {
    if (m.op === 'do' && typeof m.act === 'string') fn(m as ConsoleAct);
  });
}

/** The skills panel's answers, kept by Minest. */
export function consoleAnswers(first: string | null): Pick<Storage, 'getItem' | 'setItem'> {
  let value = first;
  return {
    getItem: () => value,
    setItem: (_k, v) => {
      value = v;
      sendConsole('answers', { value: v });
    },
  };
}

/** The town is behind a room (city-room/): nothing is drawn or moved till it is back. */
export const rest = { on: false };

export const consoleLang = (lang: Lang): void => sendConsole('lang', { lang });
