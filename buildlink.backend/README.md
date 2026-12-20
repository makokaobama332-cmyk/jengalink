# JengaLink backend

This lightweight Node.js server serves the sibling `buildlink.frontend` folder and handles project requests for the landing page. It uses only Node.js built-in modules.

## Run locally

Requires Node.js 22.13 or newer for the built-in SQLite module.

```powershell
npm run dev
```

This starts the backend API and serves the interactive frontend together at
[http://127.0.0.1:3000](http://127.0.0.1:3000). The development server restarts
when backend files change; frontend changes are available after refreshing the page.
For a normal run without file watching, use:

```powershell
npm start
```

Run the backend's automated integration checks with:

```powershell
npm test
```

The tests start an isolated server with temporary data, then remove that test data when they finish.

Set `PORT` or `HOST` in the environment to change the listening address. Open the
frontend through this server so its catalog and project-request form can reach the API.

## Docker

Run these commands from this `buildlink.backend` directory. The build context is the
parent folder because the server also serves the sibling `buildlink.frontend` files.
The private build context is filtered by `../.dockerignore`; no live SQLite data or
uploads are copied into the image.

```powershell
docker compose up -d --build
```

The site is then available at [http://127.0.0.1:3000](http://127.0.0.1:3000).
Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before the first start to create the initial
administrator:

```powershell
Copy-Item .env.example .env
# Edit .env, then rebuild/recreate the container.
docker compose up -d --build
```

Remove those two bootstrap values once sign-in works; the data volume retains the
account. Application data lives in the named `buildlink-data` volume at
`/var/lib/buildlink`, separate from the image and the static location files.
`docker compose down` preserves it; `docker compose down -v` deletes it.

For live source reloads during development, overlay the development Compose file:

```powershell
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

This mounts `server.js` and the sibling frontend read-only into the container and
runs `npm run dev`. The server restarts on backend changes; refresh the page for
frontend changes.

Run the integration tests in the image with:

```powershell
docker compose run --rm backend npm test
```

### Access from other devices

By default the published port is bound to `127.0.0.1`, so only this machine can
reach the site. For other devices on the same trusted network, set
`HOST_IP=0.0.0.0` in `.env` and recreate the container:

```powershell
docker compose up -d --force-recreate
```

Then open `http://<this-machine-ip>:3000`. This is plain HTTP; use the tunnel
below for public access.

### Public access with Cloudflare Tunnel

The old `npm start` behaviour opened a Cloudflare Tunnel to
`https://getjengalink.co.ke`. To get the same result in Docker, overlay the
tunnel Compose file:

```powershell
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml up -d --force-recreate
```

It starts a `cloudflared` container that connects to the existing tunnel using
the credentials file from `CLOUDFLARE_DIR`/`CLOUDFLARE_TUNNEL_ID` in `.env`.
No inbound firewall port is needed. `cloudflared/config.docker.yml` keeps the
same two hostnames but points the upstream at `backend:3000` on the Compose
network instead of `127.0.0.1:3000`.

To combine live reload with public access, add the dev overlay too:

```powershell
docker compose -f docker-compose.yml -f docker-compose.dev.yml -f docker-compose.tunnel.yml up -d --force-recreate
```

Use the same `-f` flags when stopping the tunnel or the whole stack, for example:

```powershell
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml stop cloudflared
docker compose -f docker-compose.yml -f docker-compose.tunnel.yml down
```

For a production container, set `NODE_ENV=production` and `HOST_IP` in `.env`, put a
trusted HTTPS reverse proxy in front of the published port, and follow the
production guidance below. Set `TRUST_PROXY=true` only when the proxy overwrites
forwarding headers. `FRONTEND_ORIGINS` and `PUBLIC_API_ORIGIN` are available for
split-origin deployments. Copy the `data/backups/` contents out of the volume to
separate storage; see the backup and restore section below.

## Production deployment

JengaLink has not been deployed or configured for a particular hosting provider. Before
opening a public instance:

- Use Node.js 22.13 or newer and set `NODE_ENV=production`. Session cookies then include
  `Secure`, in addition to `HttpOnly` and `SameSite=Strict`; serve the site exclusively
  over HTTPS.
- Terminate TLS with the hosting platform's HTTPS ingress or reverse proxy, and keep the
  Node server reachable only through that trusted ingress. Configure `HOST` and `PORT` to
  match the platform's private service binding.
- Mount a persistent, private volume at `DATA_DIR`. SQLite, verification documents,
  profile photos, feedback media, and backup snapshots must not be stored on an
  ephemeral deployment filesystem or exposed as static files.
- Initialize the administrator using `ADMIN_EMAIL` and `ADMIN_PASSWORD` supplied through
  the hosting platform's secret manager, never source control or a committed `.env` file.
  These variables bootstrap the first admin only. After confirming the account works,
  remove both bootstrap secrets from the runtime configuration; retain access to the
  administrator account through the normal sign-in process.
- Copy each completed SQLite snapshot and its matching `.assets` directory to a separate
  device or off-site storage service. Periodically restore a copy into a separate private
  `DATA_DIR` and verify that sign-in, provider photos, and verification documents work.
- Configure email/SMS/WhatsApp credentials as platform-managed secrets only if outbound
  notifications are enabled, then test delivery with approved sender identities and
  non-production recipients before enabling them for clients.
- Before launch, verify HTTPS redirects and cookie flags, provider verification and
  document privacy, persisted data across a restart, off-site backup restoration, and
  notification delivery or the intended disabled state.

## Security controls

The server applies a restrictive Content Security Policy, clickjacking and MIME-sniffing
protections, a permissions policy, and a strict referrer policy to application responses.
Production responses also include HSTS. State-changing browser requests must be same-origin;
session cookies are `HttpOnly`, `SameSite=Strict`, and, in production, `Secure` with the
`__Host-` prefix. Login attempts, account registration, and guest project submissions have
in-process rate limits: 8 failed sign-ins per account and client address per 15 minutes, 40
failed sign-ins per address per 15 minutes, 5 account registrations per address per hour, and
12 project requests per address per hour. Passwords are stored as salted scrypt hashes, and
uploaded files are size-limited, signature-checked, and kept outside the public frontend.
On POSIX systems, the process uses a restrictive umask and tightens existing data, media,
document, and backup file permissions at startup. On Windows, protect `DATA_DIR` with the
service account's filesystem ACLs.

Rate limits and sessions are held in the Node process. They reset when it restarts and are not
shared between multiple application instances. For a public multi-instance deployment, put a
shared rate limiter or WAF at the HTTPS ingress and use a shared server-side session store.
If the ingress supplies `X-Forwarded-For`, set `TRUST_PROXY=true` only when direct access to
Node is blocked and the ingress overwrites incoming forwarding headers. Do not trust client
forwarding headers on a publicly reachable Node listener.

This application does not currently provide multi-factor authentication, account email
verification, or password recovery. For high-risk production use, add MFA for administrators
and providers, verified email ownership, and a tested account recovery process before launch.

## Database and backups

JengaLink stores accounts, projects, ratings, feedback, and media metadata in
`data/buildlink.sqlite`. On first startup, existing JSON collections in `data/` are
imported once; those legacy JSON files are left untouched and are not used after import.
Profile photos, verification documents, and feedback attachments remain in private
`data/media/` and `data/verification-documents/` directories.

A consistent SQLite snapshot and copies of both private file directories are created at
startup when the latest complete backup is at least 24 hours old, then daily. Backups are
stored together under `data/backups/` and the newest 14 snapshots are retained. Admins can
list snapshots with `GET /api/admin/backups`, create one with `POST /api/admin/backups`,
and download its SQLite file from `GET /api/admin/backups/:name`. All endpoints require
administrator sign-in. The companion `.assets` directory contains the matching media and
verification-document files; retain it with its `.sqlite` snapshot. Legacy JSON files are
left in place after migration as stale copies. Keep them private and remove them only after
verifying the migrated database and at least one complete backup.

For a manual restore, stop JengaLink and preserve the current data directory. Create a
separate private restore directory, copy the chosen snapshot there as `buildlink.sqlite`,
and restore that snapshot's `media` and `verification-documents` directories from the
companion `.assets` directory. Start JengaLink with `DATA_DIR` set to that restore directory.
This avoids mixing a restored database with stale SQLite write-ahead log files. Do not
restore a database without its matching file assets. For disaster recovery, copy the
`data/backups/` directory to a separate device or storage service; backups on the same
computer do not protect against disk failure.

## Provider project notifications

Professionals and suppliers can opt in to project notifications in their signup form or
change channel preferences in their workspace. JengaLink sends notifications when a client
confirms a professional or submits a request to selected suppliers. Only opted-in channels
are used; no social-media passwords or account credentials are collected.

Configure outbound services in the backend process environment:

- Email: `RESEND_API_KEY` and `MAIL_FROM` (a sender verified with Resend).
- SMS: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_SMS_FROM`.
- WhatsApp: the Twilio credentials above, `TWILIO_WHATSAPP_FROM` (an approved WhatsApp
  sender, in `whatsapp:+...` format), and `TWILIO_WHATSAPP_CONTENT_SID` (an approved message
  template with four variables: request type, project reference, project type, and location).

SMS and WhatsApp recipients must provide an international phone number such as
`+255712345678`. Providers must opt in to each channel. WhatsApp delivery is subject to
Meta/Twilio messaging rules, including approved templates where required. If a channel is
selected but its service is not configured or rejects a message, JengaLink logs the failure;
the project request remains saved and providers can still see it in their workspace.

## Roles and admin setup

The public project form accepts briefs from clients, including region, district, ward,
and requested professions. Professionals can manage their own profile and see/respond
to projects assigned to them. New and materially changed professional profiles are
unverified and excluded from recommendations until an administrator verifies them.
Professional registration requires a credential or registration document; suppliers
must upload a trading license when registering. The signup flow creates the account and
then securely uploads the document to its private verification queue. If a file upload
fails, the account remains created and the document can be retried from the signed-in
workspace. Professionals can upload additional documents there. Supplier businesses can
register their business name, contact information,
products, description, and location, then upload a trading license from their supplier
workspace. Supplier accounts and uploaded licenses remain unverified until reviewed by an
administrator. Changes to a supplier's business identity or location require reverification.
Professionals enter whole years of experience (0–60) during registration and can update
the value in their profile; clients and administrators can see the listed experience.
The standalone sign-in page is available at `/login.html`.

Verification documents are limited to PDF, JPEG, and PNG files up to 5 MB. File signatures
are checked on upload; documents are stored outside the public frontend and can only be
downloaded by an administrator after signing in. Professionals can keep up to ten
verification documents; a new supplier license replaces that supplier's previous license.

For each requested profession, JengaLink recommends up to five verified professionals,
ranking same ward first, then district, then region, with client ratings as the tie-breaker.
The client reviews the recommendations and confirms one or more professionals per requested
profession. Confirmed professionals receive the project in their workspace and can
accept or decline it. Clients can add or change professional assignments as a project
progresses; replacing an accepted professional removes that assignment and requires client
confirmation. Exact GPS coordinates are not collected.

Clients may create a client account before requesting a project, or submit a request and then
create a password in the immediate follow-up dialog. The account email must match the email
on the request so the project can be linked securely. New client and professional accounts
are signed in immediately and can later use the shared sign-in form. After signing in, each
role is taken to its dashboard. Clients can update project details, phone, and budget while
a request is awaiting review, and can cancel it until it is completed or archived. Older
guest projects can still be accessed through their private review link and linked to a client
account by creating an account with the same request email.
Profession and supply selections show all available catalog options as checkbox lists in the
client request form, with search/filter fields below each list. All options can be checked or
unchecked without a selection limit; filtering does not clear selections.

Clients can also select one or more building-supply categories in the project form.
The project workspace shows active suppliers with an approved trading license for each
category, ordered by same ward, district, region, then other region. Clients can preselect one or
more verified suppliers alongside their professionals; supply requests are sent after the team
is confirmed. They can include multiple suppliers in the same category. Selected suppliers
can see the project details in their workspace and accept or decline. Clients can add suppliers
after another supplier accepts, while keeping accepted assignments. Suppliers are matched by their
registered supply category, verification status, and business location. Client recommendations
include each verified provider's listing email and phone number, plus the relevant profile,
experience, business/contact name, ratings, category, and proximity details. Professional
contact phone numbers can be added during signup or updated in the profile. Providers are told
that these contact details become visible to clients after verification. Opted-in providers
are notified by configured email, SMS, or WhatsApp services when projects are assigned. While the client
request page is open with a project location and selected categories, professional and supplier
recommendations refresh automatically every 30 seconds and when the page becomes visible again.
Newly signed-up professionals and suppliers become recommendable after their verification is
approved by an administrator.

Administrators can manage project requests, professional and supplier listings, account
access, project assignments/status, verification documents, and client ratings. A
professional or supplier cannot be verified until an administrator approves at least one
relevant uploaded document. After an administrator marks a project complete, its client can
leave one gold-star rating and written comment for the project, each assigned professional,
and each selected supplier, with up to five photos or videos per feedback entry. Photos may
be JPEG, PNG, or WebP up to 8 MB each; videos may be MP4 or WebM up to 50 MB, with a combined
50 MB limit per feedback entry. File signatures are checked and media is stored outside the
public frontend. The private review link is returned with the request and kept in the
submitting browser. New client feedback and its media remain private until an administrator
approves it; only approved feedback from completed projects is shown to future clients,
without client names or contact details. Administrators can also enter professional ratings,
which remain administrative records and are not presented as client feedback.

Professionals and suppliers can upload or replace a JPEG, PNG, or WebP identification photo
up to 5 MB from their signed-in workspaces. A clear passport-style head-and-shoulders image
is recommended for professionals; suppliers can use a photo of the contact person or business.
Photos are displayed on client recommendations and project reviews only while the account is
active and verified. Clients can browse the public FAQ section on the home page.

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` before the first startup to create the initial
administrator. The password must be 8–128 characters and include uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters. The credentials initialize
the first admin account in the database; subsequent sign-ins use the stored password hash.
Do not expose these environment variables or the data folder. For example, in PowerShell:

```powershell
$env:ADMIN_EMAIL = "admin@example.com"
$env:ADMIN_PASSWORD = "use-a-strong-password-with-letters-8A!"
npm start
```

For isolated local testing, set `DATA_DIR` to a private writable directory. This
directory stores accounts, project request contact details, and private verification
documents and feedback-media files in its `verification-documents` and `media`
subdirectories.

## API

- `GET /api/health` — server health.
- `GET /api/catalog` — project types, Tanzanian region/district/ward data, and trades.
- `GET /api/professionals/search` — find nearby professionals by profession and project ward, ordered by locality and rating.
- `GET /api/suppliers/search` — find active, verified suppliers for a selected category and project location, ordered by proximity.
- `GET|PATCH /api/professional/profile` — view or update the signed-in professional’s own profile.
- `POST /api/professional/photo` — upload or replace the signed-in professional’s profile photo.
- `GET /api/professionals/:id/photo` — view an active, verified professional’s public photo (or the signed-in owner’s photo).
- `POST /api/supplier/photo` — upload or replace the signed-in supplier’s identification photo.
- `GET /api/suppliers/:id/photo` — view an active, verified supplier’s public photo (or the signed-in owner’s photo).
- `POST /api/professional/documents` — upload a private professional credential for review.
- `GET /api/professional/requests`, `PATCH /api/professional/requests/:id` — review and accept/decline assigned requests.
- `POST /api/requests` — validate and save a project request.
- `POST /api/professionals` — register a professional with one listed profession.
- `POST /api/clients` — register and sign in a client account.
- `GET /api/client/requests` — list projects belonging to the signed-in client account.
- `POST /api/suppliers` — register a supplier account.
- `GET|PATCH /api/supplier/profile`, `POST /api/supplier/documents` — manage supplier details and upload its trading license.
- `GET /api/supplier/requests`, `PATCH /api/supplier/requests/:id` — see client requests and accept or decline each supplier assignment.
- `GET|POST|PATCH /api/projects/:id/messages` - read, send, or mark project messages as read. Clients can message the assigned team or one assigned professional/supplier; providers can message the team or privately message the client. Shared messages reach every assigned professional and supplier who has not declined. Provider request lists include unread message counts. Sending is rate limited.
- `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` — session sign-in.
- `/api/admin/professionals`, `/api/admin/suppliers`, `/api/admin/documents`, `/api/admin/users`, `/api/admin/requests`, `/api/admin/ratings` — admin-only system management and document review/download.
- `GET|POST /api/admin/backups`, `GET /api/admin/backups/:name` — list/create SQLite snapshots and download a snapshot (admin only; keep its companion `.assets` folder).
- `GET /api/public/feedback` — administrator-approved, de-identified client feedback for completed projects.
- `GET /api/public/feedback-media/:id` — serve an attachment only after its feedback is approved and its project is completed.
- `POST /api/client/requests/:id/feedback-media` — upload private client photos or videos using the request review token and target headers.
- `/api/client/requests/:id`, `/confirm`, `/suppliers/confirm`, and `/ratings` — private provider choices, team and supplier selection, and project/professional/supplier feedback using the request review token or the owning signed-in client account. Clients can replace pending or declined providers; an accepted assignment is locked.
- `PATCH /api/admin/ratings/:id` — approve or hide client feedback; `POST /api/admin/ratings` records an administrator rating for a professional.
- `GET /api/admin/feedback-media/:id` — view client feedback attachments for administrator moderation.

The request endpoint accepts JSON fields `name`, `email`, `phone`, `region`, `district`,
`ward`, `projectType`, `budgetTzs`, `trades`, `supplierCategories`, `supplierIds`, and
`details`. At least one trade is required; supplier categories and selections are optional.
Supplier IDs must come from the verified recommendations for the request's selected
categories and location. Budgets are in Tanzanian shillings. A successful submission returns HTTP
`201` with a request reference and a private review token. Location choices are loaded from
`data/tanzania-locations.json`; its MIT license and source attribution are in
`data/tanzania-locations-LICENSE.txt`.

Accounts, project requests, ratings, and feedback metadata are stored in
`data/buildlink.sqlite`. Keep the data directory private and do not expose it publicly.
This local demo uses in-memory sessions and does not include password recovery.

Previously saved Kenyan project requests retain their original county and KSh budget
data; new requests use Tanzanian regions and TZS.
