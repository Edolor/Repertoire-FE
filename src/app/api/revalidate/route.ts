import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";

// The owner console calls this after it edits About, so the page (cached
// for an hour) shows the change straight away. Only /about can be
// refreshed, and only with the secret the console and Vercel share.
export const runtime = "nodejs";

const ALLOWED_PATHS = new Set(["/about"]);

// Hashing first gives both sides the same length, so timingSafeEqual never
// throws and the comparison time says nothing about the secret's length.
function sameSecret(given: string, expected: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret) {
    return Response.json({ error: "revalidation not configured" }, { status: 503 });
  }

  const given = request.headers.get("x-revalidate-secret") ?? "";
  if (!sameSecret(given, secret)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let path: unknown;
  try {
    ({ path } = await request.json());
  } catch {
    path = undefined;
  }
  if (typeof path !== "string" || !ALLOWED_PATHS.has(path)) {
    return Response.json({ error: "path not allowed" }, { status: 400 });
  }

  revalidatePath(path);
  return Response.json({ revalidated: true });
}
