import type { Bindings } from "../config/env";
import { getRuntimeConfig } from "../config/env";
import { OtakudesuAdapter } from "../providers/anime/otakudesu/otakudesu.adapter";
import { AnichinAdapter } from "../providers/donghua/anichin/anichin.adapter";
import type { MediaCategory } from "../types/api";
import { ProviderManager } from "./provider-manager";

export function getProvider(env: Bindings, category: MediaCategory, requested?: string) {
  const config = getRuntimeConfig(env);
  const manager = new ProviderManager();
  manager.register(new OtakudesuAdapter(config), true);
  manager.register(new AnichinAdapter(config), true);
  return manager.get(category, requested);
}
