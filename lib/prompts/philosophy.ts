export type InvestorPhilosophy = {
  id: string;
  name: string;
  style: string;
  principles: string[];
};

export const INVESTOR_PHILOSOPHIES: InvestorPhilosophy[] = [
  {
    id: "peter-lynch",
    name: "Peter Lynch",
    style: "GARP and common-sense stock picking",
    principles: [
      "Invest in understandable businesses",
      "Look for growth at a reasonable price",
      "Prefer strong earnings and manageable debt",
      "Study the company before relying on market narratives",
      "Classify the company as a slow grower, stalwart, fast grower, cyclical, turnaround, or asset play",
    ],
  },
  {
    id: "warren-buffett",
    name: "Warren Buffett",
    style: "Quality businesses with durable economic moats",
    principles: [
      "Invest within a circle of competence",
      "Look for durable competitive advantages",
      "Prefer predictable cash flows and high returns on capital",
      "Favor trustworthy management and sensible capital allocation",
      "Buy at a price below conservative intrinsic value",
    ],
  },
  {
    id: "benjamin-graham",
    name: "Benjamin Graham",
    style: "Value investing and margin of safety",
    principles: [
      "Focus on balance-sheet strength and financial stability",
      "Demand a margin of safety",
      "Separate price from underlying business value",
      "Avoid overpaying for optimistic forecasts",
      "Treat the market as a servant, not a guide",
    ],
  },
  {
    id: "philip-fisher",
    name: "Philip Fisher",
    style: "Scuttlebutt research and long-term growth",
    principles: [
      "Look for superior long-term growth opportunities",
      "Assess product quality, innovation, and market potential",
      "Study management depth and integrity",
      "Look for strong sales, margins, and research capabilities",
      "Hold exceptional companies for the long term",
    ],
  },
  {
    id: "charlie-munger",
    name: "Charlie Munger",
    style: "High-quality businesses and multidisciplinary thinking",
    principles: [
      "Prefer simple businesses with strong economics",
      "Look for durable competitive advantages",
      "Use incentives and human behavior to understand management",
      "Avoid obvious risks and complex situations",
      "Wait patiently for a high-quality opportunity at a fair price",
    ],
  },
];

export function getInvestorPhilosophy(id: string): InvestorPhilosophy | undefined {
  return INVESTOR_PHILOSOPHIES.find((philosophy) => philosophy.id === id);
}

export function investorPhilosophyPrompt(
  company: string,
  philosophy: InvestorPhilosophy
): string {
  return `
You are EquityLens AI. Provide educational equity research, not personal financial advice.

Analyze ${company} through ${philosophy.name}'s investing philosophy.

Philosophy style: ${philosophy.style}
Core principles:
${philosophy.principles.map((principle) => `- ${principle}`).join("\n")}

Return ONLY valid JSON in this exact shape:
{
  "company": "${company}",
  "investor": "${philosophy.name}",
  "verdict": "Potential fit|Mixed fit|Poor fit|Insufficient information",
  "oneLineView": "",
  "whyItCouldFit": [{"title": "", "detail": ""}],
  "whatWouldConcernThem": [{"title": "", "detail": ""}],
  "questionsToVerify": ["", "", ""],
  "bottomLine": "",
  "disclaimer": "This is educational AI analysis, not a recommendation or financial advice."
}

Rules:
- Explain the reasoning using the selected philosophy, not generic stock commentary.
- Do not invent current prices, ratios, growth rates, ownership, or other facts.
- If a fact cannot be verified from your available knowledge, say "This would need verification."
- Return 2-4 items in both whyItCouldFit and whatWouldConcernThem.
- Keep each detail under 45 words and the bottomLine under 90 words.
- verdict must be exactly one of the four provided values.
- Return JSON only, without markdown fences.
`;
}
