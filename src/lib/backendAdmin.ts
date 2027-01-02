import { createServerAdmin } from "@aws-amplifygen3/auth-js/server";
import { createClient } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const adminClients = new Map<string, ReturnType<typeof createClient<any>>>();
const authAdmins = new Map<string, ReturnType<typeof createServerAdmin>>();

function normalizeBackendUrl(rawUrl: string | undefined): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  return trimmed.replace(/\/+$/, "") || null;
}

/**
 * Server-only service_role Amplify Gen 3 client (bypasses RLS via SigV4).
 * Never import this file from any client component.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getServiceRoleClient(): ReturnType<typeof createClient<any>> | null {
  const url = normalizeBackendUrl(process.env.AMPLIFY_BACKEND_URL);
  if (!url) {
    return null;
  }
  const existing = adminClients.get(url);
  if (existing) {
    return existing;
  }
  const client = createClient(url, {
    awsCredentialsProvider: fromNodeProviderChain(),
  });
  adminClients.set(url, client);
  return client;
}

/**
 * Server-only Amplify Gen 3 auth admin client (service_role via SigV4).
 * Never import this file from any client component.
 */
export function getServerAuthAdmin(): ReturnType<typeof createServerAdmin> | null {
  const url = normalizeBackendUrl(process.env.AMPLIFY_BACKEND_URL);
  if (!url) {
    return null;
  }
  const baseUrl = `${url}/auth`;
  const existing = authAdmins.get(baseUrl);
  if (existing) {
    return existing;
  }
  const admin = createServerAdmin({ baseUrl });
  authAdmins.set(baseUrl, admin);
  return admin;
}
