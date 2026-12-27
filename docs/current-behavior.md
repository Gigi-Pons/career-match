# CareerMatch current behavior

Migration reference for the implemented Vite, Express, Auth0 session, and Prisma application. This document records current behavior only.

Locally the browser talks to `http://localhost:5173`. Vite proxies `/auth`, `/candidate-profiles`, `/liked-candidates`, `/passed-candidates`, and `/swipes` to the API on port `3001`. Auth0 callback currently returns to the API host, then the API redirects to `WEB_ORIGIN`.

## Authentication

- Auth0 Regular Web Application, authorization code + PKCE, scopes `openid profile email`.
- Express owns `/auth/login`, `/auth/callback`, and `/auth/logout`.
- Session cookie: `careermatch.sid`, HttpOnly, `SameSite=Lax`, path `/`, 7-day `maxAge`. `Secure` only when `NODE_ENV=production`.
- Session store is in-memory. Restarting the API logs everyone out.
- Login stores `state`, PKCE verifier, and nonce on the session, then redirects to Auth0.
- Callback requires that OIDC session data. It exchanges the code, reads `sub` as `auth0Id`, upserts `Recruiter`, regenerates the session, stores `auth0Id`, and redirects to `WEB_ORIGIN`.
- Failed login redirects to `WEB_ORIGIN/?login=failed`.
- Logout destroys the session, clears the cookie, and redirects to Auth0 `/v2/logout`.
- Every request runs `loadRecruiter`: if the session has `auth0Id`, load that `Recruiter` onto `req.recruiter`.
- Protected routes use `requireAuth`. Missing `req.recruiter` returns `401 { "message": "Unauthorized" }`.
- Handlers identify the recruiter from `req.recruiter.id`. The frontend never sends a recruiter ID.
- The browser sends cookies with `credentials: "include"`. It does not store Auth0 tokens.

## API contracts

Shared Zod schemas live in `packages/shared`.

`CandidateProfile` response:

```json
{
  "id": "string",
  "firstName": "string",
  "lastName": "string",
  "title": "string",
  "location": "string",
  "skills": ["string"],
  "bio": "string",
  "videoUrl": "string"
}
```

| Method | Path | Auth | Request | Success | Failure |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/` | Public | none | `200 { "message": "CareerMatch" }` | none specific |
| `GET` | `/auth/login` | Public | none | redirect to Auth0 | `500` via error handler |
| `GET` | `/auth/callback` | Public | Auth0 query params | redirect to `WEB_ORIGIN` | redirect to `/?login=failed` |
| `GET` | `/auth/logout` | Public | session cookie | redirect to Auth0 logout | `500` via error handler |
| `GET` | `/candidate-profiles` | Recruiter | cookie | `200 CandidateProfile[]` | `401`, or `500` load failure |
| `GET` | `/liked-candidates` | Recruiter | cookie | `200 CandidateProfile[]` | `401`, or `500` load failure |
| `GET` | `/passed-candidates` | Recruiter | cookie | `200 CandidateProfile[]` | `401`, or `500` load failure |
| `POST` | `/swipes` | Recruiter | `{ candidateProfileId, action: "LIKE" \| "PASS" }` | `201` swipe row | `401`, or `400` save failure |
| `PATCH` | `/swipes` | Recruiter | `{ candidateProfileId }` | `200` updated swipe row | `401`, or `400` update failure |

Swipe success bodies are Prisma swipe records: `id`, `recruiterId`, `candidateProfileId`, `action`, `createdAt`, `updatedAt`.

`POST /swipes` always creates. A second swipe for the same recruiter and candidate hits the unique constraint and returns `400`. `PATCH /swipes` updates only an existing `PASS` for that recruiter to `LIKE`. If no matching `PASS` row exists, it returns `400`. Invalid bodies also return `400`.

List endpoints return the full matching set. There is no pagination, filter, or cursor.

## Database operations

PostgreSQL tables: `recruiters`, `candidate_profiles`, `swipes`.

| Operation | Current query behavior |
| --- | --- |
| Login callback | `recruiter.upsert` by unique `auth0Id`. Create stores `auth0Id`, optional `email` and `name`. Update writes `email` or `name` only when the claim is a non-empty string. |
| Request identity | `recruiter.findUnique` by session `auth0Id`. |
| Review feed | `candidateProfile.findMany` where the recruiter has no swipe for that candidate, ordered by `createdAt` ascending. |
| Liked list | `swipe.findMany` for `req.recruiter.id` and `LIKE`, newest `createdAt` first, return related profiles. |
| Passed list | Same as liked, with `PASS`. |
| Create swipe | `swipe.create` with session recruiter ID, body candidate ID, and `LIKE` or `PASS`. |
| Pass to like | `swipe.updateMany` where recruiter, candidate, and `action = PASS`, set `LIKE`. Then `findUnique` on `(recruiterId, candidateProfileId)` and return that row. |

Constraints and rules:

- One swipe per recruiter and candidate: unique `(recruiterId, candidateProfileId)`.
- Swipes cascade-delete with recruiter or candidate.
- Review feed excludes both liked and passed candidates.
- Changing `PASS` to `LIKE` updates the existing row. It does not insert a second swipe.
- Candidate rows have no owner, publish state, or media processing status. `videoUrl` is a string, often a local `/videos/...` path.

## Frontend user flows

The SPA is one `App.tsx` with in-memory views: `review`, `liked`, `passed`. There is no client router.

1. **Boot.** The app immediately `GET /candidate-profiles`. `401` sets `needsLogin`. Other failures show `Could not reach API`. `?login=failed` shows `Login failed. Try again.`
2. **Landing.** If login is required, the only action is **Log in** to `/auth/login`. Otherwise **Start Reviewing** is enabled after the feed loads.
3. **Review.** Shows one candidate at a time: video, name, title, location, skills, bio. **Pass** or **Like** `POST /swipes`, then advances the local index. The feed is not refetched after a swipe. When the local list is exhausted: `No more candidates to review.`
4. **Menu.** Hamburger opens Review Candidates, Liked Candidates, Passed Candidates. Escape or backdrop closes it. **Log out** goes to `/auth/logout`.
5. **Liked.** Opening the view `GET /liked-candidates`. Empty state: `You have not liked any candidates yet.` Cards show video and profile fields. No Pass/Like actions.
6. **Passed.** Opening the view `GET /passed-candidates`. Empty state: `You have not passed any candidates yet.` Each card has **Like**, which `PATCH /swipes` and removes that candidate from the local passed list. Liked Candidates picks the person up on the next liked-list load.
7. **Session loss.** `401` on liked, passed, or swipe returns the user to landing with login required. Review-feed `401` on first load shows **Log in**.
8. **Media.** `<video src={profile.videoUrl}>`. Review autoplays muted. Liked and passed videos use controls without autoplay.

Migration must preserve: server-side recruiter identity, feed exclusion of any existing swipe, unique swipe per recruiter and candidate, PASS-to-LIKE as an update, and the review / liked / passed flows above.
