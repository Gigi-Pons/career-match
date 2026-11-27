import type { RequestHandler } from "express";
import { prisma } from "../db.js";

/**
 * Restores req.recruiter from the session created by the Auth0 callback.
 * The callback upserts the Recruiter row; this only attaches it.
 */
export const loadRecruiter: RequestHandler = async (req, _res, next) => {
  const auth0Id = req.session.auth0Id;
  if (!auth0Id) {
    next();
    return;
  }

  try {
    const recruiter = await prisma.recruiter.findUnique({
      where: { auth0Id },
    });
    if (recruiter) {
      req.recruiter = recruiter;
    }
    next();
  } catch (error) {
    next(error);
  }
};
