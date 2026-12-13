import { Hono } from "hono";
import type { Bindings } from "../../config/env";
import { getRuntimeConfig } from "../../config/env";
import { sendSuccess } from "../../utils/response";
import { createAssetsRouter } from "./assets.routes";
import { createMediaRouter } from "./media.routes";

const v1Router = new Hono<{ Bindings: Bindings }>();

v1Router.get("/", (c) => {
  const cfg = getRuntimeConfig(c.env);
  return sendSuccess(
    c,
    {
      name: "SnyderStream API",
      version: "1.1.0",
      mode: "Public Open REST API (No API Key Required)",
      groups: [
        {
          id: "stream",
          name: "Stream",
          description: "Katalog dan link nonton anime serta donghua",
          providers: [
            {
              category: "anime",
              provider: "otakudesu",
              baseUrl: cfg.otakudesu.primary,
              prefix: "/v1/anime",
            },
            {
              category: "donghua",
              provider: "sanka",
              baseUrl: cfg.sankaBaseUrl,
              prefix: "/v1/donghua",
            },
          ],
          routesPattern:
            "/v1/:category/{home|ongoing|completed|schedule|search?q=|detail/:slug|resolve/:slug|episode/:slug|server/:serverId}",
          animeOnlyRoutes: ["rank", "genre", "genre/:slug", "batch/:slug", "unlimited"],
        },
        {
          id: "tools",
          name: "Utilitas",
          description: "Endpoint lintas kategori untuk web SnyderStream",
          routes: ["/v1/search?q=", "/v1/img?url=", "/v1/poster?title=&category=", "/health"],
        },
      ],
    },
    {
      category: "system",
      provider: "system",
      message: "SnyderStream API v1 is operational",
    }
  );
});

v1Router.route("/", createAssetsRouter());
v1Router.route("/anime", createMediaRouter("anime"));
v1Router.route("/donghua", createMediaRouter("donghua"));

export { v1Router };
