function detectSourceLabel(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("substack.com")) return "Substack";
    if (host.includes("reddit.com")) return "Reddit";
    if (host.includes("x.com") || host.includes("twitter.com")) return "X";
    if (host.includes("youtube.com") || host.includes("youtu.be")) return "YouTube";
    return host;
  } catch {
    return "Link";
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchViaJina(url: string): Promise<string | null> {
  try {
    const response = await fetch(`https://r.jina.ai/${url}`, {
      headers: { Accept: "text/plain" },
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) return null;
    const text = (await response.text()).trim();
    return text.length > 200 ? text : null;
  } catch {
    return null;
  }
}

async function fetchDirect(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; EquityLensBot/1.0; +https://equitylens.local)",
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
      },
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) return null;
    const contentType = response.headers.get("content-type") ?? "";
    const body = await response.text();
    if (contentType.includes("text/plain") || contentType.includes("markdown")) {
      return body.trim() || null;
    }
    const text = stripHtml(body);
    return text.length > 200 ? text : null;
  } catch {
    return null;
  }
}

export async function fetchUrlContent(url: string): Promise<{
  content: string;
  sourceLabel: string;
}> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid URL.");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http(s) URLs are supported.");
  }

  const content =
    (await fetchViaJina(parsed.toString())) ?? (await fetchDirect(parsed.toString()));

  if (!content) {
    throw new Error("Could not extract readable content from that URL.");
  }

  return {
    content: content.slice(0, 40_000),
    sourceLabel: detectSourceLabel(parsed.toString()),
  };
}
