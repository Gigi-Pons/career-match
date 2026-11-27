export type AuthEnv = {
  sessionSecret: string;
  webOrigin: string;
  auth0Domain: string;
  auth0ClientId: string;
  auth0ClientSecret: string;
  auth0CallbackUrl: string;
  auth0LogoutUrl: string;
  secureCookie: boolean;
  issuer: URL;
};

const REQUIRED_ENV = [
  "SESSION_SECRET",
  "WEB_ORIGIN",
  "AUTH0_DOMAIN",
  "AUTH0_CLIENT_ID",
  "AUTH0_CLIENT_SECRET",
  "AUTH0_CALLBACK_URL",
  "AUTH0_LOGOUT_URL",
] as const;

export function readAuthEnv(): AuthEnv {
  const missing = REQUIRED_ENV.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}.\n` +
        "Copy apps/api/.env.example to apps/api/.env and set the Auth0 Regular Web Application values.",
    );
  }

  const domain = process.env.AUTH0_DOMAIN!.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
  const webOrigin = originOnly("WEB_ORIGIN", process.env.WEB_ORIGIN!.trim());
  const callbackUrl = absoluteUrl(
    "AUTH0_CALLBACK_URL",
    process.env.AUTH0_CALLBACK_URL!.trim(),
  );
  if (callbackUrl.pathname !== "/auth/callback") {
    throw new Error(
      "AUTH0_CALLBACK_URL must use the path /auth/callback, for example http://localhost:3001/auth/callback.",
    );
  }

  absoluteUrl("AUTH0_LOGOUT_URL", process.env.AUTH0_LOGOUT_URL!.trim());

  return {
    sessionSecret: process.env.SESSION_SECRET!.trim(),
    webOrigin,
    auth0Domain: domain,
    auth0ClientId: process.env.AUTH0_CLIENT_ID!.trim(),
    auth0ClientSecret: process.env.AUTH0_CLIENT_SECRET!.trim(),
    auth0CallbackUrl: callbackUrl.href,
    auth0LogoutUrl: process.env.AUTH0_LOGOUT_URL!.trim(),
    secureCookie: process.env.NODE_ENV === "production",
    issuer: new URL(`https://${domain}/`),
  };
}

function absoluteUrl(name: string, value: string): URL {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("unsupported protocol");
    }
    return url;
  } catch {
    throw new Error(
      `${name} must be an absolute http(s) URL. Received: ${value}`,
    );
  }
}

function originOnly(name: string, value: string): string {
  const url = absoluteUrl(name, value);
  if (url.pathname !== "/" || url.search || url.hash) {
    throw new Error(
      `${name} must be an origin without a path, for example http://localhost:5173.`,
    );
  }
  return url.origin;
}
