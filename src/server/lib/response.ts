import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export function ok<T>(c: Context, data: T, message = 'OK') {
  return c.json({
    status: true,
    message,
    data,
  });
}

export function fail(
  c: Context,
  code: string,
  message: string,
  status: ContentfulStatusCode = 400
) {
  return c.json(
    {
      status: false,
      error: {
        code,
        message,
      },
    },
    status
  );
}
