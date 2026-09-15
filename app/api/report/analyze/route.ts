import { NextRequest, NextResponse } from "next/server";
import { aiErrorResponse } from "@/lib/api-error";
import { analyzeReportWithOpenRouter } from "@/lib/report-analysis";
import { reportAnalysisPrompt } from "@/lib/prompts/report";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function parseAnalysis(text: string): unknown {
  const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
  return JSON.parse(cleaned);
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please upload a PDF research report." }, { status: 400 });
    }

    if (file.type !== "application/pdf" || !file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json({ error: "Only PDF files are supported." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "PDF must be between 1 byte and 10 MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const analysisText = await analyzeReportWithOpenRouter(
      bytes.toString("base64"),
      file.name,
      reportAnalysisPrompt
    );

    try {
      return NextResponse.json({ analysis: parseAnalysis(analysisText), fileName: file.name });
    } catch {
      return NextResponse.json(
        { error: "The AI returned an invalid report analysis. Please try again." },
        { status: 502 }
      );
    }
  } catch (error) {
    return aiErrorResponse(error);
  }
}
