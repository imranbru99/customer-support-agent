import { NextResponse } from "next/server";
import { COOKIE_NAME, sessionCookieOptions } from "@/lib/session";

function cleared(request: Request) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.set(COOKIE_NAME, "", sessionCookieOptions(0));
  return response;
}

export function GET(request: Request) {
  return cleared(request);
}

export function POST(request: Request) {
  return cleared(request);
}
