import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ROBOTS_CONFIG, DEFAULT_DOMAIN, generateRobotsTxt, getRobotsTxt } from "../routes/robots.js";

describe("Robots Configuration & Generator Unit Tests", () => {
  it("should have userAgent set to * and target domain", () => {
    assert.equal(ROBOTS_CONFIG.userAgent, "*");
    assert.equal(ROBOTS_CONFIG.host, "https://trynx.trycodeinnovations.com");
  });

  it("should disallow the entire domain", () => {
    assert.deepEqual(ROBOTS_CONFIG.disallow, ["/"]);
    assert.deepEqual(ROBOTS_CONFIG.allow, []);
  });

  it("generateRobotsTxt produces compliant robots.txt format disallowing domain", () => {
    const output = generateRobotsTxt();
    assert.ok(output.includes("User-agent: *"));
    assert.ok(output.includes("Disallow: /"));
    assert.ok(output.includes("Host: trynx.trycodeinnovations.com"));
  });

  it("getRobotsTxt sends text/plain response correctly", () => {
    let sentContent = null;
    let contentType = null;

    const mockReq = {
      get: (header) => (header === "host" ? "trynx.trycodeinnovations.com" : null),
      protocol: "https",
    };

    const mockRes = {
      type: (type) => {
        contentType = type;
        return mockRes;
      },
      send: (body) => {
        sentContent = body;
        return mockRes;
      },
    };

    getRobotsTxt(mockReq, mockRes);

    assert.equal(contentType, "text/plain; charset=utf-8");
    assert.ok(sentContent.includes("User-agent: *"));
    assert.ok(sentContent.includes("Disallow: /"));
    assert.ok(sentContent.includes("Host: trynx.trycodeinnovations.com"));
  });
});
