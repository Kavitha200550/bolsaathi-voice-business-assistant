import { NextRequest, NextResponse } from "next/server";
import { executePending, Pending } from "@/lib/engine";
import { Lang } from "@/lib/i18n";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const pending = body.pending as Pending;
    const lang = (body.lang ?? "en") as Lang;
    if (!pending || !pending.intent) {
      return NextResponse.json({ error: "no pending action" }, { status: 400 });
    }
    const result = await executePending(pending, lang);
    return NextResponse.json(result);
  } catch (e) {
    console.error("confirm error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
