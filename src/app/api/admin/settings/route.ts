import { seg } from "@/lib/backend-request";
import { NextRequest, NextResponse } from "next/server";
import { getAuthToken, BACKEND_URL } from "@/lib/server-auth";
import { CACHE_TAGS, revalidateIfOk } from "@/lib/server-api";

export async function GET() {
  const token = await getAuthToken();
  const res = await fetch(`${BACKEND_URL}/settings`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });
  const data = await res.json();
  return NextResponse.json(data);
}

export async function PATCH(req: NextRequest) {
  const token = await getAuthToken();
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { key, value } = await req.json();
  const res = await fetch(`${BACKEND_URL}/settings/${seg(key)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ value }),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data.message }, { status: res.status });
  // showPrices/showStock change what the backend returns. Cached public pages must not keep the old values.
  revalidateIfOk(res, CACHE_TAGS.products);
  revalidateIfOk(res, CACHE_TAGS.solutions);
  return NextResponse.json(data);
}
