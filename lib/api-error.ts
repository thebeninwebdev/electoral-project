import { ZodError } from "zod";
export class DomainError extends Error {}
export function safeError(error: unknown) {
  if (error instanceof ZodError)
    return error.issues
      .map((issue) => issue.path.join(".") + ": " + issue.message)
      .join(" ");
  if (error instanceof DomainError) return error.message;
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === 11000
  )
    return "A record with these identifiers already exists.";
  return "The request could not be completed. Review your input or try again shortly.";
}
