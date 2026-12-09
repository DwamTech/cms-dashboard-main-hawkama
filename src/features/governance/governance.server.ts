import "server-only";
import { serverEnv } from "@/core/env/server";
import { governanceFlags } from "./governance.contracts";
export const governanceDeployment = governanceFlags(
  serverEnv.BINQASIM_SUPPORT_DEPLOYMENT,
  serverEnv.BINQASIM_GOVERNANCE_DOCUMENTS_ENABLED,
  serverEnv.BINQASIM_LEGACY_GOVERNANCE_ENABLED,
);
