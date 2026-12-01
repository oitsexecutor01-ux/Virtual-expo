# Verification evidence — 25 November 2026

## Actual checks

| Check | Result |
| --- | --- |
| Frontend TypeScript | Passed |
| Backend/shared syntax | Passed |
| Source secret-pattern scan | Zero potential secrets; values never printed |
| Production dependency audit | `npm audit --omit=dev --audit-level=high`: zero vulnerabilities reported |
| Full Node test suite | 37 passed, zero failed/skipped |
| Final targeted runtime/header tests | 2 passed after final CSP/proxy changes |
| Vite production build | Passed; large lazy Three.js chunk warning remains |
| Real Node startup/readiness/SPA and SIGTERM | Passed against isolated QA database; exited 0 |
| Local production-build smoke | `/api/live`, `/api/ready`, `/api/halls`, deep SPA route: 200; unauthenticated admin overview: 401 |
| Production CSP/browser rendering | Verified local fonts, worker blob imports, approved booth surfaces/panel; no error/warning entries in the final fresh production-page check |
| Dump/restore exercise | Isolated MongoDB tools restore: ten halls, 500 slots; two uploaded files copied with matching SHA-256 checksums |
| Container build/deployment | Not run: Docker unavailable |
| Real hosting / TLS / custom-domain cookies | Not deployed or verified |

The full suite ran on isolated real MongoDB processes and one-node replica sets using `mongodb-memory-server` / MongoDB 7.0.24. No configured user/production database was seeded or reset. The restore exercise used only temporary synthetic QA records, restored to a separate namespace, then removed that restored namespace/archive. It does not establish that production backups are configured.

## Tested data and authorization boundaries

Tests cover exactly ten halls and 500 globally unique/stable slot IDs, five zones of ten slots, collision and approach points, seed repetition without overwriting assignments, slot/hall indexes, degraded database responses, exact CORS, normalized unique emails, password hashing, expiring/revoked sessions, CSRF/origin checks, public privilege injection, owner-only profile/application operations, decoded upload validation, private assets, draft preservation, double submission, approved-read-only behavior, changes-requested resubmission and rate limiting.

Admin tests cover authenticated authorization on all admin read/write capabilities, draft exclusion, review filtering/pagination, private detail/assets, versioned decisions, feedback/rejection audits, competing approvals with one winner, idempotent retries, unchanged total slot count, one-to-one Assignment indexes, atomic moves, failed destination preservation, immutable reviewed public profiles and standalone-transaction refusal.

Interaction tests cover login/consent/conditional phone validation, server-resolved recipient identity, approved-product restrictions, same-key retry deduplication while allowing separate identical enquiries, visitor/exhibitor cross-account denial, private favourite histories, reassignment-following company links, preserved historical enquiry location/recipient, CSV formula/quote safety, controlled PDF downloads, bounded directory queries, provider URL allowlists, aggregate opens and stored enquiry/status counts. No identifiable browsing history is returned to exhibitors.

## Browser journeys actually exercised

- Visitor registration, private digital pass, profile/interests, logout/login.
- Guest campus entry; ten halls each with its own 50-option booth selector; cross-hall booth search; booth details and return/reset/quality controls; desktop movement.
- Existing visitor applying as exhibitor; draft save, logo/banner upload, review preview, permission confirmation, pending status and login restoration.
- Protected admin entry, explicit CLI promotion of a synthetic existing account, full review, approval into H02-B010, reassignment into H03-B020 and visible history.
- Exhibitor approved dashboard, current assignment, View My Booth and deep URL reload.
- Guest Send Enquiry prompting login and returning to the original company/booth with the form open; consented submission, own visitor history, favourite save/remove.
- Exhibitor lead dashboard, in-progress status update and real CSV download.
- Company directory/search and company details without a mounted WebGL canvas; 390 × 844 responsive layout, movement/look pads, Escape close and focus restored to View Booth.
- Production-built deep route with CSP enabled, local font workers, procedural geometry, reviewed banner/logo/fascia, product/no-image and empty media/download states.

Screenshots under `checks/` contain synthetic fixture data, not real participant records. External YouTube/Vimeo playback and physical touch hardware were not exercised; their URL validation and provider conversion were checked in code tests. PDF content/ownership/download headers were integration-tested; the browser fixture's media/document fields were empty.

## Performance measurements and limits

Environment: Codex in-app browser on macOS arm64; local development server, page viewport approximately 714 × 944 at the recorded desktop sample; low quality caps DPR at 1. A 390 × 844 layout was also inspected using viewport emulation, which is not physical-device testing.

An unassigned hall produced approximately 60.0–60.3 FPS during local QA. GPU counters returned to 92 geometries and two textures after two complete ten-hall cycles and returning to Hall 01, matching the starting counts. Draw-call observations varied with viewport/frustum (46–101). These are short development samples, not a heap leak proof, stress test, unique attendance measure or production/mobile performance guarantee. Final loading/fascia fixes were subsequently checked in the production browser; no physical-device benchmark is claimed.

Booth shells/counters/fascia structures now use five instanced sets plus instanced bases; remaining boxes share geometry/materials. Canvas is retained across hall changes. Only the campus or one hall is mounted. Textures use bounded public image widths; obsolete textures are disposed. Video frames load only after a click and unmount on tab/booth close. DOM loading/diagnostic overlays avoid the observed nested React-root cleanup error from Drei HTML overlays. Company fascia uses local system-font canvas textures so non-Latin names do not trigger external font fallback downloads.

Entry JavaScript decreased from approximately 302.65 kB (91.52 kB gzip) before route splitting to 256.88 kB (80.52 kB gzip). The final lazy Scene chunk is approximately 1,044.42 kB (298.09 kB gzip), and Vite still warns about its size. Account/admin-only direct routes avoid that chunk; the home page intentionally loads it for the real campus preview. Shared form styles are global so direct booth/2D routes are styled without first visiting account pages.

## Remaining deployment decisions

Choose an authorized staging host/domain, transaction-capable MongoDB credentials, HTTPS certificate/proxy setup and a durable private upload volume (or implement/configure a managed object-storage adapter). Set protected environment variables on the server, verify actual proxy CIDRs/cookie origins, build/test the optional Docker image, and configure monitored backups before a real release. The GitHub Actions workflow was added but has not run on a remote repository in this session. No automated email, verification/reset delivery or post-approval revision workflow exists.
