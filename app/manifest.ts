import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daftarcha",
    short_name: "Daftarcha",
    description: "Назорати қарзҳо ва склад барои мағозаҳо ва дорухонаҳо.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone", // бе навори браузер — мисли барнома
    orientation: "portrait",
    background_color: "#f5f7fb",
    theme_color: "#0e1a3a",
    lang: "tg",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
