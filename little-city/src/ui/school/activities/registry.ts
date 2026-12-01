// The registry of activity kinds (minest). Kinds register themselves from ./index.ts.

import type { MountableKind } from './types';

const KINDS = new Map<string, MountableKind>();

export function registerKind(kind: MountableKind): void {
  if (KINDS.has(kind.id)) throw new Error(`activity kind registered twice: ${kind.id}`);
  KINDS.set(kind.id, kind);
}

export function getKind(id: string): MountableKind | undefined {
  return KINDS.get(id);
}

export function kindIds(): string[] {
  return [...KINDS.keys()];
}
