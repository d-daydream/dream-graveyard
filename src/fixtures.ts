import type { Dream } from './types';

/** Eight entries filling every slot. Test-only; never imported by production code. */
export function seededDreams(): Dream[] {
  return Array.from({ length: 8 }, (_, i) => ({
    id: `seed-${i}`,
    text: `Seeded entry number ${i} left for testing.`,
    status: 'resting' as const,
    positionIndex: i,
    createdAt: 1000 + i,
    resolvedAt: null,
  }));
}
