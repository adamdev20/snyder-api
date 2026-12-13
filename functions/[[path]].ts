import app from '../src/server/index';

interface PagesContext {
  request: Request;
  env: Record<string, unknown>;
  next: () => Promise<Response>;
  waitUntil: (promise: Promise<unknown>) => void;
  passThroughOnException: () => void;
}

export const onRequest = (context: PagesContext): Promise<Response> => {
  const { pathname } = new URL(context.request.url);
  if (pathname === '/health' || pathname === '/v1' || pathname.startsWith('/v1/')) {
    return app.fetch(context.request, context.env as never);
  }
  return context.next();
};
