import { z } from 'zod';
import { STATUSES, JOB_TYPES, WORK_MODES, SORT_FIELDS } from '../utils/constants.js';

// '' or null clears a date; anything else must parse as a date.
const optionalDate = z
  .preprocess((v) => (v === '' || v === null ? null : v), z.coerce.date({ error: 'Invalid date' }).nullable())
  .optional();

const optionalText = (max) => z.string().trim().max(max).optional();

const baseFields = {
  company: z.string().trim().min(1, 'Company is required').max(100),
  role: z.string().trim().min(1, 'Role is required').max(100),
  status: z.enum(STATUSES).optional(),
  jobType: z.enum(JOB_TYPES).optional(),
  workMode: z.enum(WORK_MODES).optional(),
  location: optionalText(100),
  jobUrl: z
    .union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Job link must be an http(s) URL' })])
    .optional(),
  stipend: optionalText(50),
  appliedDate: optionalDate,
  deadline: optionalDate,
  notes: optionalText(2000),
};

export const createApplicationSchema = z.strictObject(baseFields);

export const updateApplicationSchema = z
  .strictObject(baseFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, { message: 'Provide at least one field to update' });

export const updateStatusSchema = z.strictObject({
  status: z.enum(STATUSES),
});

export const listQuerySchema = z.object({
  status: z.enum([...STATUSES, 'all']).default('all'),
  jobType: z.enum([...JOB_TYPES, 'all']).default('all'),
  search: z.string().trim().max(100).default(''),
  sortBy: z.enum(SORT_FIELDS).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const idParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid application id'),
});
