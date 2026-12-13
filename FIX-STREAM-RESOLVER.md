# Catatan migrasi resolver Samehadaku

Resolver AJAX lama berbasis nonce sudah dihapus. Samehadaku v2 memakai halaman episode di `/{episode-slug}/` dan embed player yang ditanam pada markup halaman.

`/v1/anime/episode/:slug` mengembalikan iframe default serta mirror yang dapat dikenali dari atribut `data-embed`, `data-src`, `data-url`, `data-iframe`, atau tautan server yang tersedia. `serverId` adalah token Base64URL berisi URL embed; `/v1/anime/server/:serverId` mengubah token itu menjadi URL iframe.

Jika upstream mengubah markup, penyesuaian dilakukan di `src/server/providers/samehadaku/parser.ts` dan tidak mengubah kontrak endpoint publik.
