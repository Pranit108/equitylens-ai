import { NextRequest, NextResponse } from "next/server";
import { openrouter } from "@/lib/openrouter";
import {
  getInvestorPhilosophy,
  investorPhilosophyPrompt,
} from "@/lib/prompts/philosophy";

const MODEL = process.env.OPENROUTER_PHILOSOPHY_MODEL ?? "qwen/qwen3-32b";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { company?: string; philosophyId?: string };
    const company = body.company?.trim();
    const philosophy = body.philosophyId
      ? getInvestorPhilosophy(body.philosophyId)
      : undefined;

    if (!company || company.length > 120) {
      return NextResponse.json(
        { error: "Enter a company name or ticker up to 120 characters." },
        { status: 400 }
      );
    }

    if (!philosophy) {
      return NextResponse.json({ error: "Choose a supported investor philosophy." }, { status: 400 });
    }

    const completion = await openrouter.chat.completions.create({
      model: MODEL,
      messages: [{ role: "user", content: investorPhilosophyPrompt(company, philosophy) }],
    });
    const content = completion.choices[0]?.message?.content;

    if (typeof content !== "string" || !content.trim()) {
      throw new Error("OpenRouter returned an empty philosophy analysis.");
    }

    const cleaned = content.replace(/```json/g, "").replace(/```/g, "").trim();
    return NextResponse.json({ analysis: JSON.parse(cleaned) });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: "The AI returned invalid analysis. Please try again." },
        { status: 502 }
      );
    }

    console.error("Investor philosophy analysis failed", error);
    return NextResponse.json(
      { error: "Could not generate the investor philosophy analysis." },
      { status: 500 }
    );
  }
}
