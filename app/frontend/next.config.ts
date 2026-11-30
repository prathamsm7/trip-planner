import type { NextConfig } from "next";

function backendUrl(): string {
  const configured = process.env.API_URL?.trim().replace(/\/$/, "");
  const onVercel = process.env.VERCEL === "1";
  const local = !configured || /localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]/.test(configured);
  if (onVercel && local) {
    throw new Error(
      "Set API_URL on Vercel to the public backend URL (https://...), then redeploy. A missing value falls back to localhost, and Vercel blocks that with DNS_HOSTNAME_RESOLVED_PRIVATE.",
    );
  }
  return configured || "http://localhost:8000";
}

const apiUrl = backendUrl();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${apiUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
