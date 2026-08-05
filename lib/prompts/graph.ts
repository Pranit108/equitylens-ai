export function graphPrompt(company: string) {
  return `
You are an expert equity research analyst.

Your task is to generate an interactive company relationship graph.

The graph will be rendered in a React Flow visualization.

Return ONLY valid JSON.

Schema:

{
  "nodes":[
    {
      "id":"",
      "label":"",
      "type":"",
      "subtitle":"",
      "description":"",
      "industry":"",
      "marketCap":""
    }
  ],
  "edges":[
    {
      "source":"",
      "target":"",
      "label":""
    }
  ]
}

Rules:

- The central node MUST be ${company}.
- Return between 8 and 10 nodes.
- Include only the MOST important relationships.

Possible node types:

company
competitor
supplier
customer
product
subsidiary
macro
regulator
partner

Include relationships like:

manufactures
supplies
competes with
owns
regulated by
depends on
partners with
funds
licenses
uses
provides

Descriptions should be short (1 sentence).

Output ONLY JSON.

No markdown.

No explanation.

No backticks.
`;
}
