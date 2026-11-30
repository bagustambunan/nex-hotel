const MESSAGES: Record<string, string> = {
  name: "Name is empty",
  email: "Email is not valid",
  formula: "Name or city starts with = + - @ (spreadsheet formula)",
  handle: "TikTok handle must start with @",
  unreadable: "Row could not be read",
  alreadyImported: "Creator with this email was already imported",
  writeFailed: "Could not save this row",
};

// parser reasons are codes. duplicate:2 means the email was first seen on line 2.
export function csvReason(reason: string) {
  const [code, line] = reason.split(":");
  if (code === "duplicate") return `Duplicate email, first seen on line ${line}`;
  return MESSAGES[code] ?? reason;
}
