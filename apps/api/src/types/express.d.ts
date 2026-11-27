import type { Recruiter } from "@prisma/client";

declare global {
  namespace Express {
    interface Request {
      /**
       * Set by loadRecruiter after Auth0 login has upserted the Recruiter.
       * Absent on unauthenticated requests.
       */
      recruiter?: Recruiter;
    }
  }
}

declare module "express-session" {
  interface SessionData {
    auth0Id?: string;
    oidc?: {
      state: string;
      codeVerifier: string;
      nonce: string;
    };
  }
}

export {};
