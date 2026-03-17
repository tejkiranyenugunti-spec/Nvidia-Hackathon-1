import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("audio") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No audio file" }, { status: 400 });
    }
    const body = new FormData();
    body.append("audio", file);
    const res = await fetch(`${BACKEND}/api/voice-input`, {
      method: "POST",
      body,
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json(data, { status: res.status });
  } catch (e) {
    return NextResponse.json(
      { error: "Backend unreachable", details: String(e) },
      { status: 502 }
    );
  }
}
