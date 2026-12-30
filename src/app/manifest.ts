import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kinetopik · Học tiếng Hàn vững từ gốc",
    short_name: "Kinetopik",
    description:
      "Học tiếng Hàn từ Hangul & biến âm đến TOPIK I–II, giao tiếp, văn phòng và nhà máy EPS.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f6f6f2",
    theme_color: "#1e4e8c",
    icons: [{ src: "/kinetopik.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
