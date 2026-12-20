import { describe, it, expect } from 'vitest';
import { validateApplication, validateRegister, fieldErrorsFromApi } from '../utils/validation.js';
import { toDateInput, daysUntil, relativeDeadline, formatDate } from '../utils/format.js';

describe('validateApplication', () => {
  it('requires company and role', () => {
    expect(validateApplication({ company: ' ', role: '' })).toEqual({
      company: 'Company is required',
      role: 'Role is required',
    });
  });

  it('accepts http(s) links only', () => {
    expect(validateApplication({ company: 'a', role: 'b', jobUrl: 'www.x.com' }).jobUrl).toBeDefined();
    expect(validateApplication({ company: 'a', role: 'b', jobUrl: 'https://x.com/jobs/1' })).toEqual({});
  });
});

describe('validateRegister', () => {
  it('matches the server password rule', () => {
    expect(validateRegister({ name: 'Sh', email: 'a@b.co', password: 'abcdefgh' }).password).toMatch(/number/);
    expect(validateRegister({ name: 'Sh', email: 'a@b.co', password: 'abcd1234' })).toEqual({});
  });
});

describe('fieldErrorsFromApi', () => {
  it('keeps the first message per field and ignores form-level issues', () => {
    expect(
      fieldErrorsFromApi([
        { field: 'password', message: 'too short' },
        { field: 'password', message: 'needs a number' },
        { field: null, message: 'general' },
      ])
    ).toEqual({ password: 'too short' });
    expect(fieldErrorsFromApi(undefined)).toEqual({});
  });
});

describe('date helpers', () => {
  it('formats dates for date inputs and handles empties', () => {
    expect(toDateInput(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(toDateInput(null)).toBe('');
    expect(formatDate(undefined)).toBe('—');
  });

  it('describes deadlines relative to today', () => {
    const now = new Date(2026, 11, 18, 22, 0);
    expect(daysUntil(new Date(2026, 11, 19, 1, 0), now)).toBe(1);
    expect(relativeDeadline(new Date(2026, 11, 18, 9, 0), now)).toBe('Today');
    expect(relativeDeadline(new Date(2026, 11, 19), now)).toBe('Tomorrow');
    expect(relativeDeadline(new Date(2026, 11, 25), now)).toBe('In 7 days');
    expect(relativeDeadline(new Date(2026, 11, 17), now)).toBe('1 day ago');
  });
});
