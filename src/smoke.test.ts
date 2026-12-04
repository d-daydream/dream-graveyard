import { describe, it, expect } from 'vitest';
import type { Dream, DreamStatus } from './types';

describe('Task 1 smoke', () => {
  it('Dream type is importable and structurally sound', () => {
    const status: DreamStatus = 'resting';
    const dream: Dream = {
      id: 'test-id',
      text: 'Learn piano.',
      status,
      positionIndex: 0,
      createdAt: Date.now(),
      resolvedAt: null,
    };
    expect(dream.status).toBe('resting');
    expect(dream.text).toBe('Learn piano.');
    expect(dream.positionIndex).toBe(0);
  });

  it('all three DreamStatus values are valid', () => {
    const statuses: DreamStatus[] = ['resting', 'remembered', 'rekindled'];
    expect(statuses).toHaveLength(3);
  });
});
