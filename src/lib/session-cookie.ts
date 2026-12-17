import type { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/server-auth";

/** The one definition of the session cookie, used by login, registration and password change. */
export function setSessionCookie(response: NextResponse, token: string) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60,
    path: "/",
  });
}
