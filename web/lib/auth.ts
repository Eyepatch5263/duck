import { DatabaseSync } from "node:sqlite";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getMigrations } from "better-auth/db/migration";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./auth-schema";
import { githubOAuthEnabled } from "./auth-config";
import { demo } from "./db";

import { drizzle as remoteSqlite } from "drizzle-orm/sqlite-proxy";
import * as d1Schema from "./auth-schema-d1";
import { d1Query, useD1 } from "./d1";

const usePg = !useD1 && !demo && Boolean(process.env.DATABASE_URL);
const pgClient = usePg
  ? postgres(process.env.DATABASE_URL!, { max: 4, prepare: false })
  : null;

function authDatabase() {
  if (useD1) {
    const db = remoteSqlite(
      async (sql, params, method) => {
        const { rows, changes } = await d1Query(sql, params);
        return { rows: method === "get" ? rows[0] : rows, changes };
      },
      { schema: d1Schema },
    );
    return drizzleAdapter(db, { provider: "sqlite", schema: d1Schema });
  }
  return usePg
    ? drizzleAdapter(drizzle(pgClient!, { schema }), {
        provider: "pg",
        schema,
      })
    : new DatabaseSync("buildround-demo.sqlite");
}

function createAuth() {
  return betterAuth({
    database: authDatabase(),
    secret:
      process.env.BETTER_AUTH_SECRET ||
      "buildround-demo-only-placeholder-secret",
    baseURL:
      process.env.BETTER_AUTH_URL ||
      process.env.APP_ORIGIN ||
      "http://localhost:3000",
    trustedOrigins: [
      "http://localhost:3000",
      "https://*.ngrok-free.app",
      ...(process.env.APP_ORIGIN ? [process.env.APP_ORIGIN] : []),
      ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
    ],
    emailAndPassword: {
      enabled: false,
    },
    ...(githubOAuthEnabled
      ? {
          socialProviders: {
            github: {
              clientId: process.env.GITHUB_CLIENT_ID!,
              clientSecret: process.env.GITHUB_CLIENT_SECRET!,
              scope: ["read:user", "user:email"],
              mapProfileToUser: (profile) => ({
                email:
                  profile.email ||
                  `${profile.id}+${profile.login}@users.noreply.github.com`,
                githubLogin: profile.login,
              }),
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        githubLogin: {
          type: "string",
          required: false,
          input: false,
        },
      },
    },
    account: {
      accountLinking: {
        enabled: true,
      },
    },
    databaseHooks: {
      account: {
        create: {
          after: async (acc) => {
            if (acc.providerId !== "github" || !acc.accessToken) return;
            try {
              const res = await fetch("https://api.github.com/user", {
                headers: {
                  Authorization: `Bearer ${acc.accessToken}`,
                  Accept: "application/vnd.github+json",
                },
                signal: AbortSignal.timeout(5000),
              });
              if (!res.ok) return;
              const profile = (await res.json()) as { login?: string };
              if (!profile.login) return;
              const ctx = await auth.$context;
              await ctx.internalAdapter.updateUser(acc.userId, {
                githubLogin: profile.login,
              });
            } catch {
              // Fallback lookup happens in session identity() if needed.
            }
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as unknown as {
  __buildroundAuth?: AuthInstance;
  __buildroundAuthReady?: Promise<void>;
};

export const auth = (globalForAuth.__buildroundAuth ??= createAuth());

async function initAuthTables() {
  if (useD1) {
    await d1Query(`CREATE TABLE IF NOT EXISTS "user" (
      "id" text PRIMARY KEY,
      "name" text NOT NULL,
      "email" text NOT NULL UNIQUE,
      "emailVerified" integer NOT NULL,
      "image" text,
      "githubLogin" text,
      "createdAt" integer NOT NULL,
      "updatedAt" integer NOT NULL
    )`);
    await d1Query(`CREATE TABLE IF NOT EXISTS "session" (
      "id" text PRIMARY KEY,
      "expiresAt" integer NOT NULL,
      "token" text NOT NULL UNIQUE,
      "createdAt" integer NOT NULL,
      "updatedAt" integer NOT NULL,
      "ipAddress" text,
      "userAgent" text,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
    )`);
    await d1Query(`CREATE TABLE IF NOT EXISTS "account" (
      "id" text PRIMARY KEY,
      "accountId" text NOT NULL,
      "providerId" text NOT NULL,
      "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
      "accessToken" text,
      "refreshToken" text,
      "idToken" text,
      "accessTokenExpiresAt" integer,
      "refreshTokenExpiresAt" integer,
      "scope" text,
      "password" text,
      "createdAt" integer NOT NULL,
      "updatedAt" integer NOT NULL
    )`);
    await d1Query(`CREATE TABLE IF NOT EXISTS "verification" (
      "id" text PRIMARY KEY,
      "identifier" text NOT NULL,
      "value" text NOT NULL,
      "expiresAt" integer NOT NULL,
      "createdAt" integer,
      "updatedAt" integer
    )`);
    return;
  }
  if (usePg && pgClient) {
    await pgClient.unsafe(`
      CREATE TABLE IF NOT EXISTS "user" (
        "id" text PRIMARY KEY,
        "name" text NOT NULL,
        "email" text NOT NULL UNIQUE,
        "emailVerified" boolean NOT NULL,
        "image" text,
        "githubLogin" text,
        "createdAt" timestamp NOT NULL,
        "updatedAt" timestamp NOT NULL
      );
      CREATE TABLE IF NOT EXISTS "session" (
        "id" text PRIMARY KEY,
        "expiresAt" timestamp NOT NULL,
        "token" text NOT NULL UNIQUE,
        "createdAt" timestamp NOT NULL,
        "updatedAt" timestamp NOT NULL,
        "ipAddress" text,
        "userAgent" text,
        "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
      );
      CREATE TABLE IF NOT EXISTS "account" (
        "id" text PRIMARY KEY,
        "accountId" text NOT NULL,
        "providerId" text NOT NULL,
        "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
        "accessToken" text,
        "refreshToken" text,
        "idToken" text,
        "accessTokenExpiresAt" timestamp,
        "refreshTokenExpiresAt" timestamp,
        "scope" text,
        "password" text,
        "createdAt" timestamp NOT NULL,
        "updatedAt" timestamp NOT NULL
      );
      CREATE TABLE IF NOT EXISTS "verification" (
        "id" text PRIMARY KEY,
        "identifier" text NOT NULL,
        "value" text NOT NULL,
        "expiresAt" timestamp NOT NULL,
        "createdAt" timestamp,
        "updatedAt" timestamp
      );
    `);
    return;
  }
  const { runMigrations } = await getMigrations(auth.options);
  await runMigrations();
}

export function ensureAuthReady() {
  return (globalForAuth.__buildroundAuthReady ??= initAuthTables());
}
