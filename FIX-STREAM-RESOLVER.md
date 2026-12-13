# Stream resolver patch

This patch updates `src/server/providers/otakudesu/service.ts`:

- accepts URL-safe Base64 `serverId` values;
- validates the decoded server payload before making upstream requests;
- establishes a visitor session before calling WordPress AJAX;
- sends AJAX-specific `Accept`, `Origin`, `Referer`, and no-cache headers;
- carries cookies from the landing-page and nonce responses into the embed request;
- reads upstream response bodies before throwing, so HTTP 400 responses such as WordPress `0` expose the actual upstream rejection instead of hiding it behind a generic message;
- handles relative iframe URLs.

## Important limitation

The nonce and embed `action` identifiers are still the identifiers present in the supplied repository. If Otakudesu has removed or changed the nonce AJAX action, the upstream will continue returning HTTP 400; that action cannot safely be guessed. In that case, inspect the exact response body now included in the API error and update the action identifiers based on the current upstream page/scripts.

## Apply

Replace the repository with this patched source, run `npm install`, then `npm run build`, and deploy the Worker. The project dependencies were not available in this environment, so a full TypeScript/Vite build could not be completed here.
