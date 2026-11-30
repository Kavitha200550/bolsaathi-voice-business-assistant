import { NextRequest, NextResponse } from "next/server";

// Server-side TTS proxy → natural Google voices for hi/kn/ta/te/en.
// Browsers often lack good Indic speechSynthesis voices; this guarantees
// understandable, native-sounding audio in every supported language.

function chunkText(text: string, max = 180): string[] {
  const parts = text.split(/(?<=[.!?।,;])\s*/).filter(Boolean);
  const chunks: string[] = [];
  let cur = "";
  for (const p of parts) {
    if (cur && (cur + p).length > max) {
      chunks.push(cur.trim());
      cur = p;
    } else {
      cur += p;
    }
    while (cur.length > max) {
      chunks.push(cur.slice(0, max));
      cur = cur.slice(max);
    }
  }
  if (cur.trim()) chunks.push(cur.trim());
  return chunks;
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("text") ?? "";
  const langParam = (req.nextUrl.searchParams.get("lang") ?? "en").split("-")[0];
  const allowed = ["en", "hi", "kn", "ta", "te"];
  const tl = allowed.includes(langParam) ? langParam : "en";
  const text = raw.slice(0, 600).trim();
  if (!text) return NextResponse.json({ error: "empty" }, { status: 400 });

  try {
    const chunks = chunkText(text);
    const bufs: Buffer[] = [];
    for (const c of chunks) {
      const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${tl}&q=${encodeURIComponent(c)}`;
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36" },
        signal: AbortSignal.timeout(9000),
      });
      if (!res.ok) throw new Error(`tts upstream ${res.status}`);
      bufs.push(Buffer.from(await res.arrayBuffer()));
    }
    return new NextResponse(Buffer.concat(bufs), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch (e) {
    console.error("tts error", e);
    return NextResponse.json({ error: "tts failed" }, { status: 502 });
  }
}
