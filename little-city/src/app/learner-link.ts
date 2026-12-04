// The learner kept with the Minest account (minest; not upstream). School City runs in a frame of Minest (My World's
// City mode, or the web page's full-screen view); tools/city-mode/city-mode.js in that page keeps one copy of the
// learner in MinestKnowledge ('uv:school:learner', synced with the rest of My World when signed in). Messages:
//
//   to Minest    { type: 'minest-school', op: 'hello' }            asks for the learner kept there
//                { type: 'minest-school', op: 'save', data }       the merged learner (src/school/learner-sync.ts), after a change
//   from Minest  { type: 'minest-school', op: 'learner', data }    answers hello ('' when none is kept yet)
//
// The answer is merged into this device's copy before the panels read it, and what this device does goes back. Opened
// on its own (no frame, or a page that does not answer) nothing is sent and the learner stays this device's only.

import { applyBundle, encodeBundle, mergeBundles, readBundle, snapshot } from '@/school/learner-sync';

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

const framed = (() => {
  try {
    return window.parent !== window;
  } catch {
    return false;
  }
})();
const HELLO_MS = 2500;
const SEND_MS = 8000;

const post = (op: string, extra: Record<string, unknown> = {}): void => {
  // the app's page is a file whose origin is "null", which no targetOrigin names; the reply is only taken from the parent
  if (framed) window.parent.postMessage({ type: 'minest-school', op, ...extra }, '*');
};

/** Asks the page around this one for the learner: its text, or null when nobody answers. Ask early, use later. */
export function askLearner(ms = HELLO_MS): Promise<string | null> {
  if (!framed) return Promise.resolve(null);
  return new Promise((resolve) => {
    const on = (e: MessageEvent): void => {
      const m = e.data as Record<string, unknown> | null;
      if (e.source !== window.parent || !m || typeof m !== 'object' || m.type !== 'minest-school' || m.op !== 'learner') return;
      done(typeof m.data === 'string' ? m.data : '');
    };
    const timer = setTimeout(() => done(null), ms);
    const done = (v: string | null): void => {
      clearTimeout(timer);
      window.removeEventListener('message', on);
      resolve(v);
    };
    window.addEventListener('message', on);
    post('hello');
  });
}

/**
 * Merges the learner Minest keeps into this device's (before anything reads it), and from then on sends this device's
 * back whenever it has changed. `answers` is where the learned skills are kept when that is not `store`.
 */
export async function linkLearner(asked: Promise<string | null>, store: Store, answers: Store = store): Promise<boolean> {
  const kept = await asked;
  if (kept === null || !store) return false;
  try {
    applyBundle(store, mergeBundles(snapshot(store, answers), readBundle(kept)), answers);
  } catch {
    return false;
  }
  let last = kept;
  const send = (): void => {
    try {
      const s = encodeBundle(snapshot(store, answers));
      if (s !== last) post('save', { data: (last = s) });
    } catch {
      // the next time round
    }
  };
  send();
  setInterval(send, SEND_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') send();
  });
  window.addEventListener('pagehide', send);
  return true;
}
