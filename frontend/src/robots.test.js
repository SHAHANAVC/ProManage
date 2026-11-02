import { describe, it, expect } from "vitest";
import robots, { robotsConfig } from "./robots.js";

describe("robots.js configuration", () => {
  it("should configure domain host as https://trynx.trycodeinnovations.com", () => {
    expect(robotsConfig.host).toBe("https://trynx.trycodeinnovations.com");
  });

  it("should export robotsConfig with default userAgent *", () => {
    expect(robotsConfig.userAgent).toBe("*");
  });

  it("should disallow the entire domain for crawlers", () => {
    expect(robotsConfig.disallow).toEqual(["/"]);
    expect(robotsConfig.allow).toEqual([]);
  });

  it("default function should return robotsConfig", () => {
    expect(robots()).toEqual(robotsConfig);
  });
});
