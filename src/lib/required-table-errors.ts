export function missingRequiredTableError(
  context: string,
  error: unknown,
): Error | null {
  if (typeof error !== "object" || error === null) return null;

  const postgresError = error as { code?: unknown; message?: unknown };
  if (postgresError.code !== "42P01") return null;

  const message =
    typeof postgresError.message === "string" ? postgresError.message : "";
  const relation = message.match(/relation "([^"]+)" does not exist/i)?.[1];
  const table = relation ? `"${relation}"` : "a required table";

  return new Error(
    `${context} stopped because ${table} is missing. Apply the migration to Development, then use Replit Publish to sync the Production schema.`,
    { cause: error },
  );
}
