import { describe, it, expect } from 'vitest';
import {
  createApplicationSchema,
  updateApplicationSchema,
  listQuerySchema,
  idParamSchema,
} from '../../src/validators/application.validator.js';
import { registerSchema } from '../../src/validators/auth.validator.js';

describe('registerSchema', () => {
  it('normalises email and accepts a valid user', () => {
    const r = registerSchema.parse({ name: '  Shubham ', email: ' Me@Mail.COM ', password: 'abc12345' });
    expect(r).toEqual({ name: 'Shubham', email: 'me@mail.com', password: 'abc12345' });
  });

  it('requires a letter and a number in the password', () => {
    expect(registerSchema.safeParse({ name: 'Sh', email: 'a@b.co', password: '12345678' }).success).toBe(false);
    expect(registerSchema.safeParse({ name: 'Sh', email: 'a@b.co', password: 'abcdefgh' }).success).toBe(false);
  });
});

describe('createApplicationSchema', () => {
  it('accepts a minimal application', () => {
    expect(createApplicationSchema.parse({ company: 'X', role: 'Y' })).toEqual({ company: 'X', role: 'Y' });
  });

  it('turns empty dates into null and parses date strings', () => {
    const r = createApplicationSchema.parse({ company: 'X', role: 'Y', deadline: '', appliedDate: '2026-12-01' });
    expect(r.deadline).toBeNull();
    expect(r.appliedDate).toBeInstanceOf(Date);
  });

  it('rejects invalid dates, non-http links and unknown fields', () => {
    const r = createApplicationSchema.safeParse({
      company: 'X',
      role: 'Y',
      deadline: 'tomorrow-ish',
      jobUrl: 'javascript:alert(1)',
      isAdmin: true,
    });
    expect(r.success).toBe(false);
    const paths = r.error.issues.map((i) => i.path.join('.') || i.code);
    expect(paths).toEqual(expect.arrayContaining(['deadline', 'jobUrl']));
    expect(r.error.issues.some((i) => i.code === 'unrecognized_keys')).toBe(true);
  });

  it('allows an empty job link', () => {
    expect(createApplicationSchema.parse({ company: 'X', role: 'Y', jobUrl: '' }).jobUrl).toBe('');
  });
});

describe('updateApplicationSchema', () => {
  it('allows partial updates but not empty ones', () => {
    expect(updateApplicationSchema.safeParse({ notes: 'hi' }).success).toBe(true);
    expect(updateApplicationSchema.safeParse({}).success).toBe(false);
  });
});

describe('listQuerySchema', () => {
  it('applies defaults and coerces numbers', () => {
    expect(listQuerySchema.parse({ page: '2' })).toEqual({
      status: 'all',
      jobType: 'all',
      search: '',
      sortBy: 'createdAt',
      order: 'desc',
      page: 2,
      limit: 10,
    });
  });

  it('caps the page size and whitelists sort fields', () => {
    expect(listQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
    expect(listQuerySchema.safeParse({ sortBy: 'password' }).success).toBe(false);
  });
});

describe('idParamSchema', () => {
  it('accepts only 24-character hex ids', () => {
    expect(idParamSchema.safeParse({ id: '507f1f77bcf86cd799439011' }).success).toBe(true);
    expect(idParamSchema.safeParse({ id: '123' }).success).toBe(false);
  });
});
