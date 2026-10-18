import type { Recruiter } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      /**
       * Set by session auth middleware after Auth0 login + Recruiter upsert.
       * Absent on unauthenticated requests.
       */
      recruiter?: Recruiter;
    }
  }
}

export {};
