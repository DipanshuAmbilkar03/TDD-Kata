import type { ZodType } from 'zod';
import { ApiError } from './ApiError';

export function parse<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  throw new ApiError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', {
    fields: result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })),
  });
}
