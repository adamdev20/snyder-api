import type { MediaProvider } from "../providers/media-provider.interface";
import type { MediaCategory } from "../types/api";
import { ScraperError } from "./error-handler";

export class ProviderManager {
  private readonly registry = new Map<string, MediaProvider>();
  private readonly defaults = new Map<MediaCategory, string>();

  public register(provider: MediaProvider, isDefault = false): void {
    const key = `${provider.category}:${provider.name.toLowerCase()}`;
    this.registry.set(key, provider);
    if (isDefault || !this.defaults.has(provider.category)) {
      this.defaults.set(provider.category, provider.name.toLowerCase());
    }
  }

  public get(category: MediaCategory, providerName?: string): MediaProvider {
    const resolvedName = (providerName || this.defaults.get(category) || "").toLowerCase();
    const key = `${category}:${resolvedName}`;
    const provider = this.registry.get(key);

    if (!provider) {
      throw new ScraperError({
        code: "PROVIDER_NOT_FOUND",
        message: `Provider '${resolvedName}' is not registered for category '${category}'`,
        statusCode: 400,
        category,
        provider: resolvedName || "none",
      });
    }

    return provider;
  }

  public listByCategory(category: MediaCategory): string[] {
    const prefix = `${category}:`;
    return Array.from(this.registry.keys())
      .filter((k) => k.startsWith(prefix))
      .map((k) => k.slice(prefix.length));
  }
}
