import { infer, InferenceError } from "@/lib/inference";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function POST(request: Request) {
  try {
    const raw = await request.text();
    if (raw.length > 12000)
      return Response.json({ error: "Input is too large." }, { status: 413 });
    const body = JSON.parse(raw);
    if (!body || typeof body.text !== "string")
      return Response.json(
        { error: "A text field is required." },
        { status: 400 },
      );
    const result = await infer(body.text);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof InferenceError)
      return Response.json({ error: e.message }, { status: e.status });
    if (e instanceof SyntaxError)
      return Response.json({ error: "Invalid request body." }, { status: 400 });
    console.error(
      "TokenLab inference unavailable:",
      e instanceof Error ? e.message : "Unknown runtime error",
    );
    return Response.json(
      {
        error:
          "The inference engine is temporarily unavailable. Please retry. No approximate score was substituted.",
      },
      { status: 503 },
    );
  }
}
