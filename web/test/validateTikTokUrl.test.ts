import { describe, expect, it } from "vitest";
import { isTikTokUrl } from "../src/lib/validateTikTokUrl";

describe("isTikTokUrl", () => {
  it.each([
    "https://www.tiktok.com/@a/video/7300000000000000001",
    "https://vm.tiktok.com/ZSabc123/",
    "https://vm.tiktok.com/ZSabc123",
    "  https://www.tiktok.com/@some.user_1/video/123  ",
  ])("accepts %s", (url) => {
    expect(isTikTokUrl(url)).toBe(true);
  });

  it.each([
    "",
    "not a url",
    "http://www.tiktok.com/@a/video/1",
    "https://evil.example/@a/video/1",
    "https://www.tiktok.com.evil.example/@a/video/1",
    "https://www.tiktok.com/@a/video/abc",
    "https://www.tiktok.com/@a/video/1 extra",
  ])("rejects %s", (url) => {
    expect(isTikTokUrl(url)).toBe(false);
  });
});
