import { Hono } from "hono";
import type { Bindings } from "../config/env";
import { getRuntimeConfig } from "../config/env";

const docsRouter = new Hono<{ Bindings: Bindings }>();

docsRouter.get("/", (c) => {
  const cfg = getRuntimeConfig(c.env);
  const origin = new URL(c.req.url).origin;

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ADAM API — Dokumentasi Anime & Donghua REST API</title>
  <style>
    :root {
      --bg-body: #0f172a;
      --bg-card: #1b2e4b;
      --bg-code: #111c2e;
      --accent-orange: #ff5722;
      --accent-orange-hover: #ff7043;
      --text-primary: #f8fafc;
      --text-secondary: #cbd5e1;
      --text-muted: #94a3b8;
      --border-subtle: rgba(255, 255, 255, 0.08);
      --success: #10b981;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background-color: var(--bg-body);
      color: var(--text-primary);
      line-height: 1.6;
      padding-bottom: 4rem;
    }

    .container {
      max-width: 760px;
      margin: 0 auto;
      padding: 1.5rem 1.25rem;
    }

    /* Header */
    .header {
      text-align: center;
      padding: 1.5rem 0 1.25rem;
      border-bottom: 2px solid var(--accent-orange);
      margin-bottom: 1.5rem;
    }

    .header h1 {
      font-size: 1.75rem;
      font-weight: 800;
      color: var(--accent-orange);
      letter-spacing: -0.02em;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
    }

    .header p {
      color: var(--text-secondary);
      font-size: 0.92rem;
      margin-top: 0.4rem;
    }

    .base-url-box {
      margin-top: 1rem;
      background: var(--bg-code);
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 0.6rem 0.9rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.85rem;
      color: #38bdf8;
    }

    .base-url-box span {
      overflow-x: auto;
      white-space: nowrap;
    }

    /* Switcher Tabs */
    .tabs {
      display: flex;
      gap: 0.65rem;
      margin-bottom: 1.5rem;
      background: var(--bg-code);
      padding: 0.35rem;
      border-radius: 12px;
      border: 1px solid var(--border-subtle);
    }

    .tab-btn {
      flex: 1;
      padding: 0.65rem 1rem;
      border: none;
      border-radius: 9px;
      background: transparent;
      color: var(--text-muted);
      font-weight: 700;
      font-size: 0.95rem;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .tab-btn.active {
      background: var(--accent-orange);
      color: #fff;
      box-shadow: 0 4px 12px rgba(255, 87, 34, 0.3);
    }

    .source-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.8rem;
      color: var(--text-muted);
      margin-bottom: 1.25rem;
      background: rgba(255, 255, 255, 0.04);
      padding: 0.35rem 0.75rem;
      border-radius: 999px;
    }

    .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--success);
      display: inline-block;
    }

    /* Endpoint Cards (Sanka Vollerei Style) */
    .endpoint-list {
      display: flex;
      flex-direction: column;
      gap: 1.15rem;
    }

    .card {
      background-color: var(--bg-card);
      border-radius: 12px;
      border-left: 5px solid var(--accent-orange);
      padding: 1.25rem 1.35rem;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
      transition: transform 0.15s ease;
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 0.75rem;
    }

    .card-title {
      font-size: 1.12rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .btn-group {
      display: flex;
      gap: 0.4rem;
      flex-shrink: 0;
    }

    .btn-sm {
      background: rgba(255, 255, 255, 0.08);
      color: var(--text-primary);
      border: 1px solid rgba(255, 255, 255, 0.12);
      border-radius: 6px;
      padding: 0.3rem 0.65rem;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.15s;
    }

    .btn-sm:hover {
      background: rgba(255, 255, 255, 0.16);
    }

    .btn-try {
      background: rgba(255, 87, 34, 0.18);
      border-color: rgba(255, 87, 34, 0.45);
      color: #ffab91;
    }

    .btn-try:hover {
      background: var(--accent-orange);
      color: #fff;
    }

    .endpoint-box {
      background-color: var(--bg-code);
      padding: 0.75rem 0.95rem;
      border-radius: 8px;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.88rem;
      color: #e2e8f0;
      margin-bottom: 0.8rem;
      overflow-x: auto;
      white-space: nowrap;
    }

    .method {
      color: #4ade80;
      font-weight: 700;
      margin-right: 0.4rem;
    }

    .card-desc {
      color: var(--text-secondary);
      font-size: 0.93rem;
      margin-bottom: 0.55rem;
    }

    .card-meta {
      font-size: 0.84rem;
      color: var(--text-muted);
      margin-top: 0.35rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      word-break: break-all;
    }

    /* Live Tester Drawer inside Card */
    .tester-panel {
      margin-top: 0.9rem;
      padding-top: 0.9rem;
      border-top: 1px solid var(--border-subtle);
      display: none;
    }

    .tester-panel.open {
      display: block;
    }

    .tester-controls {
      display: flex;
      gap: 0.5rem;
      margin-bottom: 0.65rem;
    }

    .tester-input {
      flex: 1;
      background: var(--bg-code);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 7px;
      padding: 0.5rem 0.75rem;
      color: #fff;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.82rem;
    }

    .tester-run {
      background: var(--accent-orange);
      color: #fff;
      border: none;
      border-radius: 7px;
      padding: 0.5rem 1rem;
      font-weight: 700;
      font-size: 0.82rem;
      cursor: pointer;
    }

    .tester-output {
      background: #090e17;
      border: 1px solid var(--border-subtle);
      border-radius: 8px;
      padding: 0.75rem;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 0.78rem;
      color: #a5f3fc;
      max-height: 280px;
      overflow: auto;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .footer {
      text-align: center;
      margin-top: 2.5rem;
      color: var(--text-muted);
      font-size: 0.82rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="header">
      <h1 id="page-title">📚 Otakudesu API Endpoints</h1>
      <p>ADAM API v1 — Public Open REST API untuk SnyderStream (Tanpa API Key & Tanpa Login)</p>
      <div class="base-url-box">
        <span id="base-url-text">${origin}/v1</span>
        <button class="btn-sm" onclick="copyText('${origin}/v1', this)">Copy Base URL</button>
      </div>
    </header>

    <div class="tabs">
      <button class="tab-btn active" id="tab-anime" onclick="switchCategory('anime')">🔥 Anime (Otakudesu)</button>
      <button class="tab-btn" id="tab-donghua" onclick="switchCategory('donghua')">🐉 Donghua (Anichin)</button>
    </div>

    <div class="source-badge">
      <span class="dot"></span>
      <span id="source-info">Provider Aktif: otakudesu (${cfg.otakudesu.primary})</span>
    </div>

    <main class="endpoint-list" id="endpoint-list"></main>

    <section class="endpoint-list" style="margin-top: 24px">
      <article class="card">
        <h2 class="card-title">Endpoint Sistem (lintas kategori)</h2>
        <div class="endpoint-box"><span class="method">GET</span>/v1/search?q=naruto</div>
        <p class="card-desc">Cari di anime dan donghua sekaligus. Hasil gagal salah satu sumber tidak menggagalkan yang lain.</p>
        <div class="endpoint-box"><span class="method">GET</span>/v1/img?url=&lt;url-gambar&gt;</div>
        <p class="card-desc">Proxy gambar dengan Referer sumber (anti-hotlink), di-cache di edge. Setiap objek yang punya <code>poster</code> otomatis diberi <code>posterProxy</code>.</p>
        <div class="endpoint-box"><span class="method">GET</span>/v1/poster?title=Wu Dong Qian Kun&amp;category=donghua</div>
        <p class="card-desc">Poster pengganti berdasarkan judul (via AniList), di-cache 7 hari. Dipakai web stream saat poster sumber kosong atau gagal dimuat.</p>
        <div class="endpoint-box"><span class="method">GET</span>/health</div>
        <p class="card-desc">Cek status layanan.</p>
      </article>
    </section>

    <footer class="footer">
      ADAM API v1 &bull; Powered by Cloudflare Workers &bull; Terhubung dengan stream.adamsnyder.my.id
    </footer>
  </div>

  <script>
    const ORIGIN = "${origin}";
    const SOURCES = {
      anime: {
        headerTitle: "📚 Otakudesu API Endpoints",
        sourceLabel: "Provider Aktif: otakudesu (${cfg.otakudesu.primary})",
        prefix: "/v1/anime"
      },
      donghua: {
        headerTitle: "🐉 Anichin Donghua API Endpoints",
        sourceLabel: "Provider Aktif: anichin (${cfg.anichin.primary})",
        prefix: "/v1/donghua"
      }
    };

    const ENDPOINTS = [
      {
        title: "Resolve Slug (seri / episode)",
        path: "/resolve/:slug",
        desc: "Memastikan slug seri yang benar. Kartu beranda Donghua mengarah ke episode; endpoint ini mengembalikan seriesSlug untuk dipakai di /detail/:slug.",
        examples: {
          anime: "/resolve/kashita-evo-barai-choushuu-sub-indo",
          donghua: "/resolve/wu-dong-qian-kun-season-7-episode-05-subtitle-indonesia"
        }
      },
      {
        title: "Halaman Home",
        path: "/home",
        desc: "Mendapatkan data daftar rilis terbaru (ongoing) dan tamat (completed) dari halaman utama.",
        example: "/home"
      },
      {
        title: "Jadwal Rilis",
        path: "/schedule",
        desc: "Mendapatkan jadwal rilis per hari (Senin - Minggu).",
        example: "/schedule"
      },
      {
        title: "Yang Sedang Tayang (Ongoing)",
        path: "/ongoing",
        desc: "Mendapatkan daftar yang sedang tayang (ongoing) per halaman.",
        query: "Query Opsional: ?page=1",
        example: "/ongoing?page=1"
      },
      {
        title: "Tamat per Halaman (Completed)",
        path: "/completed",
        desc: "Mendapatkan daftar yang sudah tamat (completed) berdasarkan halaman.",
        query: "Query Opsional: ?page=1",
        example: "/completed?page=1"
      },
      {
        title: "Peringkat / Top Rating (Rank)",
        path: "/rank",
        desc: "Mendapatkan daftar berdasarkan peringkat skor/popularitas tertinggi.",
        query: "Query Opsional: ?page=1",
        example: "/rank?page=1"
      },
      {
        title: "Daftar Semua Genre",
        path: "/genre",
        desc: "Mendapatkan daftar seluruh genre beserta slug-nya.",
        example: "/genre"
      },
      {
        title: "Daftar Berdasarkan Genre",
        path: "/genre/:slug",
        desc: "Mendapatkan daftar berdasarkan genre tertentu.",
        query: "Query Opsional: ?page=1",
        example: "/genre/action?page=1"
      },
      {
        title: "Pencarian",
        path: "/search?q=:keyword",
        desc: "Melakukan pencarian judul berdasarkan kata kunci. Mendukung juga format /search/:keyword.",
        example: "/search?q=naruto"
      },
      {
        title: "Detail Lengkap Seri",
        path: "/detail/:slug",
        desc: "Mendapatkan detail lengkap, sinopsis, studio, genre, batch, dan seluruh daftar episode.",
        example: "/detail/naruto-sub-indo"
      },
      {
        title: "Detail dan Link Nonton per Episode",
        path: "/episode/:slug",
        desc: "Mendapatkan default stream URL, navigasi prev/next, daftar server per resolusi, serta link download. Gunakan slug episode yang benar-benar dikembalikan oleh data episodes[] dari endpoint /detail/:slug; contoh slug statis sengaja tidak disediakan agar tidak menghasilkan 404 palsu.",
      },
      {
        title: "Ambil URL Stream Server",
        path: "/server/:serverId",
        desc: "Mengambil URL embed streaming berdasarkan serverId yang didapat dari detail episode.",
        example: "/server/eyJpZCI6MTg3MjI2LCJpIjowLCJxIjoiNzIwcCJ9"
      },
      {
        title: "Download Batch",
        path: "/batch/:slug",
        desc: "Mendapatkan kumpulan link download batch untuk satu musim.",
        example: "/batch/naruto-batch-sub-indo"
      },
      {
        title: "Semua Daftar A-Z (Unlimited)",
        path: "/unlimited",
        desc: "Mendapatkan seluruh indeks judul yang dikelompokkan berdasarkan huruf A-Z.",
        example: "/unlimited"
      }
    ];

    let currentCategory = "anime";

    function copyText(text, btn) {
      navigator.clipboard.writeText(text).then(() => {
        const prev = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => { btn.textContent = prev; }, 1400);
      });
    }

    function toggleTester(idx) {
      const panel = document.getElementById("tester-" + idx);
      panel.classList.toggle("open");
    }

    async function runRequest(idx) {
      const input = document.getElementById("input-" + idx);
      const output = document.getElementById("output-" + idx);
      const targetUrl = input.value.trim();
      output.textContent = "Loading " + targetUrl + " ...";
      try {
        const res = await fetch(targetUrl);
        const data = await res.json();
        output.textContent = JSON.stringify(data, null, 2);
      } catch (err) {
        output.textContent = "Request Error: " + err.message;
      }
    }

    function renderEndpoints() {
      const meta = SOURCES[currentCategory];
      document.getElementById("page-title").textContent = meta.headerTitle;
      document.getElementById("source-info").textContent = meta.sourceLabel;

      const list = document.getElementById("endpoint-list");
      list.innerHTML = ENDPOINTS.map((ep, idx) => {
        const fullPath = meta.prefix + ep.path;
        const example = ep.examples ? ep.examples[currentCategory] : ep.example;
        const fullExampleUrl = example
          ? ORIGIN + meta.prefix + example
          : ORIGIN + meta.prefix + ep.path.replace(":slug", "");
        return \`
          <article class="card">
            <div class="card-header">
              <h2 class="card-title">\${ep.title}</h2>
              <div class="btn-group">
                <button class="btn-sm" onclick="copyText('\${ORIGIN}\${fullPath}', this)">Copy</button>
                <button class="btn-sm btn-try" onclick="toggleTester(\${idx})">Test API</button>
              </div>
            </div>
            <div class="endpoint-box"><span class="method">GET</span>\${fullPath}</div>
            <p class="card-desc">\${ep.desc}</p>
            \${ep.query ? \`<div class="card-meta">\${ep.query}</div>\` : ""}
            \${example ? \`<div class="card-meta">Contoh: \${meta.prefix}\${example}</div>\` : \`<div class="card-meta">Slug harus diambil dari response endpoint detail, bukan diketik dari contoh buatan.</div>\`}

            <div class="tester-panel" id="tester-\${idx}">
              <div class="tester-controls">
                <input class="tester-input" id="input-\${idx}" type="text" value="\${fullExampleUrl}" />
                <button class="tester-run" onclick="runRequest(\${idx})">Kirim</button>
              </div>
              <pre class="tester-output" id="output-\${idx}">Klik "Kirim" untuk mengetes respons JSON langsung...</pre>
            </div>
          </article>
        \`;
      }).join("");
    }

    function switchCategory(cat) {
      currentCategory = cat;
      document.getElementById("tab-anime").classList.toggle("active", cat === "anime");
      document.getElementById("tab-donghua").classList.toggle("active", cat === "donghua");
      renderEndpoints();
    }

    renderEndpoints();
  </script>
</body>
</html>`;

  return c.html(html);
});

export { docsRouter };
