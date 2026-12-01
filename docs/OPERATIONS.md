# Operations and deployment preparation

Nothing in this repository has been deployed to a hosting provider. No paid resources, DNS changes or production database initialization were performed.

## Chosen starting topology

Use one Node process serving `frontend/dist` and `/api` behind an HTTPS reverse proxy, transaction-capable MongoDB, and either authenticated Cloudinary storage or a private durable upload volume. This same-origin arrangement avoids cross-site cookie/proxy ambiguity. A static frontend host may instead proxy `/api` to this Node service, with SPA rewrites for every non-asset frontend route. Never send `/api` to the SPA fallback, and never expose the upload directory as static hosting.

The Node runtime serves immutable hashed `/assets/*` for one year; HTML is no-store and other frontend files revalidate. Private account/application/enquiry/admin API responses are no-store. Controlled reviewed assets have a five-minute public cache; files previously public can remain in browser caches for that interval. Public delivery verifies current snapshot references before every origin read.

## Required server configuration

- Node 22.12+ and the repository lockfile; `npm ci`, `npm run build`, `npm start`.
- `NODE_ENV=production`; `MONGODB_URI` with transaction support and appropriate database/index permissions.
- `SESSION_SECRET` random and at least 32 characters. Generate on the server using `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`; store in a protected server environment file, never chat/Git/Vite.
- `CORS_ORIGINS=https://your-expo.example.com` (exact origins; no path or trailing slash).
- For `STORAGE_PROVIDER=local` (default): `UPLOAD_DIR=/var/lib/nexpo/uploads` or `/data/uploads` in Docker, backed by an explicitly mounted durable volume; `STORAGE_PERSISTENT=true` is an operator acknowledgement, not proof of a backup.
- `SERVE_FRONTEND=true` for the integrated runtime. Bind loopback behind a host proxy; set `BIND_HOST=0.0.0.0` only inside the prepared container/private network.
- `TRUST_PROXY=loopback` only when the Node process directly receives a host-local proxy. With Docker, inspect the actual trusted gateway/proxy address and configure its narrow CIDR; do not copy an arbitrary subnet or trust all headers. The Nginx example overwrites forwarded-for with the real peer address. Leaving trust unset groups proxied clients under the proxy IP for rate limiting, which is safe but can throttle legitimate users.

Production cookies are Secure, HttpOnly, SameSite=Lax for sessions and Strict for CSRF. Sessions expire after seven days and are revoked on logout. HTTPS is required for actual deployment. Cross-site unrelated frontend/backend domains are not supported by the shipped cookie/CSP configuration.

The CSP allows self-hosted JavaScript, local blob font workers and their imported blob scripts, WebAssembly compilation, local/data/blob images, inline CSS required by 3D/React layout, and only the YouTube-nocookie/Vimeo embed origins. JavaScript eval, inline scripts, arbitrary frames, objects and embedding the app are blocked. Do not loosen it globally to fix an unrelated provider; update the explicit video allowlist deliberately.

## Render Free with Cloudinary uploads

This configuration uses external storage instead of a Render persistent disk. Cloudinary usage is subject to the account's storage/bandwidth limits. Files are uploaded as authenticated raw assets, including images and PDFs. Signed download URLs stay on the backend; the existing owner/admin and approved-public-profile checks still govern delivery. Credentials must be backend environment variables only.

Set these in Render (replace placeholders privately):

```env
NODE_ENV=production
STORAGE_PROVIDER=cloudinary
CLOUDINARY_CLOUD_NAME=<your-cloud-name>
CLOUDINARY_API_KEY=<your-api-key>
CLOUDINARY_API_SECRET=<your-api-secret>
BIND_HOST=0.0.0.0
CORS_ORIGINS=https://virtual-expo-kb9a.onrender.com
SERVE_FRONTEND=true
```

Keep the existing strong `SESSION_SECRET` and transaction-capable `MONGODB_URI`. Remove `STORAGE_PERSISTENT`; `UPLOAD_DIR` is unused for new Cloudinary uploads. Do not claim ephemeral storage is persistent. For a single Render service hosting both the website and API, clear the Root Directory, use build command `npm ci --include=dev && npm run build`, and start command `npm start` from the repository root. Leave `VITE_API_URL` unset so the frontend uses same-origin `/api`. This avoids unrelated-domain session cookie issues. Let Render supply `PORT`.

Storage readiness pings Cloudinary with a one-minute cache. `/api/ready` also requires a reachable, transaction-capable MongoDB; `/api/live` only confirms the process is running. Deployment must use the updated repository commit, not the previous failed commit. Verify a private upload, an approved public asset, PDF download and deletion on the real Cloudinary account, then redeploy and confirm the asset remains available.

Existing local files are not migrated automatically. Legacy local keys can still be read if the old directory is available, but ephemeral Render files will disappear on replacement. Back up and migrate them before switching an existing installation; on a new installation, upload files after Cloudinary is configured. Cleanup uses the same runtime provider and deletes remote assets before deleting their database records.

## Optional Docker preparation

Configure `/secure/nexpo.env` outside the repository. Then, on an authorized staging host:

```sh
docker compose -f compose.production.yaml --env-file /secure/nexpo.env build
docker compose -f compose.production.yaml --env-file /secure/nexpo.env up -d
```

The named `expo-uploads` volume is explicit. Do not use `down -v` on a real deployment. MongoDB remains external to this production compose file. The development compose file's unauthenticated loopback MongoDB is not a production hosting recipe. Container build/runtime and a real host proxy still require staging verification; Docker was absent in the authoring environment.

## Explicit initialization and admin setup

Against the intended empty database, inspect the URI/environment without printing secrets. Back up any existing data before schema/index changes. Run `npm run seed` only as an explicit operator action: it inserts missing halls/slots and preserves assignments. Never put seed/reset commands in deployment startup or CI. Register an account through the app, then run `npm run admin:promote -w backend -- existing-account@example.com`. Reload the account. No default password is supplied or changed.

Unique Assignment links enforce one application/one booth. Approval and moves also update Booth/Application and AuditEvent in transactions. Legacy inconsistent manually assigned data is refused rather than repaired silently. Inspect/reconcile such records explicitly before moving them.

## Staging smoke procedure

1. Confirm `/api/live` 200 and `/api/ready` 200 with database/transactions/storage true.
2. Run `node scripts/smoke.mjs https://your-staging-host`.
3. Reload `/admin`, `/dashboard`, `/leads` and `/expo?hall=H01` directly; confirm valid SPA HTML and no API fallback.
4. Verify CSP console, local fonts, 3D campus/hall switching, approved images, explicit video loading and document attachment headers.
5. Use isolated staging accounts to register/login/logout, save/submit an application, review/assign/move it, send an explicitly consented enquiry and export the receiving company's CSV. Confirm real HTTPS Secure cookies and exact allowed/rejected origins. No production seed is needed merely to demonstrate deployment.
6. Check graceful SIGTERM during an idle/read request, readiness transitioning unavailable, persistent uploads after a restart, and backup/restore on isolated resources.

The local loopback production-build/header smoke does not prove TLS, domain cookies, persistence across host replacement or external video availability.

## Backup and isolated restore

No scheduled backup service is installed. Before release, choose retention, encryption, access controls and a restore owner. A consistent backup needs MongoDB plus the matching upload volume. For a simple single-process maintenance backup, stop/quiesce API writes before taking the database dump and filesystem copy; do not tar a running MongoDB data directory as a substitute for a database backup. Keep database-tool credentials in a protected `--config` file (mode 0600), not command history or repository files.

Example operator commands (substitute verified paths and namespaces):

```sh
mongodump --config /secure/nexpo-backup.yml --db virtual_expo --archive=/secure/backups/nexpo.archive
tar -C /var/lib/nexpo -czf /secure/backups/nexpo-uploads.tar.gz uploads
# Restore into a NEW isolated database/volume, never the live namespace:
mongorestore --config /secure/nexpo-restore-test.yml --archive=/secure/backups/nexpo.archive --nsFrom='virtual_expo.*' --nsTo='restore_test.*'
mkdir -p /private/tmp/nexpo-restore-test
tar -C /private/tmp/nexpo-restore-test -xzf /secure/backups/nexpo-uploads.tar.gz
```

Point an isolated API at that restored namespace and copied upload directory. Verify counts, indexes, assignment/application consistency, file references/checksums and controlled asset access before declaring a restore successful. The test environment's dump/restore exercise restored ten halls, 500 slots and two uploaded fixture files with matching SHA-256 checksums into a separate temporary namespace; that namespace/archive were then removed. This does not establish that production backups exist.

## Rollback and shutdown

Keep the prior known-good build/image and matching environment configuration. Stop new writes, take a coordinated backup, then replace the application build with the previous compatible version. These changes add fields/collections/indexes; do not blindly drop them, reset slots, undo allocation records or reseed to roll back the UI. If a database rollback is necessary, restore MongoDB and uploads together from a coordinated backup during a planned maintenance window. Test that restore into isolated resources first.

SIGTERM/SIGINT stop readiness, close idle HTTP connections, drain active requests for up to ten seconds and disconnect MongoDB. Forced shutdown may fail an in-flight response; idempotency/transaction rules protect retried enquiry and allocation writes. Server diagnostics log event/request IDs and error type/code without request bodies, messages, passwords or connection strings.
