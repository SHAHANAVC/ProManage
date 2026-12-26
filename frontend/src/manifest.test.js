import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

const frontendRoot = path.resolve(process.cwd());

describe("PWA Web App Manifest configuration", () => {
  it("provides a valid manifest.webmanifest with standalone display and themed colors", () => {
    const manifestPath = path.join(frontendRoot, "public", "manifest.webmanifest");
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    expect(manifest.id).toBe("/");
    expect(manifest.name).toBe("Tryco ProManager");
    expect(manifest.short_name).toBe("ProManage");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBe("#121212");
    expect(manifest.background_color).toBe("#121212");
    expect(Array.isArray(manifest.icons)).toBe(true);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  });

  it("includes matching 192x192 and 512x512 PNG icons referenced by the manifest", () => {
    const manifestPath = path.join(frontendRoot, "public", "manifest.webmanifest");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

    for (const icon of manifest.icons) {
      const iconPath = path.join(frontendRoot, "public", icon.src.replace(/^\//, ""));
      expect(fs.existsSync(iconPath)).toBe(true);
      const buffer = fs.readFileSync(iconPath);
      const width = buffer.readUInt32BE(16);
      const height = buffer.readUInt32BE(20);
      expect(`${width}x${height}`).toBe(icon.sizes);
      expect(icon.type).toBe("image/png");
    }
  });

  it("links the manifest and PWA meta tags in index.html", () => {
    const htmlPath = path.join(frontendRoot, "index.html");
    const html = fs.readFileSync(htmlPath, "utf8");

    expect(html).toContain('<link rel="manifest" href="/manifest.webmanifest" />');
    expect(html).toContain('<meta name="theme-color" content="#121212" />');
    expect(html).toContain('<link rel="apple-touch-icon" sizes="192x192" href="/images/icon-192.png" />');
  });
});
