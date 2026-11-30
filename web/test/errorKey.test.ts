import { describe, expect, it } from "vitest";
import { errorKey } from "../src/lib/errorKey";

describe("errorKey", () => {
  it.each([
    ["functions/permission-denied", "error.notAllowed"],
    ["permission-denied", "error.notAllowed"],
    ["functions/unauthenticated", "error.notAllowed"],
    ["functions/invalid-argument", "error.invalid"],
    ["functions/not-found", "error.notFound"],
    ["functions/failed-precondition", "error.conflict"],
  ])("maps %s", (code, key) => {
    expect(errorKey({ code })).toBe(key);
  });

  it("falls back for unknown errors", () => {
    expect(errorKey(new Error("boom"))).toBe("error.unknown");
    expect(errorKey({ code: "functions/internal" })).toBe("error.unknown");
  });
});
