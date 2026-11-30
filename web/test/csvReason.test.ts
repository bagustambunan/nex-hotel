import { describe, expect, it } from "vitest";
import { csvReason } from "../src/lib/csvReason";
import { translate, type T } from "../src/i18n/translate";

const en: T = (key, vars) => translate("en", key, vars);
const th: T = (key, vars) => translate("th", key, vars);

describe("csvReason", () => {
  it("maps parser codes to messages, including the duplicate line", () => {
    expect(csvReason("name", en)).toBe("Name is empty");
    expect(csvReason("duplicate:2", en)).toBe("Duplicate email, first seen on line 2");
    expect(csvReason("alreadyImported", en)).toBe("Creator with this email was already imported");
  });

  it("translates to Thai", () => {
    expect(csvReason("duplicate:2", th)).toBe("อีเมลซ้ำ พบครั้งแรกที่บรรทัด 2");
  });

  it("shows unknown codes as they are", () => {
    expect(csvReason("something else", en)).toBe("something else");
  });
});
