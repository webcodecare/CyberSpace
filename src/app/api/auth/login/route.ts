import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL } from "@/lib/server-auth";
import { clientHeaders } from "@/lib/backend-request";
import { setSessionCookie } from "@/lib/session-cookie";
import { JwtDecode } from "@/lib/jwt_decode";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const res = await fetch(`${BACKEND_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...clientHeaders(req.headers) },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json({ error: data.message || "Login failed" }, { status: res.status });
    }
    const { access_token } = data.data;
    const user = JwtDecode(access_token);
    const response = NextResponse.json({ success: true, data: user });
    setSessionCookie(response, access_token);
    return response;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
