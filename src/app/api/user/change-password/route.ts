import { NextRequest, NextResponse } from "next/server";
import { getAuthToken, BACKEND_URL } from "@/lib/server-auth";
import { setSessionCookie } from "@/lib/session-cookie";

export async function PATCH(req: NextRequest) {
  const token = await getAuthToken();
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  const res = await fetch(`${BACKEND_URL}/auth/change-password`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.message }, { status: res.status });
  // The change revoked every existing token, this session's included. Swap in the new one,
  // and keep it out of the response body so it is never readable by page scripts.
  const { data: issued, ...rest } = data;
  const response = NextResponse.json(rest);
  if (issued?.access_token) setSessionCookie(response, issued.access_token);
  return response;
}
