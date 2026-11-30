import { describe, expect, it } from "vitest";
import { csvReason } from "../src/lib/csvReason";

describe("csvReason", () => {
  it("maps parser codes to messages, including the duplicate line", () => {
    expect(csvReason("name")).toBe("Name is empty");
    expect(csvReason("duplicate:2")).toBe("Duplicate email, first seen on line 2");
    expect(csvReason("alreadyImported")).toBe("Creator with this email was already imported");
  });

  it("shows unknown codes as they are", () => {
    expect(csvReason("something else")).toBe("something else");
  });
});
