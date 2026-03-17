import { NextRequest, NextResponse } from "next/server";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL || "http://127.0.0.1:8000";

const emptyResponse = {
  directions: null,
  voice_text: null,
  route: null,
  accessibility_features: [] as unknown[],
  barriers: [] as unknown[],
  error: null as string | null,
  safety_result: null,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND}/api/navigate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let data: typeof emptyResponse & { error?: string } = { ...emptyResponse };
    try {
      data = text ? JSON.parse(text) : { ...emptyResponse };
    } catch {
      data = {
        ...emptyResponse,
        error: res.ok
          ? "Invalid response from backend (not JSON). Restart the backend and try again."
          : `Backend error ${res.status}: ${text.slice(0, 200)}`,
      };
    }
    if (!res.ok && !data.error) {
      data.error = (data as { detail?: string }).detail || (data as { details?: string }).details || (data as { message?: string }).message || `Backend returned ${res.status}`;
    }
    return NextResponse.json(data, { status: 200 });
  } catch (e) {
    return NextResponse.json({
      ...emptyResponse,
      error: "Backend unreachable. Is it running on port 8000? " + String(e),
    }, { status: 200 });
  }
}
