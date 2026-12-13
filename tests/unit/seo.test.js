import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const rootDir = path.resolve(import.meta.dirname, "..", "..");
const publicDir = path.join(rootDir, "public");
const html = fs.readFileSync(path.join(rootDir, "index.html"), "utf8");

describe("SEO & social sharing metadata", () => {
  it("declares canonical, Open Graph, Twitter/X, and geo tags targeting tar-gezed.github.io/feissons-3d", () => {
    const base = "https://tar-gezed.github.io/feissons-3d/";
    expect(html).toContain(`<link rel="canonical" href="${base}">`);
    expect(html).toContain(`<meta property="og:url" content="${base}">`);
    expect(html).toContain(`<meta property="og:image" content="${base}og-image.jpg">`);
    expect(html).toContain(`<meta property="og:image:secure_url" content="${base}og-image.jpg">`);
    expect(html).toContain(`<meta property="og:image:width" content="1200">`);
    expect(html).toContain(`<meta property="og:image:height" content="630">`);
    expect(html).toContain(`<meta property="og:locale" content="fr_FR">`);
    expect(html).toContain(`<meta name="twitter:card" content="summary_large_image">`);
    expect(html).toContain(`<meta name="twitter:image" content="${base}og-image.jpg">`);
    expect(html).toContain(`<meta name="geo.region" content="FR-73">`);
    expect(html).toContain(`<link rel="icon" href="./favicon.ico" sizes="any">`);
    expect(html).toContain(`<link rel="icon" type="image/svg+xml" href="./favicon.svg">`);
    expect(html).toContain(`<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">`);
    expect(html).toContain(`<link rel="manifest" href="./site.webmanifest">`);
  });

  it("embeds valid Schema.org JSON-LD graph for WebApplication and Place", () => {
    const match = html.match(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/);
    expect(match).not.toBeNull();
    const jsonLd = JSON.parse(match[1]);
    expect(jsonLd["@context"]).toBe("https://schema.org");
    expect(Array.isArray(jsonLd["@graph"])).toBe(true);
    const types = jsonLd["@graph"].map((n) => n["@type"]);
    expect(types).toContain("WebApplication");
    expect(types).toContain("Place");
  });

  it("ships crisp favicons, manifest, robots.txt, sitemap.xml, and WhatsApp-safe og-image.jpg", () => {
    const expectedFiles = [
      "favicon.svg",
      "favicon.ico",
      "favicon-32x32.png",
      "apple-touch-icon.png",
      "icon-192.png",
      "icon-512.png",
      "og-image.jpg",
      "site.webmanifest",
      "robots.txt",
      "sitemap.xml",
    ];
    for (const file of expectedFiles) {
      expect(fs.existsSync(path.join(publicDir, file))).toBe(true);
    }
    const ogBytes = fs.statSync(path.join(publicDir, "og-image.jpg")).size;
    expect(ogBytes).toBeGreaterThan(20_000);
    expect(ogBytes).toBeLessThan(300_000);

    const manifest = JSON.parse(fs.readFileSync(path.join(publicDir, "site.webmanifest"), "utf8"));
    expect(manifest.start_url).toBe("./");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    const robots = fs.readFileSync(path.join(publicDir, "robots.txt"), "utf8");
    expect(robots).toContain("Sitemap: https://tar-gezed.github.io/feissons-3d/sitemap.xml");

    const sitemap = fs.readFileSync(path.join(publicDir, "sitemap.xml"), "utf8");
    expect(sitemap).toContain("<loc>https://tar-gezed.github.io/feissons-3d/</loc>");
    expect(sitemap).toContain("<image:loc>https://tar-gezed.github.io/feissons-3d/og-image.jpg</image:loc>");
  });
});
