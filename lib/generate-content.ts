import { ai } from "@/lib/gemini";
import type { ContentListUnion } from "@google/genai";

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3-flash-preview";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

const inflight = new Map<string, Promise<string>>();

export class GeminiQuotaError extends Error {
  retryAfterSeconds?: number;

  constructor(message: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "GeminiQuotaError";
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function parseRetryAfterSeconds(error: unknown): number | undefined {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";

  const match = message.match(/retry in ([0-9.]+)s/i);
  return match ? Math.ceil(Number(match[1])) : undefined;
}

function isQuotaError(error: unknown): boolean {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error as { status: number }).status === 429
  ) {
    return true;
  }

  const message = error instanceof Error ? error.message : String(error);
  return message.includes("429") || message.includes("RESOURCE_EXHAUSTED");
}

function isUnavailableError(error: unknown): boolean {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    (error as { status: number }).status === 503
  ) {
    return true;
  }

  const message = error instanceof Error ? error.message : String(error);
  return message.includes("503") || message.includes("UNAVAILABLE");
}

async function callGemini(prompt: string, model: string): Promise<string> {
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  return response.text;
}

async function callGeminiWithContents(
  contents: ContentListUnion,
  model: string
): Promise<string> {
  const response = await ai.models.generateContent({
    model,
    contents,
  });

  if (!response.text) {
    throw new Error("Gemini returned an empty response.");
  }

  return response.text;
}

export async function generateContent(prompt: string): Promise<string> {
  const cacheKey = `${MODEL}:${prompt}`;

  const existing = inflight.get(cacheKey);
  if (existing) {
    return existing;
  }

  const request = (async () => {
    try {
      try {
        return await callGemini(prompt, MODEL);
      } catch (error) {
        if (MODEL === FALLBACK_MODEL || !isUnavailableError(error)) {
          throw error;
        }

        return await callGemini(prompt, FALLBACK_MODEL);
      }
    } catch (error) {
      if (isQuotaError(error)) {
        throw new GeminiQuotaError(
          "Gemini API quota exceeded. Free tier limits apply per model — try again later or enable billing.",
          parseRetryAfterSeconds(error)
        );
      }

      throw error;
    } finally {
      inflight.delete(cacheKey);
    }
  })();

  inflight.set(cacheKey, request);
  return request;
}

export async function generateReportAnalysis(
  fileData: string,
  prompt: string
): Promise<string> {
  const contents: ContentListUnion = [
    {
      role: "user",
      parts: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: fileData,
          },
        },
        { text: prompt },
      ],
    },
  ];

  try {
    try {
      return await callGeminiWithContents(contents, MODEL);
    } catch (error) {
      if (MODEL === FALLBACK_MODEL || !isUnavailableError(error)) {
        throw error;
      }
      return await callGeminiWithContents(contents, FALLBACK_MODEL);
    }
  } catch (error) {
    if (isQuotaError(error)) {
      throw new GeminiQuotaError(
        "Gemini API quota exceeded. Free tier limits apply per model — try again later or enable billing.",
        parseRetryAfterSeconds(error)
      );
    }
    throw error;
  }
}
