import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";

export const oauthProviders = [
  process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET ? { id: "github", name: "GitHub" } : null,
  process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? { id: "google", name: "Google" } : null,
].filter(Boolean);

/**
 * Passwordless demo sign-in. Only enabled when no OAuth provider is configured
 * (or explicitly via ENABLE_DEMO_LOGIN=true) so a fresh checkout is usable.
 * Never leave this on in a real deployment: anyone can claim any e-mail.
 */
export const demoEnabled =
  process.env.ENABLE_DEMO_LOGIN === "true" ||
  (process.env.ENABLE_DEMO_LOGIN !== "false" && oauthProviders.length === 0);

const demoSchema = z.object({
  name: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().email().max(200),
});

const providers = [];
if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) providers.push(GitHub);
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) providers.push(Google);
if (demoEnabled) {
  providers.push(
    Credentials({
      id: "demo",
      name: "Demo",
      credentials: { name: {}, email: {} },
      async authorize(raw) {
        const parsed = demoSchema.safeParse(raw);
        if (!parsed.success) return null;
        return { id: parsed.data.email, name: parsed.data.name, email: parsed.data.email };
      },
    }),
  );
}

/** One person = one row, keyed by e-mail, whichever provider they used. */
async function upsertUser({ email, name, image }) {
  const [row] = await db
    .insert(users)
    .values({ email, name: name || email.split("@")[0], image: image ?? null })
    .onConflictDoUpdate({
      target: users.email,
      set: { name: name || email.split("@")[0], ...(image ? { image } : {}) },
    })
    .returning({ id: users.id });
  return row.id;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  // Without AUTH_SECRET we fall back to a per-process secret (sessions reset on restart).
  secret: process.env.AUTH_SECRET || randomBytes(32).toString("base64"),
  trustHost: true,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/signin", error: "/signin" },
  callbacks: {
    async jwt({ token, user, account }) {
      if (user) {
        const email = (user.email || `${account?.providerAccountId ?? user.id}@${account?.provider ?? "user"}.noemail`)
          .toLowerCase();
        token.uid = await upsertUser({ email, name: user.name, image: user.image });
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.uid) session.user.id = token.uid;
      return session;
    },
  },
});
