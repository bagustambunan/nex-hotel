// callable errors arrive as "functions/<code>", firestore rule denials as plain codes
export function errorMessage(err: unknown): string {
  const code = String((err as { code?: string }).code ?? "").replace(/^functions\//, "");
  switch (code) {
    case "permission-denied":
    case "unauthenticated":
      return "You are not allowed to do that.";
    case "invalid-argument":
      return "Some input is missing or invalid.";
    case "not-found":
      return "This submission no longer exists.";
    case "failed-precondition":
      return "Someone else already changed this submission.";
    default:
      return "Something went wrong. Please try again.";
  }
}
