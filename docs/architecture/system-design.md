# CareerMatch system design

This document describes CareerMatch as it exists today and the proposed production architecture. It is a design record. Application code is unchanged by this document.

CareerMatch is a video-first hiring product. Recruiters watch short candidate introduction videos and like or pass. Candidate self-serve profiles and uploads are planned.

## How to read this document

Each major section separates three kinds of statements:

| Label | Meaning |
| --- | --- |
| **Current** | Implemented in this repository today. |
| **Proposed** | Target architecture for long-term scale and deployment. |
| **Unresolved** | A decision that still needs an explicit choice before or during migration. |

When a proposed item depends on an unresolved decision, the document says so.

## Goals of the proposed architecture

The proposed system keeps one monorepo and splits runtime responsibilities:

- Next.js is the browser-facing application and Auth0 BFF.
- NestJS is a modular monolith that owns application data and business logic.
- Next.js and NestJS deploy as separate Cloud Run services.
- Auth0 authenticates users. The BFF stores an encrypted session.
- Prisma and PostgreSQL remain the system of record.
- Shared Zod contracts stay in `packages/shared`.
- Candidate videos live in Cloud Storage. Browsers upload and play media directly with short-lived signed URLs.
- Slow media work runs in asynchronous workers.
- Terraform provisions cloud resources. GitHub Actions builds, tests, and deploys.

NestJS owns application data and business logic. The BFF authenticates the browser, holds the session, and forwards authorized requests. Workers process media and write results back through NestJS or through NestJS-owned storage conventions.

---

## Current architecture

### Current repository layout

CareerMatch is an npm-workspaces monorepo.

```text
career-match/
├── apps/
│   ├── api/                 Express API, Prisma schema, Auth0 session login
│   └── web/                 Vite + React SPA
├── packages/
│   └── shared/              Zod schemas and TypeScript types
├── docker-compose.yml       Local PostgreSQL 16
└── package.json
```

There is no `docs/` tree before this file, no Terraform, no GitHub Actions workflows, and no automated test suite.

### Current runtime

```mermaid
flowchart LR
  Browser["Browser<br/>React SPA"]
  Vite["Vite dev server<br/>localhost:5173"]
  Express["Express API<br/>localhost:3001"]
  Auth0["Auth0"]
  PG["PostgreSQL 16<br/>Docker"]
  Videos["Local MP4 files<br/>apps/web/public/videos"]

  Browser --> Vite
  Vite -->|"proxy /auth, /candidate-profiles,<br/>/liked-candidates, /passed-candidates, /swipes"| Express
  Browser -->|"Auth0 callback hits API host"| Express
  Express --> Auth0
  Express --> PG
  Browser --> Videos
```

**Current**

- Frontend: React 19, TypeScript, Vite 6. One `App.tsx`. Views are in-memory: review, liked, passed.
- Backend: Node.js, Express 5, TypeScript. Most routes live in `apps/api/src/index.ts`. Auth routes live in `apps/api/src/auth/router.ts`.
- Database: PostgreSQL 16 via Docker Compose. Prisma 6.
- Auth: Auth0 Regular Web Application, authorization code + PKCE, `express-session`, HttpOnly cookie `careermatch.sid`.
- Sessions: in-memory `MemoryStore`. One API process only.
- Media: `CandidateProfile.videoUrl` is a string. Local files are served by Vite from `apps/web/public/videos`. Video binaries are gitignored.
- Local cookie strategy: Vite proxies API paths so the session cookie stays on `http://localhost:5173`.

### Current application responsibilities

| Component | Current responsibility |
| --- | --- |
| `apps/web` | Landing, login redirect, review feed, liked list, passed list, swipe actions. |
| `apps/api` | Auth0 login/callback/logout, session, recruiter upsert, candidate feed, likes, passes, swipe create and PASS-to-LIKE update. |
| `packages/shared` | Request and response shapes. No runtime server. |
| PostgreSQL | Recruiters, candidate profiles, swipes. |
| Auth0 | Recruiter identity provider. |

### Current HTTP endpoints

| Method | Path | Auth | Owner file |
| --- | --- | --- | --- |
| `GET` | `/` | Public | `apps/api/src/index.ts` |
| `GET` | `/auth/login` | Public | `apps/api/src/auth/router.ts` |
| `GET` | `/auth/callback` | Public | `apps/api/src/auth/router.ts` |
| `GET` | `/auth/logout` | Public | `apps/api/src/auth/router.ts` |
| `GET` | `/candidate-profiles` | Recruiter session | `apps/api/src/index.ts` |
| `GET` | `/liked-candidates` | Recruiter session | `apps/api/src/index.ts` |
| `GET` | `/passed-candidates` | Recruiter session | `apps/api/src/index.ts` |
| `POST` | `/swipes` | Recruiter session | `apps/api/src/index.ts` |
| `PATCH` | `/swipes` | Recruiter session | `apps/api/src/index.ts` |

Protected handlers identify the recruiter from `req.recruiter`. They do not accept a recruiter ID from the frontend.

### Current data model

```mermaid
erDiagram
  Recruiter ||--o{ Swipe : makes
  CandidateProfile ||--o{ Swipe : receives

  Recruiter {
    uuid id
    string auth0Id
    string email
    string name
  }

  CandidateProfile {
    string id
    string firstName
    string lastName
    string title
    string location
    string[] skills
    string bio
    string videoUrl
  }

  Swipe {
    string id
    uuid recruiterId
    string candidateProfileId
    enum action
  }
```

**Current rules**

- A recruiter is upserted by Auth0 `sub` stored as `auth0Id`.
- A swipe is unique on `(recruiterId, candidateProfileId)`.
- `POST /swipes` creates `LIKE` or `PASS`.
- `PATCH /swipes` updates an existing `PASS` to `LIKE`.
- The review feed excludes any candidate the recruiter has already swiped.
- Liked and passed lists return that recruiter’s matching candidate profiles.

**Current gaps**

- No candidate account or profile owner.
- No organization or membership model. A recruiter is a single user with personal swipes.
- `videoUrl` has no storage key, content type, or processing status.
- `skills` is a string array.
- The feed returns every remaining unswiped candidate.
- Recruiter email is optional and not unique.

### Current authentication flow

```mermaid
sequenceDiagram
  participant Browser
  participant Vite as Vite :5173
  participant API as Express :3001
  participant Auth0
  participant DB as PostgreSQL

  Browser->>Vite: GET /auth/login
  Vite->>API: proxy /auth/login
  API->>API: store PKCE state, verifier, nonce on session
  API-->>Browser: redirect to Auth0
  Browser->>Auth0: authenticate
  Auth0-->>API: GET /auth/callback on API host
  API->>Auth0: exchange code with PKCE
  API->>DB: upsert Recruiter by auth0Id
  API->>API: regenerate session, store auth0Id
  API-->>Browser: redirect to WEB_ORIGIN
  Browser->>Vite: GET /candidate-profiles with cookie
  Vite->>API: proxy with careermatch.sid
  API->>API: loadRecruiter, requireAuth
  API->>DB: load unswiped profiles for req.recruiter.id
  API-->>Browser: candidate JSON
```

**Current security properties**

- The browser stores an HttpOnly session cookie. It does not store Auth0 tokens.
- `SESSION_SECRET` signs the session cookie.
- Cookie `secure` is enabled only when `NODE_ENV=production`.
- CORS allows `WEB_ORIGIN` with credentials.
- `AUTH0_CALLBACK_URL` is currently on the API host, for example `http://localhost:3001/auth/callback`.

**Current scale limits**

- `MemoryStore` cannot share sessions across processes.
- Prisma connects directly to local PostgreSQL. There is no Cloud SQL connectivity path and no connection pooler.
- Videos are local files.
- The API is one Express process with routes in a small number of files.

---

## Proposed architecture

### Proposed system context

```mermaid
flowchart TB
  RecruiterBrowser["Recruiter browser"]
  CandidateBrowser["Candidate browser<br/>future"]
  Auth0["Auth0"]

  subgraph CloudRun["Cloud Run"]
    Web["Next.js BFF<br/>careermatch-web"]
    API["NestJS modular monolith<br/>careermatch-api"]
    Worker["Async worker<br/>careermatch-worker"]
  end

  SQL["Cloud SQL PostgreSQL"]
  GCS["Cloud Storage<br/>candidate videos"]
  Queue["Job queue"]
  SM["Secret Manager"]

  RecruiterBrowser -->|"app requests"| Web
  CandidateBrowser -->|"app requests"| Web
  RecruiterBrowser -->|"direct playback"| GCS
  CandidateBrowser -->|"direct upload"| GCS
  Web --> Auth0
  Web -->|"authenticated server calls"| API
  API --> SQL
  API -->|"sign URLs, verify objects"| GCS
  API --> Queue
  Worker --> Queue
  Worker --> GCS
  Worker -->|"update media status"| API
  Web --> SM
  API --> SM
  Worker --> SM
```

**Proposed**

- The browser talks to Next.js for application requests. Next.js talks to NestJS.
- Video bytes move directly between the browser and Cloud Storage. NestJS issues signed URLs and later verifies the stored object.
- NestJS is the only application service that owns Prisma writes for product data.
- Cloud Storage holds source and processed videos.
- Workers handle transcoding, thumbnails, and later transcript or summary jobs.
- Terraform defines Cloud Run, Cloud SQL, Storage, secrets, IAM, and networking.
- GitHub Actions runs lint, typecheck, tests, image builds, and environment deploys.

### Proposed application responsibilities

| Application | Owns | Does not own |
| --- | --- | --- |
| Next.js BFF (`apps/web`) | UI, routing, Auth0 login/callback/logout, encrypted session cookie, request forwarding, response shaping for the browser. | Product rules, Prisma writes, swipe uniqueness, feed exclusion, media processing. |
| NestJS API (`apps/api`) | Recruiters, candidates, swipes, authorization, Prisma/PostgreSQL, signed upload/download policy, upload verification, job enqueue, business validation with shared Zod contracts. Future organization and membership rules also live here. | Browser session cookies, Auth0 redirects, video transcoding, proxying video bytes. |
| Worker (`apps/worker`) | Asynchronous media and later AI jobs. Reports status back to NestJS. | User sessions, recruiter swipe decisions, public browser API. |
| `packages/shared` | Zod schemas and shared TypeScript types used by web, API, and workers. | Persistence or auth. |
| Auth0 | User authentication and identity tokens. | CareerMatch recruiter/candidate rows or swipe state. |
| Cloud SQL | Durable application data. | Session cookies, if encrypted BFF sessions are adopted. |
| Cloud Storage | Video objects. | Profile metadata. |

### Proposed service boundaries

```mermaid
flowchart LR
  subgraph Public["Public boundary"]
    Browser["Browser"]
    Web["Next.js BFF"]
  end

  subgraph Private["Private application boundary"]
    API["NestJS API"]
    Worker["Worker"]
  end

  subgraph Data["Data boundary"]
    SQL["PostgreSQL"]
    GCS["Cloud Storage"]
  end

  Browser -->|"HTTPS + encrypted session cookie"| Web
  Browser -->|"signed upload and playback URLs"| GCS
  Web -->|"service identity + end-user identity"| API
  API --> SQL
  API --> GCS
  Worker --> GCS
  Worker --> API
```

**Proposed boundary rules**

1. The browser calls Next.js for application requests. Video upload and playback go directly to Cloud Storage with signed URLs.
2. NestJS accepts calls from the BFF and from workers only after service authentication proves which service is calling.
3. NestJS derives the acting recruiter or candidate from verified user identity. It ignores any client-supplied user ID. Service identity alone does not authorize a recruiter or candidate action.
4. Workers do not expose a public product API.
5. Cloud Run reaches PostgreSQL through a private connectivity path. Connection pooling is a separate control that limits how many database connections those instances open. Workers reach product data through NestJS unless a later decision grants a narrow worker database role.
6. Cloud Storage objects are private. NestJS issues short-lived signed URLs. After a browser upload, NestJS verifies the object before marking media complete or enqueueing work.

### Proposed directory structure

```text
career-match/
├── apps/
│   ├── web/                      Next.js BFF and UI
│   │   ├── app/                  Routes: landing, review, liked, passed, auth
│   │   ├── components/           Review card, lists, navigation
│   │   ├── lib/                  Session helpers, NestJS client
│   │   └── Dockerfile
│   ├── api/                      NestJS modular monolith
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── auth/             Identity verification, recruiter/candidate guards
│   │   │   ├── recruiters/
│   │   │   ├── candidates/
│   │   │   ├── swipes/
│   │   │   ├── media/            Signed URLs, upload verification, video metadata
│   │   │   ├── organizations/    Future orgs, memberships, and roles
│   │   │   ├── jobs/             Enqueue worker tasks
│   │   │   └── prisma/
│   │   ├── prisma/               Schema and migrations
│   │   └── Dockerfile
│   └── worker/                   Async media worker
│       ├── src/
│       └── Dockerfile
├── packages/
│   └── shared/                   Zod contracts and shared types
├── infra/
│   └── terraform/                Cloud Run, Cloud SQL, Storage, IAM, secrets
├── .github/
│   └── workflows/                CI, image build, deploy
├── docs/
│   └── architecture/
│       └── system-design.md
├── docker-compose.yml            Local PostgreSQL, and later local queue/storage emulators
└── package.json
```

**Proposed NestJS modules**

| Module | Responsibility |
| --- | --- |
| `auth` | Verify service identity and user identity separately. Map Auth0 `sub` to an internal user. |
| `recruiters` | Recruiter profile read and upsert after login. |
| `candidates` | Candidate profile read, and later create/update/publish. |
| `swipes` | Create like/pass, list liked/passed, update PASS to LIKE. |
| `media` | Issue upload/playback URLs. Verify uploaded objects. Store object keys and processing state. |
| `organizations` | Future hiring-team model: organizations, memberships, and roles. |
| `jobs` | Enqueue transcode and later transcript jobs. Accept worker status updates. |
| `prisma` | Shared Prisma client and transaction helpers. |

Current Express route behavior should move into these modules without changing the recruiter rules.

### Proposed authentication and session model

**Proposed**

- Auth0 remains the identity provider.
- Next.js is the confidential client and BFF.
- After Auth0 callback, Next.js stores an encrypted session cookie on the web origin.
- The browser never receives Auth0 access tokens or the NestJS service credential.
- Next.js calls NestJS with two separate credentials:
  - **Service authentication** proves the caller is the Next.js BFF or the worker. Cloud Run IAM is the proposed mechanism.
  - **User authentication** proves which recruiter or candidate is acting. The BFF derives this from the encrypted session.
- NestJS verifies service identity first, then user identity, then loads or upserts the internal `Recruiter` row.
- NestJS continues to authorize swipe and feed queries with the internal recruiter ID.
- A valid service identity does not grant permission to act as an arbitrary user. A user subject presented without service authentication is rejected.

Encrypted sessions fit Cloud Run because any web instance can read the cookie. They also make logout and forced revocation weaker than a server-side session store. That tradeoff is listed under unresolved decisions.

```mermaid
sequenceDiagram
  participant Browser
  participant Web as Next.js BFF
  participant Auth0
  participant API as NestJS
  participant DB as PostgreSQL

  Browser->>Web: GET /auth/login
  Web-->>Browser: redirect to Auth0
  Browser->>Auth0: authenticate
  Auth0-->>Web: GET /auth/callback
  Web->>Auth0: exchange code
  Web->>Web: create encrypted session cookie
  Web->>API: upsert recruiter with verified Auth0 subject
  API->>DB: upsert Recruiter by auth0Id
  Web-->>Browser: redirect to review, Set-Cookie
  Browser->>Web: GET review data with session cookie
  Web->>Web: decrypt session
  Web->>API: GET candidate feed as that recruiter
  API->>API: authorize recruiter
  API->>DB: unswiped profiles for recruiter
  API-->>Web: candidate JSON
  Web-->>Browser: rendered review data
```

### Proposed recruiter review flow

```mermaid
sequenceDiagram
  participant Browser
  participant Web as Next.js BFF
  participant API as NestJS
  participant DB as PostgreSQL
  participant GCS as Cloud Storage

  Browser->>Web: open review
  Web->>API: get next candidates for session recruiter
  API->>DB: exclude candidates already swiped by recruiter
  API->>GCS: sign playback URLs
  API-->>Web: profiles with playable video URLs
  Web-->>Browser: review UI
  Browser->>GCS: play video directly with signed URL
  Browser->>Web: POST like or pass
  Web->>API: create swipe for session recruiter
  API->>DB: insert unique swipe
  API-->>Web: saved swipe
  Browser->>Web: open passed candidates
  Web->>API: list PASS swipes for session recruiter
  API-->>Web: passed profiles
  Browser->>Web: change pass to like
  Web->>API: update existing PASS swipe to LIKE
  API->>DB: update swipe where recruiter, candidate, PASS
```

**Proposed business rules that stay the same**

- Identify the recruiter on the server.
- Keep one swipe per recruiter and candidate.
- Exclude liked and passed candidates from the review feed.
- Change PASS to LIKE by updating the existing swipe.

### Proposed media flow

Candidate upload is future product work. The proposed architecture still needs a media path because current videos are local files.

```mermaid
sequenceDiagram
  participant Candidate as Candidate browser
  participant Web as Next.js BFF
  participant API as NestJS
  participant GCS as Cloud Storage
  participant Queue as Job queue
  participant Worker as Worker
  participant DB as PostgreSQL

  Candidate->>Web: request video upload
  Web->>API: create upload session for authenticated candidate
  API->>DB: create pending media record
  API-->>Web: signed upload URL
  Web-->>Candidate: signed upload URL
  Candidate->>GCS: upload source video directly
  Candidate->>Web: confirm upload
  Web->>API: report upload complete
  API->>GCS: verify object exists, size, content type, and key
  API->>DB: mark media uploaded only after verification
  API->>Queue: enqueue transcode job
  Worker->>Queue: claim job
  Worker->>GCS: read source, write processed video
  Worker->>API: report ready or failed
  API->>DB: update media status and playback key
```

NestJS does not treat the browser confirmation as proof of upload. It checks Cloud Storage for the expected object key, size, and content type, and rejects missing or mismatched objects. Video bytes do not pass through Next.js or NestJS.

Until candidate accounts exist, NestJS can still serve recruiter playback by signing URLs for existing profile videos after those files are moved into Cloud Storage. Recruiters then load those videos directly from Cloud Storage.

### Future organization and membership model

**Current**

Recruiters are independent users. Swipes belong to one recruiter.

**Proposed later**

Hiring teams are modeled in NestJS as organizations with memberships:

- `Organization` is the hiring team.
- `Membership` links a recruiter to an organization and stores a role.
- NestJS authorizes team actions from membership, after user authentication.
- Candidate profiles stay owned by the candidate, not by a recruiter organization.

Whether likes and passes stay personal or become visible to the organization is unresolved.

### Proposed security boundaries

```mermaid
flowchart TB
  subgraph Internet
    Browser["Browser"]
    Auth0["Auth0"]
  end

  subgraph WebService["Next.js Cloud Run"]
    Session["Encrypted session cookie"]
    BFF["BFF handlers"]
  end

  subgraph ApiService["NestJS Cloud Run"]
    Guards["Auth guards"]
    Domain["Recruiters, candidates, swipes, media"]
  end

  subgraph WorkerService["Worker Cloud Run"]
    Jobs["Media jobs"]
  end

  DB["Cloud SQL"]
  Bucket["Private Cloud Storage bucket"]

  Browser --> Session
  Browser --> Auth0
  Browser -->|"signed media URLs"| Bucket
  Session --> BFF
  BFF -->|"service identity + user identity"| Guards
  Guards --> Domain
  Domain --> DB
  Domain --> Bucket
  Jobs --> Bucket
  Jobs -->|"worker service identity"| Guards
```

**Proposed controls**

- HTTPS everywhere in deployed environments.
- Encrypted, HttpOnly, Secure, SameSite session cookie on the Next.js origin.
- Auth0 client secret, session encryption key, database URL, and signing keys in Secret Manager.
- NestJS requires service authentication from the BFF and worker, and user authentication for recruiter or candidate actions.
- Worker Cloud Run accepts job execution only from the queue or NestJS, using service identity.
- Cloud Run reaches PostgreSQL over private connectivity, such as private IP or the Cloud SQL connector. Pooling is configured separately so autoscaled instances do not exhaust database connections.
- Storage buckets are private. Signed URLs expire. NestJS verifies uploaded objects before accepting them.
- Shared Zod contracts validate inbound API bodies.
- Logs omit tokens, cookies, and signed URL query strings.

### Proposed scalability considerations

| Concern | Proposed approach |
| --- | --- |
| Web and API scale | Cloud Run autoscaling, separate services, listen on `PORT`, health checks. |
| Sessions | Encrypted Auth0 BFF sessions so web instances stay interchangeable. |
| Database connectivity | Private path from Cloud Run to Cloud SQL, such as private IP or the Cloud SQL connector. This is reachability, not pooling. |
| Database pooling | Prisma connection limits per instance, and a pooler if instance count grows. Pooling does not replace private connectivity. |
| Feed growth | Cursor pagination in NestJS. Keep swipe exclusion in the query. |
| Video delivery | Browser uploads and plays directly against Cloud Storage with signed URLs. CDN later if playback traffic grows. |
| Media CPU | Workers scale independently from the request path. |
| Deploys | GitHub Actions builds immutable images. Terraform applies environment config. |
| Cold starts | Keep minimum instances for web and API in production if login latency requires it. |

NestJS remains a modular monolith. New domains become modules inside `apps/api` until a module needs an independent deploy cycle.

### Proposed delivery architecture

```mermaid
flowchart LR
  Dev["Developer"]
  GH["GitHub"]
  Actions["GitHub Actions"]
  AR["Artifact Registry"]
  TF["Terraform"]
  Web["Cloud Run web"]
  API["Cloud Run api"]
  Worker["Cloud Run worker"]
  SQL["Cloud SQL"]

  Dev --> GH
  GH --> Actions
  Actions -->|"lint, typecheck, test, build images"| AR
  Actions --> TF
  TF --> Web
  TF --> API
  TF --> Worker
  TF --> SQL
  AR --> Web
  AR --> API
  AR --> Worker
```

**Proposed CI/CD responsibilities**

- Pull requests: install, lint, typecheck, test, Prisma validate.
- Main or release tags: build and push images, run migrations, deploy Cloud Run revisions.
- Terraform plans on pull request and applies on the protected environment workflow.

---

## Current versus proposed

| Topic | Current | Proposed |
| --- | --- | --- |
| Monorepo | `apps/web`, `apps/api`, `packages/shared` | Same monorepo, plus `apps/worker`, `infra/terraform`, GitHub Actions |
| Frontend | Vite React SPA | Next.js BFF and UI |
| Backend | Express | NestJS modular monolith |
| Auth host | Express owns Auth0 and session | Next.js owns Auth0 and encrypted session |
| Session store | In-memory Express session | Encrypted BFF session cookie |
| Identity on API | `req.recruiter` from session `auth0Id` | NestJS maps verified Auth0 subject to Recruiter |
| Data access | Prisma in Express handlers | Prisma in NestJS modules |
| Contracts | `@careermatch/shared` | Same package, used by web, API, and worker |
| Database | Local PostgreSQL 16, direct Prisma connection | Cloud SQL with private connectivity and separate pooling |
| Videos | Local `public/videos` and `videoUrl` strings | Cloud Storage objects; browser transfers media directly with signed URLs |
| Auth layers | Express session identifies the recruiter | Service authentication for callers, user authentication for the acting person |
| Hiring teams | One recruiter, personal swipes | Future organizations and memberships owned by NestJS |
| Background work | None | Asynchronous workers |
| Deploy | Local `npm run dev` | Separate Cloud Run services |
| Infra as code | Docker Compose only | Terraform |
| CI | None in repo | GitHub Actions |

---

## Unresolved decisions

These items are intentionally open. The proposed architecture can proceed only after each one has an owner and a choice.

1. **User identity on NestJS calls.** Service authentication and user authentication are both required. Still choose how user identity is carried: NestJS validating an Auth0 access token forwarded by the BFF, or NestJS trusting a BFF-asserted subject after Cloud Run IAM authentication. The second option requires NestJS to stay unreachable from the public internet.

2. **Encrypted session contents.** Decide whether the cookie stores only a session identifier and user subject, or also Auth0 tokens needed for NestJS calls. Cookie size and token refresh need a limit.

3. **Session revocation.** Encrypted cookies make logout and forced sign-out harder. Decide whether a denylist or short TTL is required for production.

4. **Candidate identity.** Decide whether candidates use the same Auth0 tenant and application, a second Auth0 application, or a later identity provider. Recruiter and candidate authorization must stay separate in NestJS.

5. **Worker data access.** Decide whether workers update media status only through NestJS APIs, or receive a restricted database role.

6. **Queue technology.** Choose Pub/Sub, Cloud Tasks, or another queue for transcode jobs.

7. **Video processing.** Choose the transcoder: a Cloud Run worker with ffmpeg, Transcoder API, or another managed service.

8. **Playback security.** Decide signed URL lifetime, whether recruiters can download source files, and whether a CDN sits in front of Cloud Storage. Direct browser playback remains the media path either way.

16. **Upload verification details.** NestJS must verify Cloud Storage objects after browser upload. Still decide the exact checks beyond object key, size, and content type, such as checksums or malware scanning.

17. **Organization and membership modeling.** Future hiring teams need `Organization` and `Membership` records, with roles owned by NestJS. Still decide whether swipes stay personal to a recruiter or become visible to the organization, and when that model lands relative to candidate accounts.

9. **NestJS exposure.** Decide private Cloud Run ingress versus public ingress with strict auth. Private ingress is the stronger default if only the BFF and worker call the API.

10. **Database migrations in CI.** Decide whether GitHub Actions runs `prisma migrate deploy` before Cloud Run traffic shifts, and how failed migrations roll back.

11. **Environment topology.** Decide project and environment layout: one GCP project with staging/production, or separate projects.

12. **Local development after the split.** Decide whether local Next.js calls local NestJS directly, and whether Auth0 callback stays on the Next.js port.

13. **Feed pagination contract.** Decide page size and cursor shape before the candidate catalog grows.

14. **Media schema.** Decide the first Cloud Storage fields: object key, content type, size, duration, processing status, and thumbnail key.

15. **Observability.** Choose logging, tracing, and alert sinks for Cloud Run, Cloud SQL, and workers.

---

## Migration notes

This document does not authorize implementation. When migration starts, keep the current recruiter loop working and move one boundary at a time:

1. Preserve swipe uniqueness, feed exclusion, and server-side recruiter identity.
2. Move videos to Cloud Storage.
3. Introduce NestJS with the same product rules.
4. Introduce Next.js against that API.
5. Move Auth0 and the encrypted session to the Next.js BFF.
6. Add workers, Terraform, and GitHub Actions around the stable service split.

Until those steps land, the current system remains Vite, Express, Auth0 session cookies, Prisma, local PostgreSQL, and local video files.
