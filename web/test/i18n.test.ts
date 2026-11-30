import { describe, expect, it } from "vitest";
import { en } from "../src/i18n/en";
import { th } from "../src/i18n/th";
import { translate } from "../src/i18n/translate";

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

describe("i18n", () => {
  it("has the same keys in English and Thai", () => {
    expect(Object.keys(th).sort()).toEqual(Object.keys(en).sort());
  });

  it("has no empty translations", () => {
    const empty = [...Object.entries(en), ...Object.entries(th)].filter(([, v]) => !v.trim());
    expect(empty).toEqual([]);
  });

  it("uses the same {placeholders} in both languages", () => {
    const keys = Object.keys(en) as (keyof typeof en)[];
    const mismatched = keys.filter((k) => placeholders(en[k]).join() !== placeholders(th[k]).join());
    expect(mismatched).toEqual([]);
  });

  it("fills placeholders", () => {
    expect(translate("en", "import.result", { imported: 3, skipped: 4 })).toBe("Imported 3, skipped 4.");
    expect(translate("th", "export.empty", { month: "2026-11" })).toBe("ไม่มีผลงานที่อนุมัติในเดือน 2026-11");
  });
});
