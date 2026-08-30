import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BotLedger — Copycats · Grobots",
    short_name: "BotLedger",
    description: "Track inventory and autonomous robot builds for Copycats · Grobots.",
    start_url: "/",
    display: "standalone",
    background_color: "#e9e8e3",
    theme_color: "#0a0a0a",
    orientation: "any",
    categories: ["business", "productivity", "utilities"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
