/**
 * Session configuration placeholder for server-side Auth0 (Regular Web App).
 *
 * Planned approach:
 * - express-session with an HttpOnly, Secure (prod), SameSite cookie
 * - Local development: MemoryStore is acceptable for a single-process API
 * - Production: connect-redis (or similar) so sessions survive restarts and scale out
 * - Vite dev proxy forwards /api (and auth routes) to Express so the browser
 *   talks to one origin and cookies stay first-party
 *
 * Auth0 login/callback routes and passport-auth0 (or openid-client) will own
 * creating the session and linking it to a Recruiter row. That wiring is
 * intentionally deferred.
 */

export const SESSION_COOKIE_NAME = "careermatch.sid";
