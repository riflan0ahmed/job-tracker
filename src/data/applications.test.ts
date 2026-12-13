import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { loadApplications, type JobApplication } from './applications';

const STORAGE_KEY = 'job-applications';

const valid: JobApplication = {
  id: '1',
  company: 'Acme',
  role: 'Engineer',
  appliedDate: '2026-01-15',
  status: 'Applied',
};

// Tests share one localStorage (`isolate: false`), so start and end clean.
beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('loadApplications', () => {
  test('missing data loads as an empty list', () => {
    const result = loadApplications();
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.applications).toEqual([]);
  });

  test.each([
    ['invalid JSON', '[{"id":'],
    ['an object instead of a list', JSON.stringify({ ...valid })],
    ['null in the list', JSON.stringify([valid, null])],
    ['a missing field', JSON.stringify([{ ...valid, role: undefined }])],
    ['a field with the wrong type', JSON.stringify([{ ...valid, company: 42 }])],
    ['an unknown status', JSON.stringify([{ ...valid, status: 'Rejected' }])],
  ])('%s returns an error and leaves the stored text unchanged', (_, raw) => {
    localStorage.setItem(STORAGE_KEY, raw);

    const result = loadApplications();

    expect(result.ok).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  test('an outdated save is rejected without overwriting', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([valid]));
    const result = loadApplications();
    if (!result.ok) throw new Error('expected a successful load');

    // Another tab saves after this load.
    const newer = JSON.stringify([valid, { ...valid, id: '2' }]);
    localStorage.setItem(STORAGE_KEY, newer);

    expect(() => result.save([])).toThrow();
    expect(localStorage.getItem(STORAGE_KEY)).toBe(newer);
  });
});
