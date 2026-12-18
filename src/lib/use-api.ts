import { useRouteContext } from "@tanstack/react-router";
import type { Api } from "@/api/contracts";

/**
 * Returns the app's API, which lives in the router context.
 *
 * Components and hooks must get the API through this hook and never read the
 * router context directly, so where the API comes from can change here alone
 * (for example, a React provider for rendering components without a router).
 */
export const useApi = (): Api =>
  useRouteContext({ from: "__root__", select: (context) => context.api });
