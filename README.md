# SnyderAPI v1 — Portal Dokumentasi REST API (`api.adamsnyder.my.id`)

Portal dokumentasi multi-halaman untuk **SnyderAPI** dengan tampilan *Dark Obsidian Navy + Signature Orange Accent*, daftar endpoint modular, serta *Live API Tester* bawaan.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:5173` di browser.

## Build Produksi

```bash
npm run build
```

Hasil build statis berada di folder `dist/`.

## Menambah Kategori atau Endpoint Baru

Cukup edit satu file di `src/data/apiRegistry.ts`:
- Tambah objek baru di array `API_CATEGORIES` untuk membuat halaman `/docs/<slug>` dan menu navigasi sidebar secara otomatis.
- Tambah item baru di `endpoints` dalam kategori yang diinginkan untuk memunculkan kartu dokumentasi beserta form `Test API` interaktifnya.

## Catatan SPA Fallback (Cloudflare Pages / Workers)

- Untuk **Cloudflare Pages**, file `public/_redirects` sudah disertakan agar refresh pada `/docs/stream` atau `/docs/tools` diarahkan ke `index.html`.
- Jika di-host bersama backend Cloudflare Workers, pastikan fallback `index.html` diletakkan **setelah** route `/v1/*` dan `/health`.
