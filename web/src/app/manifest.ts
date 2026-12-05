import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rangkul",
    short_name: "Rangkul",
    description: "Planner tugas dan teman curhat AI untuk mahasiswa.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#e9e5de",
    theme_color: "#e9e5de",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
