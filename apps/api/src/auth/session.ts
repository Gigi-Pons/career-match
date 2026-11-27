import session from "express-session";
import type { AuthEnv } from "./env.js";

export const SESSION_COOKIE_NAME = "careermatch.sid";

/**
 * Server session for the Auth0 Regular Web App flow.
 * The default MemoryStore is enough for one local API process.
 * A shared store (for example Redis) is still required before running more than one API process.
 */
export function sessionCookieOptions(
  env: AuthEnv,
): session.CookieOptions {
  return {
    httpOnly: true,
    secure: env.secureCookie,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function sessionMiddleware(env: AuthEnv) {
  return session({
    name: SESSION_COOKIE_NAME,
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: sessionCookieOptions(env),
  });
}
