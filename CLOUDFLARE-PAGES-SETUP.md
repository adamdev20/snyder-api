# Cloudflare Pages setup — api.adamsnyder.my.id

- GitHub repository: push the contents of this folder (the folder containing `package.json`) to the repository root.
- Framework preset: Vite (or None).
- Build command: `npm run build`.
- Build output: `dist`.
- Functions directory: `functions` (default Cloudflare Pages convention).
- Add custom domain: `api.adamsnyder.my.id` in Pages → Custom domains.
- Verify: `https://api.adamsnyder.my.id/health`, `/v1/otakudesu`, `/v1/kuramanime`, `/v1/oploverz`.

Do not configure this project as a traditional Workers script with `main = src/server/index.ts`; this repository uses the Cloudflare Pages Functions adapter in `functions/[[path]].ts` so the documentation site and API share the same Pages project.
