# SnyderAPI v1 — Modular Otakudesu REST API (`api.adamsnyder.my.id`)

REST API Otakudesu berbasis **Hono + Cheerio** di Cloudflare Workers yang terintegrasi langsung dengan portal dokumentasi React (`/` dan `/docs/*`), serta dirancang kompatibel dengan **`stream.adamsnyder.my.id`**.

## Cara Ganti Domain Utama Otakudesu

Jika domain Otakudesu berubah (misalnya dari `.blog` ke domain baru), **tidak perlu mengubah kode scraper**:

1. **Via File `wrangler.toml`:** Ubah nilai `OTAKUDESU_BASE_URL = "https://domain-baru.com"` lalu commit.
2. **Langsung via Cloudflare Dashboard (Tanpa Redeploy):**
   Buka **Workers & Pages -> snyder-api -> Settings -> Variables and Secrets**, lalu ubah nilai `OTAKUDESU_BASE_URL`.

## Struktur Arsitektur

- `src/server/` — Backend Hono REST API (`/v1/anime/*`, `/v1/search`, `/v1/img`, `/v1/poster`, `/health`)
  - `config/sources.ts` — Konfigurasi domain dinamis
  - `lib/http.ts` — Fetcher + Cloudflare Edge Cache
  - `lib/slug.ts` — Ekstraktor slug domain-agnostic (`new URL()`)
  - `providers/otakudesu/` — Parser Cheerio modular & resolver stream server
  - `routes/` — Definisi rute API
- `src/` — Frontend React Documentation Portal & Live API Tester
