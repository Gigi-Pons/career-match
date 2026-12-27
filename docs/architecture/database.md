# CareerMatch database

## Current

Local PostgreSQL stores UUID `Recruiter` rows with unique `auth0Id`, CUID `CandidateProfile` rows with a `videoUrl` string, and `Swipe` rows unique on `(recruiterId, candidateProfileId)` with an index on `recruiterId`, accessed today through Prisma in the Express API.

```mermaid
erDiagram
  Recruiter ||--o{ Swipe : makes
  CandidateProfile ||--o{ Swipe : receives

  Recruiter {
    uuid id PK
    string auth0Id UK
    string email
    string name
  }

  CandidateProfile {
    string id PK
    string firstName
    string lastName
    string title
    string location
    string[] skills
    string bio
    string videoUrl
  }

  Swipe {
    string id PK
    uuid recruiterId FK
    string candidateProfileId FK
    enum action
  }
```

## Target

Cloud SQL PostgreSQL and Prisma, owned by NestJS, use UUIDs, a central `User` with unique `auth0Id` and account status, optional one-to-one `RecruiterProfile` and `CandidateProfile` per user, optional many-to-many `Organization` membership with roles, personal swipes unique on `(recruiterId, candidateProfileId)`, and `MediaAsset` rows for videos and resumes with a storage key, processing status, and at most one primary video per candidate, with foreign keys, unique constraints, indexes, cursor pagination, connection pooling, and transactions, so published candidates are discoverable by every authorized recruiter, including independent recruiters.

```mermaid
erDiagram
  User ||--o| RecruiterProfile : "optional 1:1"
  User ||--o| CandidateProfile : "optional 1:1"
  User ||--o{ Membership : "optional"
  Organization ||--o{ Membership : has
  RecruiterProfile ||--o{ Swipe : makes
  CandidateProfile ||--o{ Swipe : receives
  CandidateProfile ||--o{ MediaAsset : owns

  User {
    uuid id PK
    string auth0Id UK
    enum accountStatus
  }

  RecruiterProfile {
    uuid id PK
    uuid userId FK,UK
  }

  CandidateProfile {
    uuid id PK
    uuid userId FK,UK
    enum publishStatus
  }

  Organization {
    uuid id PK
    string name
  }

  Membership {
    uuid id PK
    uuid userId FK
    uuid organizationId FK
    enum role
  }

  Swipe {
    uuid id PK
    uuid recruiterId FK
    uuid candidateProfileId FK
    enum action
  }

  MediaAsset {
    uuid id PK
    uuid candidateProfileId FK
    enum kind
    string storageKey UK
    enum processingStatus
    boolean isPrimary
  }
```
