import type { Key } from "../i18n/en";
import type { T } from "../i18n/translate";

const KEYS: Record<string, Key> = {
  name: "csv.name",
  email: "csv.email",
  formula: "csv.formula",
  handle: "csv.handle",
  unreadable: "csv.unreadable",
  alreadyImported: "csv.alreadyImported",
  writeFailed: "csv.writeFailed",
};

// parser reasons are codes. duplicate:2 means the email was first seen on line 2.
export function csvReason(reason: string, t: T) {
  const [code, line] = reason.split(":");
  if (code === "duplicate") return t("csv.duplicate", { line });
  return KEYS[code] ? t(KEYS[code]) : reason;
}
