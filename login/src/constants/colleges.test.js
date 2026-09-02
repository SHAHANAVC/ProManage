import { describe, it, expect } from 'vitest';
import { colleges } from './colleges';

describe('Colleges Master Data', () => {
  it('contains non-empty list of colleges', () => {
    expect(Array.isArray(colleges)).toBe(true);
    expect(colleges.length).toBeGreaterThan(0);
  });

  it('contains string values without empty items', () => {
    colleges.forEach(college => {
      expect(typeof college).toBe('string');
      expect(college.trim().length).toBeGreaterThan(0);
    });
  });
});
