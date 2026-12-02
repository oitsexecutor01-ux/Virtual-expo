# Sivanfilms — 3D Virtual Expo

Steps 1–5 are implemented locally. React/Vite/TypeScript + Tailwind, Three.js/React Three Fiber/Drei, Express and MongoDB/Mongoose power a navigable campus, accounts, exhibitor applications, admin review/allocation, reviewed company content and consented enquiries. **No hosting deployment has been performed.**

## Run locally

Use Node.js 22.12+ and npm. This workspace was verified on Node 26 / macOS arm64; CI targets Node 22.

```sh
npm ci
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
npm run dev
```

Open the Vite URL printed in your terminal, normally http://127.0.0.1:5173. API: http://127.0.0.1:4000. Vite proxies `/api`; configure `CORS_ORIGINS` for the exact frontend origin including port. Restart Vite after changing frontend environment variables. An unavailable API/MongoDB leaves a labelled read-only campus demo; registrations, uploads and submissions return real failures and are never simulated.

## MongoDB and initialization

A replica set or Atlas deployment supporting transactions is required for admin decisions, atomic allocation/reassignment and aggregate open counting. A standalone database can serve account/application features, but transaction-dependent operations fail with 503 and no partial writes.

For a new local development database, with Docker installed:

```sh
docker compose up -d
docker compose exec mongo mongosh --eval 'rs.initiate({_id:"rs0",members:[{_id:0,host:"localhost:27017"}]})'
# backend/.env:
# MONGODB_URI=mongodb://127.0.0.1:27017/virtual_expo?replicaSet=rs0
npm run seed
```

Seeding is explicit and insert-only: a fresh database gets ten halls and 500 stable slots (`H01-B001` through `H10-B050`). Repeated seeding preserves assignments and content. Startup and deployment never seed/reset data. Unique hall/booth IDs, hall/slot pairs and one-to-one Assignment indexes enforce allocation constraints. Existing manually assigned pre-Step-3 records require operator reconciliation into assignment links; inconsistent records produce conflicts, not silent repair.

Register your own account, then explicitly promote it:

```sh
npm run admin:promote -w backend -- your-existing-email@example.com
```

Reload and open `/admin`. No default admin credentials, startup promotion or public promotion endpoint exists.

## Working features

- Contemporary procedural campus with reception, ten halls, paths/landscaping and separate 50-slot hall scenes. Five zones of ten booths with wide aisles. Desktop WASD/arrows and explicit mouse-look activation, touch movement/look pads, collision, reset/help, quality controls and hall/booth directory.
- Guest exploration; one normalized-email account for visiting/exhibiting; bcrypt passwords, expiring/revocable HttpOnly cookie sessions, CSRF/origin checks, rate limits, visitor pass, profile/interests and separately recorded privacy/promotional preferences.
- One exhibitor application per account; private applicant/public company sections; drafts, previews, logo/banner/product images, cards/PDF brochures, permission declaration and pending submission. Pending/approved/rejected data is read-only. Changes-requested applications can be revised/resubmitted.
- Admin counts, submitted-only searchable/filterable queue and pagination, full review, feedback/rejection, labelled allocation grid, final confirmation, atomic approval/reassignment, stale-review checks, idempotent retries and transactionally consistent private audit history.
- Frozen approved public company snapshots; controlled published assets; 3D fascia/banner/logo/product surfaces; accessible About, Products, Media and Contact panels; safe external links, click-to-load allowlisted video and controlled downloads.
- Bounded public company directory with hall/category search; reloadable booth/company links; a useful 2D mode when WebGL is absent or disabled. Company identity links and favourites follow reassignment. Stale slot links show the current slot state.
- Explicitly consented enquiries with server-resolved recipients, contact-method validation and idempotency keys. Visitors see their own history/saved companies; exhibitors see only their company's leads, change handling status and export escaped CSV. Historical enquiries retain their original recipient/location.
- Aggregate company opens are deduplicated per two-hour HttpOnly browser cookie window, independent of account identity; open totals persist, while hashed deduplication records expire. Enquiry totals come from stored enquiries. These are not unique-person/attendance statistics. No identifiable browsing history is exposed to exhibitors.

## Configuration and storage

See [backend/.env.example](backend/.env.example) and [frontend/.env.example](frontend/.env.example). Never put database/password/storage secrets in `VITE_*` variables. The shipped frontend expects a same-origin `/api` proxy. `VITE_API_URL` supports explicit development API origins; separate-origin production hosting additionally requires a matching host CSP, same-site cookies and exact credentialed CORS configuration.

Uploads use the replaceable `backend/src/storage.js` adapter, private filesystem files and MongoDB ownership/reference metadata. Server validation checks size, extension, MIME and actual content: images are decoded/re-encoded, PDFs parsed, unsupported/SVG files rejected. The complete upload directory is never served statically. Draft/pending files require owner/admin authorization. Only assets referenced in a currently assigned reviewed snapshot get public delivery; PDFs use attachment headers. Image thumbnails are bounded to 128/256/512/1024 pixels.

Local files persist only while `UPLOAD_DIR` is retained. Production startup requires an absolute directory and explicit `STORAGE_PERSISTENT=true` acknowledging a mounted durable volume; an ephemeral default is rejected. No object-storage provider or automated backups have been configured. Replacing/removing files saves references before deletion; submission clears unused files. Explicit abandoned-upload maintenance:

```sh
npm run cleanup:uploads -w backend
```

This removes only unreferenced uploads older than 24 hours. Do not schedule or run it against an unintended database/storage pair.

## Verification commands

```sh
npm run typecheck
npm run check:backend
npm run check:secrets
npm test
npm run build
# all of the above:
npm run check
```

No lint command was previously configured; TypeScript and syntax checks are the implemented static checks. Integration tests run isolated real MongoDB processes/replica sets through `mongodb-memory-server`; the first run needs network access to download a MongoDB binary. They never use `MONGODB_URI` or reset user data. GitHub Actions installs the lockfile and runs `npm run check` without production credentials.

Browser QA fixtures use synthetic accounts and temporary files/database only:

```sh
# Terminal 1 — discarded on exit
node tests/browser-server.js
# Terminal 2
EXPO_API_PROXY=http://127.0.0.1:4010 npm run dev -w frontend -- --port 5176 --strictPort
```

`tests/create-browser-fixtures.js` is an explicit optional fixture command for that isolated port only. It does not promote any user. Screenshots are under `checks/`.

## Production preparation

```sh
npm ci
npm run build
# Set production variables on the server using a protected environment file.
# Run from the project root; backend dotenv reads backend/.env through this script:
npm start
# Read-only smoke checks after startup:
node scripts/smoke.mjs https://your-expo.example.com
```

Set `NODE_ENV=production`, transaction-capable `MONGODB_URI`, random `SESSION_SECRET` (32+ characters), exact HTTPS `CORS_ORIGINS`, absolute `UPLOAD_DIR`, `STORAGE_PERSISTENT=true`, and `SERVE_FRONTEND=true` for the integrated SPA/API runtime. `BIND_HOST` defaults to loopback. Proxy trust defaults to false; set only `loopback` for a local host proxy or exact real proxy CIDRs. Never blindly trust arbitrary forwarded headers.

`/api/live` is process liveness. `/api/ready` checks database ping, transaction support, storage startup probe and shutdown state; it returns 503 until required dependencies are ready. `/api/health` retains database-only status for the campus. Requests/body sizes, HTTP timeouts and shutdown are bounded. Production headers include CSP, nosniff, HSTS, framing restrictions and referrer/permissions policies; assets and private API responses have separate cache policies.

An optional multi-stage [Dockerfile](Dockerfile), explicit-volume [compose.production.yaml](compose.production.yaml), and [Nginx TLS example](deploy/nginx.conf.example) are supplied. Docker was unavailable here, so the container image/configuration was not built or deployed. See [operational setup, backups and rollback](docs/OPERATIONS.md) and [verification evidence](docs/VERIFICATION.md) before any staging release.

## Practical limits

Actual mobile hardware, real HTTPS custom-domain cookies, production hosting, Docker builds and external video playback were not verified. The large lazily loaded Three.js chunk still triggers Vite's size warning. Rate limits use process memory: deploy one API process, or add a shared limiter store before horizontal scaling. Storage is a persistent-volume preparation, not a configured managed object store. Email verification/delivery/password reset, payments, multiplayer, AI, VR, live chat, messaging threads, bulk sending and post-approval content revisions are not implemented. The privacy notice describes the implemented use; version 1 is archived in `docs/privacy-v1.md` and new registrations acknowledge version 2.
