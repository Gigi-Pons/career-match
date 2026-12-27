# CareerMatch authentication

## Current

The Vite app sends recruiters through Express Auth0 login, which stores an HttpOnly `careermatch.sid` session in process memory and identifies the recruiter from `req.recruiter` on later API calls.

```mermaid
sequenceDiagram
  participant Browser
  participant Vite as Vite
  participant API as Express
  participant Auth0
  participant DB as PostgreSQL

  Browser->>Vite: GET /auth/login
  Vite->>API: proxy login
  API-->>Browser: redirect to Auth0
  Browser->>Auth0: authenticate
  Auth0-->>API: GET /auth/callback
  API->>DB: upsert Recruiter by auth0Id
  API-->>Browser: set careermatch.sid, redirect to web origin
  Browser->>Vite: API request with session cookie
  Vite->>API: proxy cookie
  API->>API: loadRecruiter and requireAuth
  API->>DB: recruiter-scoped query
```

## Target

Next.js owns Auth0 login and encrypted cookies with 7-day inactivity and 30-day absolute lifetime, then calls internally ingested NestJS over the VPC with Auth0 M2M credentials plus a required 60-second ES256 user-context JWT signed by GSM keys rotated through `kid`/JWKS, after which NestJS checks PostgreSQL account status and authorizes the request, using the same pattern in every environment.

```mermaid
sequenceDiagram
  participant Browser
  participant Web as Next.js BFF
  participant Auth0
  participant GSM as Secret Manager
  participant API as NestJS
  participant DB as PostgreSQL

  Browser->>Web: login
  Web->>Auth0: Auth0 login
  Auth0-->>Web: callback
  Web-->>Browser: encrypted session cookie
  Browser->>Web: app request with cookie
  Web->>Auth0: M2M token
  Web->>GSM: read ES256 signing key
  Web->>API: VPC call with M2M token and 60s ES256 user JWT
  API->>GSM: JWKS by kid
  API->>API: verify M2M and user JWT
  API->>DB: account-status check
  API->>API: authorize recruiter or candidate action
  API-->>Web: authorized response
```
