import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "VortexPlan",
    short_name: "VortexPlan",
    description:
      "Spatial 2D & 3D time management workspace with a living vortex timeline, continuous 30m blocks, and interactive Gemini Voice AI.",
    start_url: "/studio",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#0E0E10",
    theme_color: "#0E0E10",
    categories: ["productivity", "utilities", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
