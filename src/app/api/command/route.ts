import { NextRequest, NextResponse } from "next/server";
import { handleCommand, Pending } from "@/lib/engine";
import { Lang } from "@/lib/i18n";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = String(body.text ?? "");
    const lang = (body.lang ?? "en") as Lang;
    const pending = (body.pending ?? null) as Pending | null;
    if (!text.trim()) {
      return NextResponse.json({ error: "empty" }, { status: 400 });
    }
    const result = await handleCommand(text, lang, pending);
    return NextResponse.json(result);
  } catch (e) {
    console.error("command error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
