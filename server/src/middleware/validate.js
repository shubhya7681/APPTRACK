import { ApiError } from '../utils/ApiError.js';

const formatIssues = (issues) =>
  issues.map((issue) => ({
    field: issue.path.join('.') || null,
    message: issue.message,
  }));

/**
 * Validates one part of the request against a zod schema.
 * Parsed values go to req.validated[source]; req.body is also replaced
 * because Express 5 makes req.query and req.params read-only getters.
 */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    return next(ApiError.badRequest('Validation failed', formatIssues(result.error.issues)));
  }
  req.validated = { ...(req.validated ?? {}), [source]: result.data };
  if (source === 'body') req.body = result.data;
  return next();
};
