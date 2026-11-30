import { describe, expect, it } from "vitest";
import { errorMessage } from "../src/lib/errorMessage";

describe("errorMessage", () => {
  it.each([
    ["functions/permission-denied", "You are not allowed to do that."],
    ["permission-denied", "You are not allowed to do that."],
    ["functions/unauthenticated", "You are not allowed to do that."],
    ["functions/invalid-argument", "Some input is missing or invalid."],
    ["functions/not-found", "This submission no longer exists."],
    ["functions/failed-precondition", "Someone else already changed this submission."],
  ])("maps %s", (code, message) => {
    expect(errorMessage({ code })).toBe(message);
  });

  it("falls back for unknown errors", () => {
    expect(errorMessage(new Error("boom"))).toBe("Something went wrong. Please try again.");
    expect(errorMessage({ code: "functions/internal" })).toBe("Something went wrong. Please try again.");
  });
});
