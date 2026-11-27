import { Router } from "express";
import * as client from "openid-client";
import { prisma } from "../db.js";
import type { AuthEnv } from "./env.js";
import { SESSION_COOKIE_NAME } from "./session.js";

export function discoverAuth0(env: AuthEnv) {
  return client.discovery(
    env.issuer,
    env.auth0ClientId,
    env.auth0ClientSecret,
  );
}

export function createAuthRouter(
  config: client.Configuration,
  env: AuthEnv,
): Router {
  const router = Router();

  router.get("/auth/login", async (req, res, next) => {
    try {
      const codeVerifier = client.randomPKCECodeVerifier();
      const codeChallenge = await client.calculatePKCECodeChallenge(codeVerifier);
      const state = client.randomState();
      const nonce = client.randomNonce();

      const redirectTo = client.buildAuthorizationUrl(config, {
        redirect_uri: env.auth0CallbackUrl,
        scope: "openid profile email",
        code_challenge: codeChallenge,
        code_challenge_method: "S256",
        state,
        nonce,
      });

      req.session.oidc = { state, codeVerifier, nonce };
      req.session.save((error) => {
        if (error) {
          next(error);
          return;
        }
        res.redirect(redirectTo.href);
      });
    } catch (error) {
      next(error);
    }
  });

  router.get("/auth/callback", async (req, res, next) => {
    const oidc = req.session.oidc;
    if (!oidc) {
      res.redirect(loginFailedUrl(env));
      return;
    }

    try {
      const currentUrl = new URL(req.originalUrl, env.auth0CallbackUrl);
      const tokens = await client.authorizationCodeGrant(config, currentUrl, {
        pkceCodeVerifier: oidc.codeVerifier,
        expectedState: oidc.state,
        expectedNonce: oidc.nonce,
      });

      const claims = tokens.claims();
      if (!claims?.sub) {
        res.redirect(loginFailedUrl(env));
        return;
      }

      const auth0Id = claims.sub;
      const email = optionalStringClaim(claims, "email");
      const name = optionalStringClaim(claims, "name");

      await prisma.recruiter.upsert({
        where: { auth0Id },
        create: { auth0Id, email, name },
        update: {
          ...(email ? { email } : {}),
          ...(name ? { name } : {}),
        },
      });

      req.session.regenerate((error) => {
        if (error) {
          next(error);
          return;
        }

        req.session.auth0Id = auth0Id;
        req.session.save((saveError) => {
          if (saveError) {
            next(saveError);
            return;
          }
          res.redirect(env.webOrigin);
        });
      });
    } catch (error) {
      console.error(error);
      res.redirect(loginFailedUrl(env));
    }
  });

  router.get("/auth/logout", (req, res, next) => {
    req.session.destroy((error) => {
      if (error) {
        next(error);
        return;
      }

      res.clearCookie(SESSION_COOKIE_NAME, {
        path: "/",
        httpOnly: true,
        secure: env.secureCookie,
        sameSite: "lax",
      });
      res.redirect(auth0LogoutUrl(env).href);
    });
  });

  return router;
}

function loginFailedUrl(env: AuthEnv): string {
  return `${env.webOrigin}/?login=failed`;
}

function auth0LogoutUrl(env: AuthEnv): URL {
  const url = new URL(`https://${env.auth0Domain}/v2/logout`);
  url.searchParams.set("client_id", env.auth0ClientId);
  url.searchParams.set("returnTo", env.auth0LogoutUrl);
  return url;
}

function optionalStringClaim(
  claims: { sub: string },
  name: string,
): string | null {
  const value = (claims as Record<string, unknown>)[name];
  return typeof value === "string" && value.length > 0 ? value : null;
}
