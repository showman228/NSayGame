import { describe, expect, it } from 'vitest';
import { validateTemplate } from './validate';

function makeItems(count: number) {
  return Array.from({ length: count }, (_, i) => ({ name: `Item ${i + 1}` }));
}

describe('validateTemplate', () => {
  it.each([8, 10, 12, 14, 16])('accepts valid even count %d', (count) => {
    const res = validateTemplate('Premier League', makeItems(count));
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it.each([0, 6, 7, 9, 11, 13, 15, 17, 18])('rejects invalid count %d', (count) => {
    const res = validateTemplate('Premier League', makeItems(count));
    expect(res.valid).toBe(false);
  });

  it('rejects empty title', () => {
    const res = validateTemplate('   ', makeItems(8));
    expect(res.valid).toBe(false);
    expect(res.titleOk).toBe(false);
  });

  it('rejects items with blank or 1-char names', () => {
    const items = makeItems(8);
    items[3].name = 'A';
    const res = validateTemplate('Clubs', items);
    expect(res.valid).toBe(false);
    expect(res.namesOk).toBe(false);
  });
});
