import { NextRequest, NextResponse } from "next/server";
import { deleteIdea } from "@/lib/ideas-store";

function requireAdmin(req: NextRequest): NextResponse | null {
  const expected = process.env.ADMIN_SECRET;
  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_SECRET is not configured." },
      { status: 503 }
    );
  }

  const provided =
    req.headers.get("x-admin-secret") ??
    (req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "");

  if (!provided || provided !== expected) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return null;
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const unauthorized = requireAdmin(req);
  if (unauthorized) return unauthorized;

  try {
    const { id } = await context.params;
    const deleted = await deleteIdea(id);
    if (!deleted) {
      return NextResponse.json({ error: "Idea not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Could not delete idea." },
      { status: 500 }
    );
  }
}
