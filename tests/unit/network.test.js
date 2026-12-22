import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWithRetry, loadImage } from "../../src/world/fetchBinary.js";
import { assetUrl, setAssetHashes } from "../../src/world/grids.js";

describe("fetchWithRetry", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("retries 5xx and 429 responses and resolves on subsequent success", async () => {
    let calls = 0;
    globalThis.fetch = vi.fn(async () => {
      calls++;
      if (calls === 1) return new Response("unavailable", { status: 503 });
      if (calls === 2) return new Response("rate limited", { status: 429 });
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const data = await fetchWithRetry("https://example.test/data.json", {
      retries: 2,
      baseDelayMs: 5,
      timeoutMs: 1000,
      parse: (res) => res.json(),
    });
    expect(data).toEqual({ ok: true });
    expect(calls).toBe(3);
  });

  it("does NOT retry non-408/429 4xx responses such as 404", async () => {
    let calls = 0;
    globalThis.fetch = vi.fn(async () => {
      calls++;
      return new Response("not found", { status: 404 });
    });

    await expect(
      fetchWithRetry("https://example.test/missing.bin.gz", {
        retries: 3,
        baseDelayMs: 5,
        timeoutMs: 1000,
      })
    ).rejects.toThrow("404");
    expect(calls).toBe(1);
  });

  it("aborts hung fetches/parsers on timeoutMs and retries", async () => {
    let calls = 0;
    globalThis.fetch = vi.fn((_url, { signal }) => {
      calls++;
      if (calls === 1) {
        return new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        });
      }
      return Promise.resolve(new Response("ok", { status: 200 }));
    });

    const res = await fetchWithRetry("https://example.test/slow", {
      retries: 1,
      baseDelayMs: 5,
      timeoutMs: 25,
      parse: (r) => r.text(),
    });
    expect(res).toBe("ok");
    expect(calls).toBe(2);
  });
});

describe("assetUrl & setAssetHashes", () => {
  it("appends ?v=<hash> for tracked relative asset paths and preserves external URLs", () => {
    setAssetHashes({
      "data/buildings.bin.gz": "abc1234567",
      "textures/forestFar.webp": "def8901234",
    });

    expect(assetUrl("assets/data/buildings.bin.gz")).toBe("/assets/data/buildings.bin.gz?v=abc1234567");
    expect(assetUrl("/assets/textures/forestFar.webp")).toBe("/assets/textures/forestFar.webp?v=def8901234");
    expect(assetUrl("https://cdn.example.com/a.webp")).toBe("https://cdn.example.com/a.webp");
  });
});

describe("loadImage", () => {
  const images = (failures) => {
    let made = 0;
    return { made: () => made, createImage: () => ({ decode: () => (++made <= failures ? Promise.reject(new Error("refused")) : Promise.resolve()) }) };
  };

  it("asks again for an image whose connection was lost", async () => {
    const { made, createImage } = images(2);
    const img = await loadImage("https://example.test/a.webp", { retries: 2, baseDelayMs: 1, createImage });
    expect(img.src).toBe("https://example.test/a.webp");
    expect(made()).toBe(3);
  });

  it("gives up with the address of the image after the last attempt", async () => {
    const { createImage } = images(9);
    await expect(loadImage("https://example.test/b.webp", { retries: 1, baseDelayMs: 1, createImage })).rejects.toThrow("b.webp");
  });
});
