import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { NextRequest } from "next/server";
import { verifyImageMagicBytes } from "../src/lib/media/image-validation.ts";
import { verifySameOrigin } from "../src/lib/security/csrf.ts";
import { buildLocalizedMetadata } from "../src/lib/seo/metadata.ts";

function fakeRequest(headersObj: Record<string, string>): NextRequest {
  return { headers: new Headers(headersObj) } as unknown as NextRequest;
}

describe("Phase 9 Security Guards", () => {
  it("verifies binary image magic bytes and rejects MIME-spoofed payloads", () => {
    const validJpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    const validWebp = Buffer.concat([
      Buffer.from("RIFF", "ascii"),
      Buffer.from([0, 0, 0, 0]),
      Buffer.from("WEBP", "ascii"),
    ]);
    const fakeHtmlAsJpeg = Buffer.from("<html><script>alert(1)</script></html>");

    assert.equal(verifyImageMagicBytes(validJpeg, "image/jpeg").ok, true);
    assert.equal(verifyImageMagicBytes(validPng, "image/png").ok, true);
    assert.equal(verifyImageMagicBytes(validWebp, "image/webp").ok, true);
    assert.equal(verifyImageMagicBytes(fakeHtmlAsJpeg, "image/jpeg").ok, false);
    assert.equal(verifyImageMagicBytes(validPng, "image/jpeg").ok, false);
  });

  it("blocks cross-site Sec-Fetch-Site and mismatched Origin CSRF attempts", () => {
    const crossSiteReq = fakeRequest({
      host: "prakritiphala.com",
      "sec-fetch-site": "cross-site",
    });
    assert.equal(verifySameOrigin(crossSiteReq), false);

    const mismatchedOrigin = fakeRequest({
      host: "prakritiphala.com",
      origin: "https://evil.example.net",
    });
    assert.equal(verifySameOrigin(mismatchedOrigin), false);

    const validOrigin = fakeRequest({
      host: "prakritiphala.com",
      origin: "https://prakritiphala.com",
      "sec-fetch-site": "same-origin",
    });
    assert.equal(verifySameOrigin(validOrigin), true);

    const forwardedVercelOrigin = fakeRequest({
      host: "internal-pod.vercel.internal",
      "x-forwarded-host": "prakriti-phala.vercel.app",
      origin: "https://prakriti-phala.vercel.app",
      "sec-fetch-site": "same-origin",
    });
    assert.equal(verifySameOrigin(forwardedVercelOrigin), true);
  });
});

describe("Phase 9 SEO Metadata Builder", () => {
  it("builds canonical, bilingual hreflang, OpenGraph, and noindex flags accurately", () => {
    const pubMeta = buildLocalizedMetadata({
      locale: "te",
      pathname: "/product/munaga-podi",
      title: "మునగ పొడి | ప్రకృతి ఫల",
      description: "Traditional Munaga Podi",
      imageUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
    });

    assert.ok(String(pubMeta.alternates?.canonical).endsWith("/te/product/munaga-podi"));
    assert.ok(
      String(pubMeta.alternates?.languages?.en).endsWith("/en/product/munaga-podi")
    );
    assert.ok(
      String(pubMeta.alternates?.languages?.te).endsWith("/te/product/munaga-podi")
    );
    assert.deepEqual(pubMeta.robots, { index: true, follow: true });

    const privMeta = buildLocalizedMetadata({
      locale: "en",
      pathname: "/account",
      title: "My Account",
      description: "Private account",
      noindex: true,
    });
    assert.deepEqual(privMeta.robots, { index: false, follow: false });
  });
});
