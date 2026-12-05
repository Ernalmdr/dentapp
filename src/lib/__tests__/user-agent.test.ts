import { describe, expect, it } from "vitest";
import { describeUserAgent } from "../user-agent";

describe("describeUserAgent", () => {
  it("detects desktop Chrome", () => {
    expect(
      describeUserAgent(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
      ),
    ).toEqual({ device: "Bilgisayar", browser: "Chrome" });
  });

  it("detects Edge before Chrome", () => {
    expect(describeUserAgent("Mozilla/5.0 Chrome/131.0 Safari/537.36 Edg/131.0").browser).toBe("Edge");
  });

  it("detects iPhone Safari", () => {
    expect(
      describeUserAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toEqual({ device: "Telefon", browser: "Safari" });
  });

  it("detects iPad as tablet", () => {
    expect(describeUserAgent("Mozilla/5.0 (iPad; CPU OS 18_0) Version/18.0 Mobile Safari/604.1").device).toBe("Tablet");
  });

  it("falls back when the agent is missing", () => {
    expect(describeUserAgent(null)).toEqual({ device: "Bilgisayar", browser: "Bilinmeyen tarayıcı" });
  });
});
