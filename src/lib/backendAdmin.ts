import { createClient } from "@aws-amplifygen3/backend-client-js";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let cachedAdminClient: ReturnType<typeof createClient<any>> | null | undefined;

/**
 * Server-only service_role Amplify Gen 3 client (bypasses RLS via SigV4).
 * Never import this file from any client component.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function getServiceRoleClient(): ReturnType<typeof createClient<any>> | null {
  if (cachedAdminClient !== undefined) {
    return cachedAdminClient;
  }
  const url = process.env.AMPLIFY_BACKEND_URL;
  if (!url) {
    cachedAdminClient = null;
    return null;
  }
  cachedAdminClient = createClient(url, {
    awsCredentialsProvider: fromNodeProviderChain(),
  });
  return cachedAdminClient;
}
