const DEFAULT_DEMO_USER_ID = "demo-user";

/**
 * Resolves the single logged-in demo user strictly on the server.
 * Never accepts arbitrary user IDs from query parameters, headers, or request bodies.
 */
export function getCurrentUserId(): string {
  const configured = process.env.DEMO_USER_ID?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_DEMO_USER_ID;
}
