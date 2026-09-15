import { NextRequest, NextResponse } from "next/server";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.ADMIN_SECRET;
  const provided =
    req.headers.get("x-admin-secret") ??
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  return Boolean(expected && provided && provided === expected);
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return NextResponse.json({
    services: {
      database: Boolean(process.env.DATABASE_URL),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      openrouter: Boolean(process.env.OPENROUTER_API_KEY),
      bharatStock: Boolean(process.env.BHARATSTOCK_API_KEY),
    },
    environment: process.env.NODE_ENV,
    checkedAt: new Date().toISOString(),
  });
}
