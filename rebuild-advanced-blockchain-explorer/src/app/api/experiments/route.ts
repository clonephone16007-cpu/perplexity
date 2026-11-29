import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, count } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import { experiments } from "@/db/schema";
import { validSnapshot } from "@/lib/lab";

export const dynamic = "force-dynamic";
const COOKIE = "tokenlab_notebook";
const uuid = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
const columns = {
  id: experiments.id,
  name: experiments.name,
  snapshot: experiments.snapshot,
  createdAt: experiments.createdAt,
};
function owner(req: NextRequest) {
  const value = req.cookies.get(COOKIE)?.value;
  return value && uuid.test(value) ? value : null;
}
function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  return (
    !origin ||
    req.headers.get("sec-fetch-site") === "same-origin" ||
    origin === req.nextUrl.origin
  );
}
export async function GET(req: NextRequest) {
  const key = owner(req),
    id = req.nextUrl.searchParams.get("id");
  if (id && !uuid.test(id))
    return json({ error: "Invalid experiment identifier." }, 400);
  if (!key)
    return id
      ? json({ error: "This experiment is not in your library." }, 404)
      : json([]);
  try {
    const db = getDb();
    const result = await db
      .select(columns)
      .from(experiments)
      .where(
        id
          ? and(eq(experiments.owner, key), eq(experiments.id, id))
          : eq(experiments.owner, key),
      )
      .orderBy(desc(experiments.createdAt))
      .limit(id ? 1 : 100);
    return id
      ? result[0]
        ? json(result[0])
        : json({ error: "This experiment is not in your library." }, 404)
      : json(result);
  } catch {
    return json(
      { error: "Your library is temporarily unavailable. Please retry." },
      503,
    );
  }
}
export async function POST(req: NextRequest) {
  if (!sameOrigin(req))
    return json({ error: "Use the save control in your workspace." }, 403);
  try {
    const raw = await req.text();
    if (raw.length > 24000)
      return json({ error: "This experiment is too large." }, 413);
    const data = JSON.parse(raw);
    if (
      !data ||
      typeof data !== "object" ||
      typeof data.name !== "string" ||
      !data.name.trim() ||
      data.name.trim().length > 100 ||
      !validSnapshot(data.snapshot)
    )
      return json({ error: "Provide a name and a valid experiment." }, 400);
    const key = owner(req) || randomUUID();
    const db = getDb();
    const [total] = await db
      .select({ n: count() })
      .from(experiments)
      .where(eq(experiments.owner, key));
    if (total.n >= 100)
      return json(
        {
          error:
            "Your library holds 100 experiments. Delete one before saving another.",
        },
        409,
      );
    const [saved] = await db
      .insert(experiments)
      .values({ owner: key, name: data.name.trim(), snapshot: data.snapshot })
      .returning(columns);
    const response = json(saved, 201);
    response.cookies.set(COOKIE, key, {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
    return response;
  } catch (err) {
    return json(
      {
        error:
          err instanceof SyntaxError
            ? "Invalid request body."
            : "Could not save this experiment. Please retry.",
      },
      err instanceof SyntaxError ? 400 : 503,
    );
  }
}
export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req))
    return json({ error: "Use the delete control in your library." }, 403);
  const key = owner(req),
    id = req.nextUrl.searchParams.get("id");
  if (!key || !id || !uuid.test(id))
    return json({ error: "Experiment not found." }, 404);
  try {
    const db = getDb();
    const rows = await db
      .delete(experiments)
      .where(and(eq(experiments.owner, key), eq(experiments.id, id)))
      .returning({ id: experiments.id });
    return rows.length
      ? json({ deleted: true })
      : json({ error: "Experiment not found." }, 404);
  } catch {
    return json(
      { error: "Could not delete this experiment. Please retry." },
      503,
    );
  }
}
