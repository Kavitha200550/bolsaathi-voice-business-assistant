import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { reminders } from "@/db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const rows = await db.select().from(reminders).orderBy(desc(reminders.createdAt)).limit(50);
    return NextResponse.json({ reminders: rows });
  } catch (e) {
    console.error("reminders get error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, dueAt } = body;
    if (!text) return NextResponse.json({ error: "text required" }, { status: 400 });
    const due = dueAt ? new Date(dueAt) : new Date(Date.now() + 24 * 3600 * 1000);
    await db.insert(reminders).values({ text: String(text), dueAt: due });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("reminders post error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, done } = body;
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    await db.update(reminders).set({ done: Boolean(done) }).where(eq(reminders.id, id));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("reminders patch error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
