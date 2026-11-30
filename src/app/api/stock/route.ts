import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { products } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function GET() {
  try {
    const rows = await db.select().from(products).orderBy(products.name);
    return NextResponse.json({ products: rows });
  } catch (e) {
    console.error("stock get error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, quantity, unit, price } = body;
    if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
    await db.insert(products).values({
      name: String(name),
      names: { en: String(name), hi: "", kn: "", ta: "", te: "" },
      aliases: [String(name).toLowerCase()],
      stock: Math.max(0, Math.round(Number(quantity) || 0)),
      unit: String(unit || "pc"),
      price: Math.max(0, Math.round(Number(price) || 0)),
      threshold: 5,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("stock post error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, delta } = body;
    if (!id || typeof delta !== "number") {
      return NextResponse.json({ error: "id and delta required" }, { status: 400 });
    }
    await db.execute(sql`UPDATE products SET stock = GREATEST(0, stock + ${Math.round(delta)}) WHERE id = ${id}`);
    const row = await db.select().from(products).where(eq(products.id, id));
    return NextResponse.json({ ok: true, product: row[0] });
  } catch (e) {
    console.error("stock patch error", e);
    return NextResponse.json({ error: "failed" }, { status: 500 });
  }
}
