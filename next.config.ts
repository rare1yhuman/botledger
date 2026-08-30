import type { NextConfig } from "next";

const supabaseHostname = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    // The CLI checker uses detached subprocesses that are unavailable in some CI sandboxes.
    useTypeScriptCli: false,
    serverActions: { bodySizeLimit: "3mb" },
  },
  images: supabaseHostname ? {
    remotePatterns: [{
      protocol: "https",
      hostname: supabaseHostname,
      pathname: "/storage/v1/object/sign/part-images/**",
    }, {
      protocol: "https",
      hostname: supabaseHostname,
      pathname: "/storage/v1/object/sign/project-images/**",
    }],
  } : undefined,
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
