import { createClient } from "@aws-amplifygen3/backend-client-js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedClient: ReturnType<typeof createClient<any>> | null | undefined;

export function isBackendConfigured(): boolean {
  return Boolean(
    process.env.AMPLIFY_BACKEND_URL &&
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  );
}

/**
 * Browser-safe Amplify Gen 3 client singleton.
 * Call ONLY inside 'use client' effects or event handlers — never during SSR render.
 * Uses publishable key only; RLS protects all user rows.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getBackendClient(): ReturnType<typeof createClient<any>> | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (cachedClient !== undefined) {
    return cachedClient;
  }
  const url = process.env.AMPLIFY_BACKEND_URL;
  const key = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
  if (!url || !key) {
    cachedClient = null;
    return null;
  }
  cachedClient = createClient(url, key, {
    auth: { sessionStore: "cookie" },
  });
  return cachedClient;
}

export function resetBackendClient(): void {
  cachedClient = undefined;
}
