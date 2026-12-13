export interface CacheResult<T> {
  data: T;
  cached: boolean;
  /** true bila data kedaluwarsa tetapi dipakai karena sumber sedang error. */
  stale?: boolean;
  /** Nama sumber cadangan bila sumber utama tidak bisa dipakai. */
  fallback?: string;
}

interface Envelope<T> {
  v: T;
  /** epoch ms saat data diambil dari sumber */
  t: number;
}

/** Berapa lama data lama boleh dipakai sebagai cadangan jika sumber error. */
const STALE_WINDOW_SECONDS = 24 * 3600;

// Dedupe request identik yang sedang berjalan dalam satu isolate Worker.
const inflight = new Map<string, Promise<unknown>>();

export class EdgeCacheManager {
  private readonly namespace: string;

  constructor(namespace = "snyder-api") {
    this.namespace = namespace;
  }

  private buildCacheRequest(key: string): Request {
    const safeKey = encodeURIComponent(key);
    return new Request(`https://cache.adamsnyder.internal/v2/${this.namespace}/${safeKey}`, {
      method: "GET",
    });
  }

  /**
   * - Data segar (umur < ttl)            -> langsung dari cache edge
   * - Data kedaluwarsa / belum ada       -> ambil dari sumber (request identik digabung)
   * - Sumber error tapi ada data lama    -> kembalikan data lama (stale-if-error)
   */
  public async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    producer: () => Promise<T>
  ): Promise<CacheResult<T>> {
    const cacheStorage = (caches as unknown as { default?: Cache }).default;

    if (!cacheStorage) {
      return { data: await producer(), cached: false };
    }

    const cacheRequest = this.buildCacheRequest(key);
    let stale: Envelope<T> | null = null;

    try {
      const hit = await cacheStorage.match(cacheRequest);
      if (hit) {
        const env = (await hit.json()) as Envelope<T>;
        if (env && typeof env.t === "number" && "v" in env) {
          const ageSeconds = (Date.now() - env.t) / 1000;
          if (ageSeconds < ttlSeconds) return { data: env.v, cached: true };
          stale = env;
        }
      }
    } catch {
      /* cache rusak -> abaikan, ambil ulang */
    }

    const flightKey = `${this.namespace}:${key}`;
    let flight = inflight.get(flightKey) as Promise<T> | undefined;

    if (!flight) {
      flight = (async () => {
        const fresh = await producer();
        try {
          const body: Envelope<T> = { v: fresh, t: Date.now() };
          await cacheStorage.put(
            cacheRequest,
            new Response(JSON.stringify(body), {
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": `public, max-age=${ttlSeconds + STALE_WINDOW_SECONDS}`,
              },
            })
          );
        } catch {
          /* gagal menyimpan cache tidak boleh menggagalkan request */
        }
        return fresh;
      })().finally(() => inflight.delete(flightKey));
      inflight.set(flightKey, flight);
    }

    try {
      return { data: await flight, cached: false };
    } catch (error) {
      if (stale) return { data: stale.v, cached: true, stale: true };
      throw error;
    }
  }
}
