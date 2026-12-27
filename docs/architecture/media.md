# CareerMatch media

## Current

Candidate videos are `videoUrl` strings on `CandidateProfile`, and the Vite app plays local MP4 files from `apps/web/public/videos` with no upload pipeline, object storage, or processing status.

```mermaid
flowchart LR
  Browser["Browser"]
  Vite["Vite"]
  Files["apps/web/public/videos"]
  Profile["CandidateProfile.videoUrl"]

  Browser --> Vite
  Vite --> Files
  Browser -->|"video src"| Profile
  Profile --> Files
```

## Target

Browsers reach NestJS through the Next.js BFF, NestJS authorizes candidate-owned direct resumable uploads of up to 250 MB and 90 seconds of video into a private raw GCS bucket, stores `MediaAsset` metadata in PostgreSQL, and GCS object-finalization plus Transcoder completion events reach a Cloud Run orchestration worker over Pub/Sub; the worker authenticates with dedicated Auth0 M2M against restricted NestJS endpoints and no database access, validates and auto-moderates with human review only for flagged content, starts GCP Transcoder API jobs that read raw media and write adaptive HLS and thumbnails to a private approved bucket, candidates and recruiters play media through private Cloud CDN signed cookies, each candidate keeps one primary video, and originals are deleted only after idempotent retries confirm verified outputs and persisted READY status.

```mermaid
flowchart TB
  Candidate["Candidate browser"]
  Recruiter["Recruiter browser"]
  Web["Next.js BFF"]
  API["NestJS"]
  DB["PostgreSQL MediaAsset"]
  Raw["Private raw GCS bucket"]
  Approved["Private approved GCS bucket"]
  PubSub["Pub/Sub"]
  Worker["Cloud Run worker"]
  Transcoder["GCP Transcoder API"]
  CDN["Private Cloud CDN"]
  Review["Human review if flagged"]

  Candidate -->|"app requests"| Web
  Recruiter -->|"app requests"| Web
  Web --> API
  API --> DB
  Candidate -->|"direct resumable upload, max 250 MB and 90s"| Raw
  Raw -->|"object finalization"| PubSub
  Transcoder -->|"job completion"| PubSub
  PubSub --> Worker
  Worker -->|"Auth0 M2M restricted endpoints"| API
  Worker --> Raw
  Worker -->|"flagged content only"| Review
  Worker --> Transcoder
  Transcoder -->|"read raw media"| Raw
  Transcoder -->|"HLS and thumbnails"| Approved
  API -->|"READY after verified outputs"| DB
  Worker -->|"delete original after READY"| Raw
  Candidate -->|"signed cookies"| CDN
  Recruiter -->|"signed cookies"| CDN
  CDN --> Approved
```
