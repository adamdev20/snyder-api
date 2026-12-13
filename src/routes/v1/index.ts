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
      name: "ADAM API",
      version: "1.2.0",
      mode: "Public Open REST API (No API Key Required)",
      activeSources: {
        anime: {
          defaultProvider: "otakudesu",
          baseUrl: cfg.otakudesu.primary,
        },
        donghua: {
          defaultProvider: "anichin",
          baseUrl: cfg.anichin.primary,
        },
      },
      routesPattern: "/v1/:category/{home|ongoing|completed|latest|rank|schedule|genre|genre/:slug|search?q=|detail/:slug|resolve/:slug|episode/:slug|server/:serverId|batch/:slug|unlimited}",
      extraRoutes: ["/v1/search?q=", "/v1/img?url=", "/v1/poster?title=&category="],
    },
    {
      category: "system",
      provider: "system",
      message: "ADAM API v1 is operational",
    }
  );
});

v1Router.route("/", createAssetsRouter());
v1Router.route("/anime", createMediaRouter("anime"));
v1Router.route("/donghua", createMediaRouter("donghua"));

export { v1Router };
