import type { NextConfig } from "next";
import { createNextSecurityHeaders } from "./src/server/security/security-headers";

const environment =
  process.env.NODE_ENV === "production" ? "production" : "development";
const backendApiUrl = process.env.BACKEND_API_URL;
const securityHeaders = createNextSecurityHeaders(
  environment,
  backendApiUrl === undefined ? {} : { mediaOrigin: backendApiUrl },
);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_BINQASIM_ENGLISH_DIGITS:
      process.env.BINQASIM_SUPPORT_DEPLOYMENT === "binqasim" ? "true" : "false",
  },
  allowedDevOrigins: ["192.168.1.21"],
  experimental: {
    serverActions: {
      // 210mb = the 200 MiB Visuals video limit plus multipart overhead.
      bodySizeLimit: "210mb",
    },
    proxyClientMaxBodySize: "210mb",
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
