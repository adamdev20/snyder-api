# SnyderAPI v1 — Portal Dokumentasi REST API

Portal dokumentasi REST API bersih (mulai dari 0) berbasis React + TypeScript + Tailwind CSS v4, siap langsung deploy ke **Cloudflare Workers / Pages**.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

## Build Produksi

```bash
npm run build
```

## Menambahkan Kategori & Endpoint Baru

Buka file `src/data/apiRegistry.ts` lalu tambahkan objek kategori ke dalam array `API_CATEGORIES`.
Halaman `/docs/<slug>`, menu sidebar, kartu shortcut di Overview, serta modal **Test API** akan otomatis muncul mengikuti isi `API_CATEGORIES`.
