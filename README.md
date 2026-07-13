# CareerMatch

CareerMatch is a video-first hiring platform that helps recruiters discover candidates by watching short introduction videos instead of reading traditional resumes.

The goal is to make hiring more personal, faster, and more engaging by allowing recruiters to quickly understand a candidate's communication style, personality, experience, and career goals before deciding whether to continue the hiring process.


CareerMatch focuses on people.

Instead of reading dozens of resumes, recruiters can browse short candidate introductions in a swipe-based interface similar to modern social and dating applications.

Candidates have the opportunity to introduce themselves in their own words, explain what they have built, what they enjoy working on, and what they are looking for in their next role.

## Goals

* Build a modern, video-first hiring experience.
* Allow recruiters to quickly browse candidate profiles.
* Make candidate discovery more personal than traditional resumes.
* Learn modern full-stack software engineering by building a real product from the ground up.

### Recruiter Experience

* View candidate profiles.
* Watch a short introduction video.
* See candidate information such as:

  * Name
  * Title
  * Location
  * Skills
* Like or pass on candidates.
* Browse to the next candidate.

### Candidate Experience (Future)

* Create a profile.
* Upload an introduction video.
* Add skills and experience.
* Edit profile information.

## Planned Technology Stack

### Frontend

* React
* TypeScript
* Vite
* TanStack Query (React Query)

### Backend

* Node.js
* Express (with the possibility of migrating to NestJS later)
* TypeScript

### Database

* PostgreSQL
* Prisma ORM

### Shared Package

* Shared TypeScript types
* Zod schemas shared between frontend and backend

### Future Technologies

* Auth0 for authentication
* Cloud Storage (Google Cloud Storage or Amazon S3) for video uploads
* OpenAI for transcript generation and AI-powered profile summaries

## Project Architecture

```text
Browser (React)
        │
        ▼
Frontend (React + Vite)
        │
HTTP API
        │
        ▼
Backend (Express)
        │
        ▼
PostgreSQL

Future architecture:

React
   │
   ▼
Express API
   │
   ├── PostgreSQL
   ├── Cloud Storage
   └── AI Services

```