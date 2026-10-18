import type { RequestHandler } from "express";

/**
 * Guards routes that require a logged-in recruiter.
 *
 * Expected flow (not implemented yet):
 * 1. express-session (or equivalent) restores the server session from an HttpOnly cookie
 * 2. Auth0 callback / session loader upserts Recruiter by auth0Id and sets req.recruiter
 * 3. This middleware rejects the request if req.recruiter is missing
 *
 * Do not wire onto routes until Auth0 session middleware is in place.
 */
export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.recruiter) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  next();
};
