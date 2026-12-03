import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { SESSION_COOKIE } from "@/lib/server/session";

describe("Proxy", () => {
  // Redirect visitors without a session cookie.
  it("should redirect unauthenticated visitors", () => {
    const request = new NextRequest(
      "http://localhost:3000/dashboard",
    );

    const response = proxy(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login",
    );
  });

  // Allow requests containing a session cookie to continue.
  it("should allow requests with a session cookie", () => {
    const request = new NextRequest(
      "http://localhost:3000/dashboard",
    );

    request.cookies.set(SESSION_COOKIE, "test-token");

    expect(proxy(request).status).toBe(200);
  });
});