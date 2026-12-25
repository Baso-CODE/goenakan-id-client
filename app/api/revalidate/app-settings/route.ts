import { createHash, timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

function matchesSecret(expected: string | undefined, received: string | null): boolean {
  if (!expected || !received) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(digest(expected), digest(received));
}

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-revalidate-secret");

  if (
    !matchesSecret(process.env.REVALIDATE_SECRET, secret)
  ) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  revalidateTag("app-settings", "max");

  return NextResponse.json({
    message: "App settings cache revalidated",
  });
}
