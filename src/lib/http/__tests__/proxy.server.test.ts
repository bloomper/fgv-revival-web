import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { crossSite, invalid, sameOrigin } from "@/lib/http/proxy.server";

const request = (headers: Record<string, string> = {}) => new NextRequest("http://revival.test/api/x", { headers });

describe("sameOrigin", () => {
  it("accepts a request without Origin, or from the same host", () => {
    expect(sameOrigin(request())).toBe(true);
    expect(sameOrigin(request({ origin: "https://revival.test", host: "revival.test" }))).toBe(true);
    expect(
      sameOrigin(
        request({
          origin: "https://revival.test",
          "x-forwarded-host": "revival.test, proxy",
          host: "internal",
        })
      )
    ).toBe(true);
  });

  it("refuses another site, a sibling subdomain and a malformed origin", () => {
    expect(sameOrigin(request({ origin: "https://evil.test", host: "revival.test" }))).toBe(false);
    expect(sameOrigin(request({ origin: "https://register.revival.test", host: "revival.test" }))).toBe(false);
    expect(sameOrigin(request({ origin: "not a url", host: "revival.test" }))).toBe(false);
  });
});

describe("the refusals", () => {
  it("answer as the other routes do, with code and message", async () => {
    expect(invalid().status).toBe(400);
    expect(await invalid().json()).toEqual({ code: "BAD_REQUEST", message: "Invalid request" });
    expect(crossSite().status).toBe(403);
    expect(await crossSite().json()).toEqual({ code: "FORBIDDEN", message: "Cross-site request" });
  });
});
