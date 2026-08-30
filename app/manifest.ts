import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BotLedger — Autonomous Team Operations",
    short_name: "BotLedger",
    description: "Track robotics inventory, custody, project tasks, and build updates.",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f8fb",
    theme_color: "#2563eb",
    orientation: "any",
    categories: ["business", "productivity", "utilities"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
