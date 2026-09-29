import { registry } from "@/blocks/registry";
import {
  buildEditPrompt,
  editContextSchema,
  EditResponseError,
  MAX_EDIT_PROMPT,
  parseEditResponse,
} from "@/core/ai";
import { NextRequest, NextResponse } from "next/server";
import { callGemini, geminiErrorResponse, guardAiRequest, RateLimiter } from "../_lib/gemini";

const MAX_BODY_BYTES = 96 * 1024;
const limiter = new RateLimiter(20);

function sanitiseRequest(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/[^\x20-\x7E\n\u00A0-\uFFFF]/g, "")
    .slice(0, MAX_EDIT_PROMPT)
    .trim();
}

/**
 * "Change the site" in plain words. Replies with commands the editor applies as one undo step;
 * see `src/core/ai/edit.ts` for what the model may do and how its reply is checked.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const guard = await guardAiRequest(req, { maxBodyBytes: MAX_BODY_BYTES, limiter });
  if ("response" in guard) return guard.response;
  const { body, apiKey } = guard;

  if (typeof body.hp === "string" && body.hp.length > 0) {
    return NextResponse.json({ summary: "", commands: [] });
  }

  const request = typeof body.prompt === "string" ? sanitiseRequest(body.prompt) : "";
  if (request.length < 4) {
    return NextResponse.json({ error: "Describe the change you'd like." }, { status: 400 });
  }

  const context = editContextSchema.safeParse(body.context);
  if (!context.success) {
    return NextResponse.json({ error: "Invalid page description." }, { status: 400 });
  }

  let raw: string;
  try {
    raw = await callGemini(buildEditPrompt(request, context.data, registry), apiKey, 0.4);
  } catch (err) {
    return geminiErrorResponse("ai-edit", err);
  }

  try {
    return NextResponse.json(parseEditResponse(raw, context.data, registry));
  } catch (err) {
    const message =
      err instanceof EditResponseError ? err.message : "AI returned unexpected content.";
    console.error("[ai-edit] Failed to parse response:", err, raw.slice(0, 500));
    return NextResponse.json({ error: `${message} Please try again.` }, { status: 502 });
  }
}
