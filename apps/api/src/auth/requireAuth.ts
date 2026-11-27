import type { RequestHandler } from "express";

/**
 * Guards routes that require a logged-in recruiter.
 *
 * 1. express-session restores the HttpOnly careermatch.sid cookie
 * 2. The Auth0 callback upserts Recruiter by auth0Id and stores that id on the session
 * 3. loadRecruiter sets req.recruiter before this middleware runs
 */
export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.recruiter) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  next();
};
