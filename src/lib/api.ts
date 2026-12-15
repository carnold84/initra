import type { Api } from "@/api/contracts";
import { createLocalApi } from "@/api/local";

export const api: Api = createLocalApi();
