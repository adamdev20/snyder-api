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
  <title>SnyderStream API — Dokumentasi</title>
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
      <h1 id="page-title">🎬 SnyderStream API</h1>
      <p>SnyderStream API v1 — Public Open REST API (Tanpa API Key & Tanpa Login)</p>
      <div class="base-url-box">
        <span id="base-url-text">${origin}/v1</span>
        <button class="btn-sm" onclick="copyText('${origin}/v1', this)">Copy Base URL</button>
      </div>
    </header>

    <div class="tabs" id="group-tabs">
      <button class="tab-btn active" id="group-stream" onclick="switchGroup('stream')">🎬 Stream</button>
      <button class="tab-btn" id="group-tools" onclick="switchGroup('tools')">🧰 Utilitas</button>
    </div>

    <div class="tabs" id="category-tabs">
      <button class="tab-btn active" id="tab-anime" onclick="switchCategory('anime')">🔥 Anime (Otakudesu)</button>
      <button class="tab-btn" id="tab-donghua" onclick="switchCategory('donghua')">🐉 Donghua (Sanka)</button>
    </div>

    <div class="source-badge">
      <span class="dot"></span>
      <span id="source-info">Provider Aktif: otakudesu (${cfg.otakudesu.primary})</span>
    </div>

    <main class="endpoint-list" id="endpoint-list"></main>

    <footer class="footer">
      SnyderStream API v1 &bull; Powered by Cloudflare Workers &bull; Terhubung dengan stream.adamsnyder.my.id
    </footer>
  </div>

  <script>
    const ORIGIN = "${origin}";
    const SOURCES = {
      anime: {
        headerTitle: "📚 Stream · Anime (Otakudesu)",
        sourceLabel: "Provider Aktif: otakudesu (${cfg.otakudesu.primary})",
        prefix: "/v1/anime"
      },
      donghua: {
        headerTitle: "🐉 Stream · Donghua (Sanka)",
        sourceLabel: "Provider Aktif: sanka • genre, batch & A-Z hanya untuk anime",
        prefix: "/v1/donghua"
      }
    };

    // Endpoint grup Utilitas (lintas kategori, path absolut)
    const TOOLS = [
      {
        title: "Info API & Pengelompokan",
        path: "/v1",
        desc: "Versi API dan daftar grup (Stream, Utilitas) beserta provider aktif.",
        example: "/v1"
      },
      {
        title: "Cari Anime & Donghua Sekaligus",
        path: "/v1/search?q=:keyword",
        desc: "Cari di semua katalog stream. Gagal di satu sumber tidak menggagalkan yang lain.",
        example: "/v1/search?q=naruto"
      },
      {
        title: "Proxy Gambar (Anti-Hotlink)",
        path: "/v1/img?url=:imageUrl",
        desc: "Proxy gambar dengan Referer sumber, di-cache di edge. Setiap objek yang punya poster otomatis diberi posterProxy.",
        example: "/v1/img?url=https%3A%2F%2Fanichin.moe%2Fwp-content%2Fuploads%2F2026%2F11%2FWu-Dong-Qian-Kun-Season-7-Subtitle-Indonesia.webp"
      },
      {
        title: "Poster Pengganti Berdasarkan Judul",
        path: "/v1/poster?title=:title&category=:category",
        desc: "Mencari poster lewat judul (AniList), di-cache 7 hari. Dipakai web saat poster sumber kosong atau gagal dimuat.",
        query: "Query: category=anime|donghua (opsional)",
        example: "/v1/poster?title=Wu%20Dong%20Qian%20Kun&category=donghua"
      },
      {
        title: "Health Check",
        path: "/health",
        desc: "Cek status layanan.",
        example: "/health"
      }
    ];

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
        only: ["anime"],
        desc: "Mendapatkan daftar berdasarkan peringkat skor/popularitas tertinggi.",
        query: "Query Opsional: ?page=1",
        example: "/rank?page=1"
      },
      {
        title: "Daftar Semua Genre",
        path: "/genre",
        only: ["anime"],
        desc: "Mendapatkan daftar seluruh genre beserta slug-nya.",
        example: "/genre"
      },
      {
        title: "Daftar Berdasarkan Genre",
        path: "/genre/:slug",
        only: ["anime"],
        desc: "Mendapatkan daftar berdasarkan genre tertentu.",
        query: "Query Opsional: ?page=1",
        example: "/genre/action?page=1"
      },
      {
        title: "Pencarian",
        path: "/search?q=:keyword",
        desc: "Melakukan pencarian judul berdasarkan kata kunci. Mendukung juga format /search/:keyword.",
        examples: {
          anime: "/search?q=naruto",
          donghua: "/search?q=wu%20dong"
        }
      },
      {
        title: "Detail Lengkap Seri",
        path: "/detail/:slug",
        desc: "Mendapatkan detail lengkap, sinopsis, studio, genre, batch, dan seluruh daftar episode.",
        examples: {
          anime: "/detail/naruto-sub-indo",
          donghua: "/detail/wu-dong-qian-kun-season-7"
        }
      },
      {
        title: "Detail dan Link Nonton per Episode",
        path: "/episode/:slug",
        desc: "Mendapatkan default stream URL, navigasi prev/next, daftar server per resolusi (360p, 480p, 720p), serta link download.",
        examples: {
          anime: "/episode/naruto-episode-1-sub-indo",
          donghua: "/episode/wu-dong-qian-kun-season-7-episode-05-subtitle-indonesia"
        }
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
        only: ["anime"],
        desc: "Mendapatkan kumpulan link download batch untuk satu musim.",
        example: "/batch/naruto-batch-sub-indo"
      },
      {
        title: "Semua Daftar A-Z (Unlimited)",
        path: "/unlimited",
        only: ["anime"],
        desc: "Mendapatkan seluruh indeks judul yang dikelompokkan berdasarkan huruf A-Z.",
        example: "/unlimited"
      }
    ];

    let currentGroup = "stream";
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

    function cardHtml(idx, ep, fullPath, examplePath) {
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
          <div class="card-meta">Contoh: \${examplePath}</div>

          <div class="tester-panel" id="tester-\${idx}">
            <div class="tester-controls">
              <input class="tester-input" id="input-\${idx}" type="text" value="\${ORIGIN}\${examplePath}" />
              <button class="tester-run" onclick="runRequest(\${idx})">Kirim</button>
            </div>
            <pre class="tester-output" id="output-\${idx}">Klik "Kirim" untuk mengetes respons JSON langsung...</pre>
          </div>
        </article>
      \`;
    }

    function renderEndpoints() {
      const isStream = currentGroup === "stream";
      document.getElementById("group-stream").classList.toggle("active", isStream);
      document.getElementById("group-tools").classList.toggle("active", !isStream);
      document.getElementById("category-tabs").style.display = isStream ? "flex" : "none";
      document.getElementById("tab-anime").classList.toggle("active", currentCategory === "anime");
      document.getElementById("tab-donghua").classList.toggle("active", currentCategory === "donghua");

      let cards;
      if (isStream) {
        const meta = SOURCES[currentCategory];
        document.getElementById("page-title").textContent = meta.headerTitle;
        document.getElementById("source-info").textContent = meta.sourceLabel;
        cards = ENDPOINTS
          .filter((ep) => !ep.only || ep.only.includes(currentCategory))
          .map((ep, idx) => {
            const example = ep.examples ? ep.examples[currentCategory] : ep.example;
            return cardHtml(idx, ep, meta.prefix + ep.path, meta.prefix + example);
          });
      } else {
        document.getElementById("page-title").textContent = "🧰 Utilitas";
        document.getElementById("source-info").textContent = "Endpoint lintas kategori (tanpa provider)";
        cards = TOOLS.map((ep, idx) => cardHtml(idx, ep, ep.path, ep.example));
      }

      document.getElementById("endpoint-list").innerHTML = cards.join("");
    }

    function switchGroup(group) {
      currentGroup = group;
      location.hash = group === "tools" ? "tools" : "stream/" + currentCategory;
      renderEndpoints();
    }

    function switchCategory(cat) {
      currentGroup = "stream";
      currentCategory = cat;
      location.hash = "stream/" + cat;
      renderEndpoints();
    }

    // Buka langsung ke grup tertentu lewat URL, mis. /#tools atau /#stream/donghua
    (function applyHash() {
      const [group, cat] = location.hash.replace("#", "").split("/");
      if (group === "tools") currentGroup = "tools";
      if (group === "stream" && cat === "donghua") currentCategory = "donghua";
    })();

    renderEndpoints();
  </script>
</body>
</html>`;

  return c.html(html);
});

export { docsRouter };
