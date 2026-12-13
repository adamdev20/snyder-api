import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import type { Bindings } from "./config/env";
import { ScraperError } from "./core/error-handler";
import { docsRouter } from "./routes/docs.route";
import { v1Router } from "./routes/v1";
import { sendError } from "./utils/response";

const app = new Hono<{ Bindings: Bindings }>();

app.use("*", logger());
app.use(
  "*",
  cors({
    origin: "*",
    allowMethods: ["GET", "OPTIONS"],
    allowHeaders: ["Content-Type"],
  })
);

// Halaman Dokumentasi Utama (https://api.adamsnyder.my.id/)
app.route("/", docsRouter);
app.route("/docs", docsRouter);

app.get("/health", (c) => {
  return c.json({
    status: "ok",
    service: "snyder-api",
    timestamp: new Date().toISOString(),
  });
});

app.route("/v1", v1Router);

app.notFound((c) => {
  return sendError(
    c,
    404,
    "ENDPOINT_NOT_FOUND",
    `Route '${c.req.method} ${c.req.path}' does not exist`
  );
});

app.onError((err, c) => {
  if (err instanceof ScraperError) {
    return sendError(
      c,
      err.statusCode,
      err.code,
      err.message,
      { category: err.category, provider: err.provider },
      err.details
    );
  }

  console.error("[UnhandledError]", err);
  return sendError(
    c,
    500,
    "INTERNAL_SERVER_ERROR",
    "An unexpected internal error occurred"
  );
});

export default app;
