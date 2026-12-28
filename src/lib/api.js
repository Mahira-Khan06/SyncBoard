import { ZodError, z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { rateLimit } from "@/lib/rateLimit";

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

const uuidSchema = z.string().uuid();

/** Path params that are not UUIDs can never match a row; answer 404 instead of a Postgres error. */
export function uuid(value) {
  const r = uuidSchema.safeParse(value);
  if (!r.success) throw new HttpError(404, "Not found");
  return r.data;
}

/** Identity comes from the signed JWT session (auth()), never from the client. */
export async function requireUser() {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) throw new HttpError(401, "Not signed in");
  const [row] = await db
    .select({ id: users.id, name: users.name, image: users.image })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!row) throw new HttpError(401, "Account no longer exists");
  return row;
}

export async function parseBody(req, schema) {
  let json;
  try {
    json = await req.json();
  } catch {
    throw new HttpError(400, "Body must be valid JSON");
  }
  return schema.parse(json);
}

function sameOrigin(req) {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients; cookies are SameSite=Lax anyway
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function errorResponse(e) {
  if (e instanceof HttpError) {
    return Response.json({ error: e.message, ...e.extra }, { status: e.status });
  }
  if (e instanceof ZodError) {
    const msg = e.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
    return Response.json({ error: msg }, { status: 400 });
  }
  console.error("[api]", e);
  return Response.json({ error: "Internal server error" }, { status: 500 });
}

/**
 * Wraps a route handler: auth, same-origin check for writes, rate limiting,
 * uniform error mapping. `fn({ req, params, user })` returns data or a Response.
 */
export function route(fn, { max = 240, rateKey = "api" } = {}) {
  return async (req, ctx) => {
    try {
      if (req.method !== "GET" && req.method !== "HEAD" && !sameOrigin(req)) {
        throw new HttpError(403, "Cross-origin request blocked");
      }
      const user = await requireUser();
      const rl = rateLimit(`${rateKey}:${user.id}`, max);
      if (!rl.ok) {
        throw new HttpError(429, "Too many requests, slow down", { retryAfter: rl.retryAfter });
      }
      const params = ctx?.params ? await ctx.params : {};
      const out = await fn({ req, params, user });
      if (out instanceof Response) return out;
      return Response.json(out ?? { ok: true });
    } catch (e) {
      return errorResponse(e);
    }
  };
}
