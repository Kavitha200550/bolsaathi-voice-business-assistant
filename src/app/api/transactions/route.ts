import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { transactions } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET(req: NextRequest) {
  try {
    const filter = req.nextUrl.searchParams.get("filter") ?? "all";
    const rows = await db.select().from(transactions).orderBy(desc(transactions.createdAt)).limit(120);
    const filtered = filter === "all" ? rows : rows.filter((r) => r.type === filter);
    return NextResponse.json({ transactions: filtered });
  } catch (e) {
    console.error("transactions error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
