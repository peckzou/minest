// The registry of activity kinds (minest). Kinds register themselves from ./index.ts.

import { setActLang } from '@/school/i18n-en';
import type { MountableKind } from './types';

const KINDS = new Map<string, MountableKind>();

export function registerKind(kind: MountableKind): void {
  if (KINDS.has(kind.id)) throw new Error(`activity kind registered twice: ${kind.id}`);
  // The language of the activities is set before a kind builds its first text (a default caption, an aria label).
  KINDS.set(kind.id, { ...kind, mount: (host, spec, ctx) => (setActLang(ctx.lang), kind.mount(host, spec, ctx)) });
}

export function getKind(id: string): MountableKind | undefined {
  return KINDS.get(id);
}

export function kindIds(): string[] {
  return [...KINDS.keys()];
}
