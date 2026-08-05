import { NextRequest, NextResponse } from "next/server";
import { openrouter } from "@/lib/openrouter";
import { graphPrompt } from "@/lib/prompts/graph";

export async function POST(req: NextRequest) {
  try {
    const { company } = await req.json();

    const completion = await openrouter.chat.completions.create({
      model: "qwen/qwen3-32b",
      messages: [
        {
          role: "user",
          content: graphPrompt(company),
        },
      ],
    });

    const content = completion.choices[0].message.content;

    if (!content) {
      throw new Error("No response from model.");
    }

    // Remove markdown fences if the model adds them
    const cleaned = content
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    const graph = JSON.parse(cleaned);

    return NextResponse.json(graph);

  } catch (error) {
    console.error("Graph generation failed:", error);

    return NextResponse.json(
      {
        error: "Failed to generate graph.",
      },
      {
        status: 500,
      }
    );
  }
}
