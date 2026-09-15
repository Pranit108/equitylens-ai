import { openrouter } from "@/lib/openrouter";

const REPORT_MODEL = process.env.OPENROUTER_REPORT_MODEL ?? "google/gemini-2.5-flash";

export async function analyzeReportWithOpenRouter(
  fileData: string,
  fileName: string,
  prompt: string
): Promise<string> {
  const completion = await openrouter.chat.completions.create({
    model: REPORT_MODEL,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "file",
            file: {
              filename: fileName,
              file_data: `data:application/pdf;base64,${fileData}`,
            },
          },
        ],
      },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  const text = typeof content === "string" ? content.trim() : "";

  if (!text) {
    throw new Error("OpenRouter returned an empty report analysis.");
  }

  return text;
}
