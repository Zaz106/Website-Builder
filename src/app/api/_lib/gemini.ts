import { NextRequest, NextResponse } from "next/server";

const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

export const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

/**
 * Checks shared by the AI routes: same origin, a configured key, the rate limit and the body
 * size. Returns the parsed JSON body and key, or the response to send instead.
 *
 * Same-origin check: substring matching is fine for a single-domain deployment; tighten to exact
 * hostname equality before serving multiple subdomains.
 * The rate limiter is per process: it resets on restart and isn't shared across serverless
 * instances. Move it to a shared store before opening the builder to the public.
 */
export async function guardAiRequest(
  req: NextRequest,
  options: { maxBodyBytes: number; limiter: RateLimiter },
): Promise<{ body: Record<string, unknown>; apiKey: string } | { response: NextResponse }> {
  const origin = req.headers.get("origin");
  const host = req.headers.get("host");
  if (!origin || !host || !origin.includes(host.split(":")[0])) {
    return { response: NextResponse.json({ error: "Forbidden." }, { status: 403 }) };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return {
      response: NextResponse.json(
        { error: "GEMINI_API_KEY is not configured in .env.local." },
        { status: 503 },
      ),
    };
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    "local";
  if (options.limiter.isLimited(ip)) {
    return {
      response: NextResponse.json(
        { error: "Too many requests. Please wait 10 minutes and try again." },
        { status: 429, headers: { "Retry-After": String(RATE_LIMIT_WINDOW_MS / 1000) } },
      ),
    };
  }

  const raw = await req.text().catch(() => null);
  if (raw === null) {
    return {
      response: NextResponse.json({ error: "Could not read request body." }, { status: 400 }),
    };
  }
  if (raw.length > options.maxBodyBytes) {
    return { response: NextResponse.json({ error: "Request body too large." }, { status: 413 }) };
  }
  try {
    const body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
    return { body, apiKey };
  } catch {
    return { response: NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }) };
  }
}

export class RateLimiter {
  private windows = new Map<string, { count: number; resetAt: number }>();
  constructor(private max: number) {}

  isLimited(key: string): boolean {
    const now = Date.now();
    for (const [k, entry] of this.windows) if (now > entry.resetAt) this.windows.delete(k);
    const entry = this.windows.get(key);
    if (!entry) {
      this.windows.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
      return false;
    }
    if (entry.count >= this.max) return true;
    entry.count++;
    return false;
  }
}

/** Plain-text prompt in, the model's JSON text out. */
export async function callGemini(
  prompt: string,
  apiKey: string,
  temperature = 0.7,
): Promise<string> {
  const res = await fetch(`${GEMINI_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens: 8192,
        responseMimeType: "application/json",
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_MEDIUM_AND_ABOVE" },
      ],
    }),
  });
  if (!res.ok) {
    const error = new Error((await res.text().catch(() => "")).slice(0, 300)) as Error & {
      status: number;
    };
    error.status = res.status;
    throw error;
  }
  const data = await res.json();
  const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  if (!text) throw new Error("Gemini returned an empty response");
  return text;
}

export function geminiErrorResponse(route: string, err: unknown): NextResponse {
  const e = err as Error & { status?: number };
  console.error(`[${route}] Gemini error (${e.status ?? "network"}):`, e.message);
  return NextResponse.json(
    { error: "AI service unavailable. Please try again later." },
    { status: e.status === 429 ? 503 : 502 },
  );
}
