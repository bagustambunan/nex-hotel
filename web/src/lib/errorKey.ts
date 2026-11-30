import type { Key } from "../i18n/en";

// callable errors arrive as "functions/<code>", firestore rule denials as plain codes
export function errorKey(err: unknown): Key {
  const code = String((err as { code?: string }).code ?? "").replace(/^functions\//, "");
  switch (code) {
    case "permission-denied":
    case "unauthenticated":
      return "error.notAllowed";
    case "invalid-argument":
      return "error.invalid";
    case "not-found":
      return "error.notFound";
    case "failed-precondition":
      return "error.conflict";
    default:
      return "error.unknown";
  }
}
